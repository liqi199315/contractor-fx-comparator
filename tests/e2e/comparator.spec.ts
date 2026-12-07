import { expect, test } from '@playwright/test';
import { comparePayoutProviders } from '../../src/lib/fx-engine';
import { ROUTE_PRESETS } from '../../src/lib/route-presets';

test('default corridor snapshot matches the calculator and links to its controls on every route', async ({ page }) => {
	await page.setViewportSize({ width: 375, height: 812 });
	for (const preset of ROUTE_PRESETS) {
		await page.goto(preset.path);
		const snapshot = page.getByTestId('corridor-snapshot');
		const summary = comparePayoutProviders(preset.defaultInput);
		const best = summary.quotes[0]!;
		const worst = summary.quotes[summary.quotes.length - 1]!;
		await expect(snapshot).toContainText(best.providerName);
		await expect(snapshot).toContainText(`$${best.totalFeeDragUsd.toFixed(2)}`);
		await expect(snapshot).toContainText(`$${(worst.totalFeeDragUsd - best.totalFeeDragUsd).toFixed(2)}`);
		await expect(snapshot).toContainText(preset.defaultInput.payoutCurrency);
		await expect(snapshot.locator('a[href="#invoice-amount-input"]')).toBeVisible();
		const bounds = await snapshot.boundingBox();
		expect(bounds!.y).toBeLessThan(812);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
	}
	await page.goto('/batch-contractor-payout-csv-audit/');
	await page.getByTestId('corridor-snapshot').locator('a').click();
	await expect(page.getByTestId('invoice-amount-input')).toBeVisible();
	await page.getByTestId('invoice-amount-input').fill('9000');
	const download = page.waitForEvent('download');
	await page.getByTestId('download-memo-md-btn').click();
	expect((await download).suggestedFilename()).toMatch(/\.md$/i);
});

test.describe('Contractor FX Comparator journeys', () => {
	test('loads home route with wise winner and dynamically updates calculations', async ({ page }) => {
		await page.goto('/');

		const winnerBanner = page.getByTestId('winner-banner');
		await expect(winnerBanner).toHaveAttribute('data-winner', 'wise');

		const table = page.getByTestId('provider-comparison-table');
		await expect(table).toBeVisible();

		const bodyRows = table.locator('tbody tr');
		if ((await bodyRows.count()) > 0) {
			await expect(bodyRows).toHaveCount(5);
		} else {
			await expect(table.locator('tr:not(:first-child)')).toHaveCount(5);
		}

		const initialText = await winnerBanner.innerText();

		const invoiceAmountInput = page.getByTestId('invoice-amount-input');
		const contractorCountInput = page.getByTestId('contractor-count-input');

		await invoiceAmountInput.fill('10000');
		await contractorCountInput.fill('5');

		await expect(winnerBanner).toHaveAttribute('data-winner', 'wise');
		await expect(winnerBanner).not.toHaveText(initialText);
	});

	test('loads deel vs wise route with 8 contractors and downloads markdown routing memo', async ({
		page,
	}) => {
		await page.goto('/deel-vs-wise-contractor-payouts/');

		const contractorCountInput = page.getByTestId('contractor-count-input');
		await expect(contractorCountInput).toHaveValue('8');

		const downloadPromise = page.waitForEvent('download');
		await page.getByTestId('download-memo-md-btn').click();
		const download = await downloadPromise;

		expect(download.suggestedFilename()).toMatch(/\.md$/i);
		const stream = await download.createReadStream();
		expect(stream).not.toBeNull();

		const chunks: Buffer[] = [];
		for await (const chunk of stream!) {
			chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
		}
		const downloadedMd = Buffer.concat(chunks).toString('utf8');
		expect(downloadedMd.trim().length).toBeGreaterThan(0);
		expect(downloadedMd).toMatch(/wise|contractor|payout|memo|comparison/i);
	});

	test('audits batch contractor CSV with zero external network requests', async ({ page }) => {
		const externalRequests: string[] = [];
		page.on('request', (req) => {
			const url = req.url();
			if (!url.startsWith('http://127.0.0.1') && !url.startsWith('http://localhost') && !url.startsWith('data:')) {
				externalRequests.push(url);
			}
		});

		await page.goto('/batch-contractor-payout-csv-audit/');

		const statusBanner = page.getByTestId('csv-status-banner');
		await expect(statusBanner).toHaveAttribute('data-status', 'ok');

		const summary = page.getByTestId('csv-audit-summary');
		await expect(summary).toBeVisible();
		const initialSummaryText = await summary.innerText();
		expect(initialSummaryText.trim().length).toBeGreaterThan(0);

		const testCsv = `contractor,amount,billing_currency,payout_currency,current_provider
Elena Rostova,8500,USD,EUR,payoneer
Carlos Silva,6200,USD,BRL,deel
Aarav Patel,4500,USD,INR,swift-wire
Mateo Gomez,3800,USD,MXN,remote
Kavita Sharma,5100,USD,INR,payoneer`;
		const buffer = Buffer.from(testCsv, 'utf8');

		await page.getByTestId('csv-file-upload').setInputFiles({
			name: 'custom-team-roster.csv',
			mimeType: 'text/csv',
			buffer,
		});

		await expect(statusBanner).toHaveAttribute('data-status', 'ok');
		await expect(summary).toBeVisible();
		const updatedSummaryText = await summary.innerText();
		expect(updatedSummaryText.trim().length).toBeGreaterThan(0);

		expect(externalRequests).toHaveLength(0);
	});

	test('surfaces error on invalid CSV and recovers on sample load', async ({ page }) => {
		await page.goto('/batch-contractor-payout-csv-audit/');

		const csvInput = page.getByTestId('csv-input');
		const statusBanner = page.getByTestId('csv-status-banner');
		await expect(statusBanner).toHaveAttribute('data-status', 'ok');

		await csvInput.fill('invalid,csv,data\nnot,enough,columns');
		await expect(statusBanner).toHaveAttribute('data-status', 'error');

		await page.getByTestId('load-sample-csv-btn').click();
		await expect(statusBanner).toHaveAttribute('data-status', 'ok');
	});

	test('records GA4 config and payout_calc_export in window.dataLayer with zero external network requests', async ({
		page,
	}) => {
		const externalRequests: string[] = [];
		page.on('request', (req) => {
			const url = req.url();
			if (
				!url.startsWith('http://127.0.0.1') &&
				!url.startsWith('http://localhost') &&
				!url.startsWith('blob:') &&
				!url.startsWith('data:')
			) {
				externalRequests.push(url);
			}
		});

		await page.goto('/deel-vs-wise-contractor-payouts/');

		const downloadPromise = page.waitForEvent('download');
		await page.getByTestId('download-memo-md-btn').click();
		await downloadPromise;

		const dataLayerSnapshot = await page.evaluate(() => {
			const raw = (window as unknown as { dataLayer?: unknown[] }).dataLayer;
			if (!Array.isArray(raw)) {
				return [];
			}
			return raw.map((item) => {
				if (Array.isArray(item)) {
					return item;
				}
				if (item && typeof item === 'object' && Symbol.iterator in item) {
					return Array.from(item as Iterable<unknown>);
				}
				return item;
			});
		});

		expect(dataLayerSnapshot.length).toBeGreaterThan(0);

		const hasConfig = dataLayerSnapshot.some((entry) =>
			Array.isArray(entry)
				? entry[0] === 'config'
				: Boolean(
						entry &&
							typeof entry === 'object' &&
							((entry as Record<string, unknown>).event === 'config' ||
								(entry as Record<string, unknown>).command === 'config'),
					),
		);
		const hasExportEvent = dataLayerSnapshot.some((entry) =>
			Array.isArray(entry)
				? (entry[0] === 'event' && entry[1] === 'payout_calc_export') ||
					entry.includes('payout_calc_export')
				: Boolean(
						entry &&
							typeof entry === 'object' &&
							((entry as Record<string, unknown>).event === 'payout_calc_export' ||
								(entry as Record<string, unknown>).action === 'payout_calc_export'),
					),
		);

		expect(hasConfig).toBe(true);
		expect(hasExportEvent).toBe(true);
		expect(externalRequests).toHaveLength(0);
	});

	test('fits 375x812 mobile viewport without horizontal scroll and navigates footer trust pages', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 375, height: 812 });

		const homeResponse = await page.goto('/');
		expect(homeResponse?.status()).toBe(200);
		await expect(page.locator('h1')).toBeVisible();

		const homeScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(homeScrollWidth).toBeLessThanOrEqual(375);

		const footerAboutLink = page.locator('footer a[href="/about/"], footer a[href$="/about/"]').first();
		await expect(footerAboutLink).toBeVisible();
		const [aboutResponse] = await Promise.all([
			page.waitForResponse(
				(res) =>
					new URL(res.url()).pathname.replace(/\/$/, '') === '/about' &&
					res.request().resourceType() === 'document',
			),
			footerAboutLink.click(),
		]);
		expect(aboutResponse.status()).toBe(200);
		await expect(page).toHaveURL(/\/about\/$/);
		await expect(page.locator('h1')).toBeVisible();

		const footerTermsLink = page.locator('footer a[href="/terms/"], footer a[href$="/terms/"]').first();
		await expect(footerTermsLink).toBeVisible();
		const [termsResponse] = await Promise.all([
			page.waitForResponse(
				(res) =>
					new URL(res.url()).pathname.replace(/\/$/, '') === '/terms' &&
					res.request().resourceType() === 'document',
			),
			footerTermsLink.click(),
		]);
		expect(termsResponse.status()).toBe(200);
		await expect(page).toHaveURL(/\/terms\/$/);
		await expect(page.locator('h1')).toBeVisible();
	});

	test('long-tail pages publish sourced fees, marketplace presets, and a local export', async ({
		page,
	}) => {
		await page.goto('/fx-markup-calculator/');
		await expect(page.locator('h1')).toContainText('FX Markup Calculator');
		await expect(page.locator('body')).toContainText('spread = (mid rate - actual rate) / mid rate');
		await expect(page.locator('a[href="https://wise.com/us/pricing/send-money"]')).toBeVisible();
		await expect(page.locator('nav[aria-label="Primary corridors and calculators"]')).toContainText('FX Markup');

		const downloadPromise = page.waitForEvent('download');
		await page.getByTestId('download-memo-md-btn').click();
		const download = await downloadPromise;
		expect(download.suggestedFilename()).toMatch(/\.md$/i);

		await page.goto('/payoneer-fees-calculator-india/');
		await expect(page.locator('h1')).toContainText('Indian Payees');
		await expect(page.locator('body')).toContainText('1% to 4%');
		await expect(page.locator('a[href="https://www.payoneer.com/en-in/about/pricing/"]')).toBeVisible();
		await expect(page.locator('body')).toContainText('2026-11-13');

		await page.goto('/wise-vs-payoneer-philippines/');
		await expect(page.getByTestId('invoice-amount-input')).toHaveValue('1200');
		await expect(page.getByTestId('payout-currency-select')).toHaveValue('PHP');
		await expect(page.locator('a[href="https://www.payoneer.com/pricing/"]')).toBeVisible();

		await page.goto('/fiverr-payoneer-withdrawal-fee/');
		await expect(page.getByTestId('marketplace-fee-input')).toHaveValue('3');
		await expect(page.getByTestId('marketplace-fee-note')).toHaveAttribute('data-marketplace-status', 'applied');
		await page.getByTestId('marketplace-preset-select').selectOption('fiverr-local-currency-conflict');
		await expect(page.getByTestId('marketplace-fee-input')).toHaveValue('');
		await expect(page.getByTestId('marketplace-fee-note')).toHaveAttribute(
			'data-marketplace-status',
			'unpublished',
		);

		await page.goto('/upwork-withdrawal-fee-payoneer/');
		await expect(page.getByTestId('marketplace-fee-input')).toHaveValue('');
		await expect(page.locator('body')).toContainText('does not publish the dollar amount');
		await page.getByTestId('marketplace-preset-select').selectOption('upwork-local-bank');
		await expect(page.getByTestId('marketplace-fee-input')).toHaveValue('0.99');

		await page.goto('/us-contractor-w8ben-tax-withholding-calculator/');
		await expect(page.locator('h1')).toContainText('W-8BEN');
		await expect(page.locator('body')).toContainText('Internal Revenue Service');

		await page.setViewportSize({ width: 375, height: 812 });
		await page.goto('/us-contractor-w8ben-tax-withholding-calculator/');
		const w8benScrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(w8benScrollWidth).toBeLessThanOrEqual(375);

		await page.goto('/fiverr-payoneer-withdrawal-fee/');
		const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(scrollWidth).toBeLessThanOrEqual(375);
	});

	test('renders honest non-sponsored outbound CTAs and fires session-deduped outbound_intent without external requests', async ({
		page,
	}) => {
		const externalRequests: string[] = [];
		page.on('request', (req) => {
			const url = req.url();
			if (
				!url.startsWith('http://127.0.0.1') &&
				!url.startsWith('http://localhost') &&
				!url.startsWith('blob:') &&
				!url.startsWith('data:')
			) {
				externalRequests.push(url);
			}
		});

		const priorityRoutes = [
			'/',
			'/wise-vs-payoneer-fee-calculator/',
			'/deel-withdrawal-fee-calculator/',
			'/wise-vs-payoneer-philippines/',
			'/deel-vs-wise-contractor-payouts/',
			'/deel-vs-remote-contractor-calculator/',
		];

		for (const route of priorityRoutes) {
			await page.goto(route);
			const winnerCta = page.getByTestId('winner-outbound-cta');
			await expect(winnerCta).toBeVisible();
			const winnerRel = (await winnerCta.getAttribute('rel')) ?? '';
			expect(winnerRel).toBe('noopener noreferrer');
			expect(winnerRel).not.toContain('sponsored');
			const winnerHref = (await winnerCta.getAttribute('href')) ?? '';
			expect(winnerHref).toMatch(/^https:\/\//);
			expect(winnerHref).not.toMatch(/[?&](?:utm_|ref=|partner|affiliate|irclickid)/i);

			const strip = page.getByTestId('official-provider-cta-strip');
			await expect(strip).toBeVisible();
			const stripLinks = strip.locator('a[data-outbound-cta]');
			const count = await stripLinks.count();
			expect(count).toBeGreaterThanOrEqual(2);
			for (let i = 0; i < count; i += 1) {
				const link = stripLinks.nth(i);
				const rel = (await link.getAttribute('rel')) ?? '';
				const href = (await link.getAttribute('href')) ?? '';
				expect(rel).toBe('noopener noreferrer');
				expect(rel).not.toContain('sponsored');
				expect(href).toMatch(/^https:\/\//);
				expect(href).not.toMatch(/[?&](?:utm_|ref=|partner|affiliate|irclickid)/i);
			}
		}

		await page.goto('/wise-vs-payoneer-fee-calculator/');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveAttribute(
			'href',
			'https://wise.com/us/send-money/send-money-to-philippines',
		);
		await expect(page.getByTestId('winner-outbound-cta')).toHaveText('Check live Wise USD to PHP rate ->');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveAttribute(
			'href',
			'https://wise.com/us/send-money/send-money-to-philippines',
		);
		await expect(page.getByTestId('outbound-cta-wise')).toHaveText('Check live Wise USD to PHP rate ->');

		// Switching payoutCurrency from PHP to EUR must update both winner CTA and strip card CTA.
		await page.getByTestId('payout-currency-select').selectOption('EUR');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveAttribute('href', 'https://wise.com/us/business/');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveText('Check official Wise rates ->');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveAttribute('href', 'https://wise.com/us/business/');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveText('Check official Wise rates ->');

		// Switching back to PHP while billingCurrency is EUR (EUR -> PHP) must keep generic Wise business CTA.
		await page.getByTestId('payout-currency-select').selectOption('PHP');
		await page.getByTestId('billing-currency-select').selectOption('EUR');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveAttribute('href', 'https://wise.com/us/business/');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveText('Check official Wise rates ->');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveAttribute('href', 'https://wise.com/us/business/');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveText('Check official Wise rates ->');

		// Restoring USD -> PHP restores the Philippines corridor Wise CTA in both places.
		await page.getByTestId('billing-currency-select').selectOption('USD');
		await expect(page.getByTestId('winner-outbound-cta')).toHaveAttribute(
			'href',
			'https://wise.com/us/send-money/send-money-to-philippines',
		);
		await expect(page.getByTestId('winner-outbound-cta')).toHaveText('Check live Wise USD to PHP rate ->');
		await expect(page.getByTestId('outbound-cta-wise')).toHaveAttribute(
			'href',
			'https://wise.com/us/send-money/send-money-to-philippines',
		);
		await expect(page.getByTestId('outbound-cta-wise')).toHaveText('Check live Wise USD to PHP rate ->');

		await page.evaluate(() => {
			document.addEventListener('click', (event) => {
				if (event.target instanceof Element && event.target.closest('a[data-outbound-cta]')) {
					event.preventDefault();
				}
			});
		});

		await page.getByTestId('outbound-cta-wise').click();
		await page.getByTestId('winner-outbound-cta').click();
		await page.getByTestId('outbound-cta-payoneer').click();

		const outboundEvents = await page.evaluate(() => {
			const raw = (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
			return raw
				.map((entry) => (Array.isArray(entry) ? entry : Array.from(entry as Iterable<unknown>)))
				.filter((arr) => arr[0] === 'event' && arr[1] === 'outbound_intent')
				.map((arr) => arr[2] as Record<string, unknown>);
		});

		expect(outboundEvents).toHaveLength(2);
		expect(outboundEvents[0]).toEqual({
			provider: 'wise',
			page_path: '/wise-vs-payoneer-fee-calculator/',
			first_in_session: true,
			link_type: 'intent',
		});
		expect(outboundEvents[1]).toEqual({
			provider: 'payoneer',
			page_path: '/wise-vs-payoneer-fee-calculator/',
			first_in_session: false,
			link_type: 'intent',
		});
		expect(JSON.stringify(outboundEvents)).not.toContain('2000');

		// Cross-page session deduplication via sessionStorage: Wise stays deduped, Deel fires with first_in_session: false.
		await page.goto('/wise-vs-payoneer-philippines/');
		await page.evaluate(() => {
			document.addEventListener('click', (event) => {
				if (event.target instanceof Element && event.target.closest('a[data-outbound-cta]')) {
					event.preventDefault();
				}
			});
		});
		await page.getByTestId('outbound-cta-wise').click();
		const phOutboundEvents = await page.evaluate(() => {
			const raw = (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
			return raw
				.map((entry) => (Array.isArray(entry) ? entry : Array.from(entry as Iterable<unknown>)))
				.filter((arr) => arr[0] === 'event' && arr[1] === 'outbound_intent');
		});
		expect(phOutboundEvents).toHaveLength(0);

		await page.goto('/deel-vs-wise-contractor-payouts/');
		await page.evaluate(() => {
			document.addEventListener('click', (event) => {
				if (event.target instanceof Element && event.target.closest('a[data-outbound-cta]')) {
					event.preventDefault();
				}
			});
		});
		await page.getByTestId('outbound-cta-deel').click();
		const deelOutboundEvents = await page.evaluate(() => {
			const raw = (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? [];
			return raw
				.map((entry) => (Array.isArray(entry) ? entry : Array.from(entry as Iterable<unknown>)))
				.filter((arr) => arr[0] === 'event' && arr[1] === 'outbound_intent')
				.map((arr) => arr[2] as Record<string, unknown>);
		});
		expect(deelOutboundEvents).toHaveLength(1);
		expect(deelOutboundEvents[0]).toEqual({
			provider: 'deel',
			page_path: '/deel-vs-wise-contractor-payouts/',
			first_in_session: false,
			link_type: 'intent',
		});

		await page.goto('/privacy/');
		await expect(page.locator('body')).toContainText('outbound_intent');
		await expect(page.locator('body')).toContainText('rel="noopener noreferrer"');

		await page.setViewportSize({ width: 375, height: 812 });
		for (const mobileRoute of priorityRoutes) {
			await page.goto(mobileRoute);
			const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
			expect(scrollWidth, mobileRoute).toBeLessThanOrEqual(375);
		}

		expect(externalRequests).toHaveLength(0);
	});
});

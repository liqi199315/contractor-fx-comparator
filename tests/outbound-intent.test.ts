import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { trackToolEvent } from '../src/lib/analytics';
import {
	AFFILIATE_CLICK_EVENT,
	OUTBOUND_INTENT_EVENT,
	OUTBOUND_SESSION_STORAGE_KEY,
	resetOutboundIntentMemoryForTests,
	sanitizeOutboundPagePath,
	trackOutboundIntent,
	type OutboundStorageLike,
} from '../src/lib/outbound-intent';
import {
	PROVIDER_OUTBOUND_CONFIG,
	getFeaturedOutboundProviders,
	isOutboundProviderId,
	resolveProviderOutbound,
	type OutboundProviderId,
} from '../src/lib/provider-outbound';

vi.mock('../src/lib/analytics', () => ({
	trackToolEvent: vi.fn(),
}));

const trackToolEventMock = vi.mocked(trackToolEvent);

function createMemoryStorage(): OutboundStorageLike & { dump: () => Record<string, string> } {
	const map = new Map<string, string>();
	return {
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => {
			map.set(key, value);
		},
		dump: () => Object.fromEntries(map.entries()),
	};
}

describe('provider-outbound configuration', () => {
	it('keeps all providers non-affiliate with zero tracking params before approval', () => {
		const ids: OutboundProviderId[] = ['wise', 'payoneer', 'deel', 'remote'];
		for (const id of ids) {
			const cfg = PROVIDER_OUTBOUND_CONFIG[id];
			expect(cfg.affiliate).toBe(false);
			expect(cfg.affiliateUrl).toBeNull();

			const resolved = resolveProviderOutbound(id, '/');
			expect(resolved).not.toBeNull();
			expect(resolved!.rel).toBe('noopener noreferrer');
			expect(resolved!.linkType).toBe('intent');
			expect(resolved!.eventName).toBe(OUTBOUND_INTENT_EVENT);
			expect(resolved!.isAffiliate).toBe(false);
			expect(resolved!.ftcDisclosure).toBeNull();
			expect(resolved!.href).not.toMatch(/[?&](?:utm_|ref=|partner|affiliate|irclickid)/i);
		}
	});

	it('resolves Philippines routes to the Wise PHP landing page and returns null for swift-wire', () => {
		const phWise = resolveProviderOutbound('wise', '/wise-vs-payoneer-philippines/');
		expect(phWise?.href).toBe('https://wise.com/us/send-money/send-money-to-philippines');
		expect(phWise?.rel).toBe('noopener noreferrer');

		const phCalcWise = resolveProviderOutbound('wise', '/wise-vs-payoneer-fee-calculator/', undefined, {
			billingCurrency: 'USD',
			payoutCurrency: 'PHP',
		});
		expect(phCalcWise?.href).toBe('https://wise.com/us/send-money/send-money-to-philippines');
		expect(phCalcWise?.ctaLabel).toBe('Check live Wise USD to PHP rate');

		const usdEurCalcWise = resolveProviderOutbound('wise', '/wise-vs-payoneer-fee-calculator/', undefined, {
			billingCurrency: 'USD',
			payoutCurrency: 'EUR',
		});
		expect(usdEurCalcWise?.href).toBe('https://wise.com/us/business/');
		expect(usdEurCalcWise?.ctaLabel).toBe('Check official Wise rates');

		const eurPhpCalcWise = resolveProviderOutbound('wise', '/wise-vs-payoneer-fee-calculator/', undefined, {
			billingCurrency: 'EUR',
			payoutCurrency: 'PHP',
		});
		expect(eurPhpCalcWise?.href).toBe('https://wise.com/us/business/');
		expect(eurPhpCalcWise?.ctaLabel).toBe('Check official Wise rates');

		const eurPhpPhWise = resolveProviderOutbound('wise', '/wise-vs-payoneer-philippines/', undefined, {
			billingCurrency: 'EUR',
			payoutCurrency: 'PHP',
		});
		expect(eurPhpPhWise?.href).toBe('https://wise.com/us/business/');
		expect(eurPhpPhWise?.ctaLabel).toBe('Check official Wise rates');

		expect(resolveProviderOutbound('swift-wire', '/')).toBeNull();
		expect(isOutboundProviderId('swift-wire')).toBe(false);
		expect(isOutboundProviderId('wise')).toBe(true);
		expect(getFeaturedOutboundProviders('/deel-vs-remote-contractor-calculator/')).toEqual([
			'deel',
			'remote',
			'wise',
		]);
	});

	it('supports 1-step affiliate switch with sponsored rel, FTC disclosure, and affiliate_click event', () => {
		const switched = resolveProviderOutbound('wise', '/', {
			wise: {
				affiliate: true,
				affiliateUrl: 'https://wise.prf.hn/click/camref:example123',
			},
		});
		expect(switched).not.toBeNull();
		expect(switched!.isAffiliate).toBe(true);
		expect(switched!.href).toBe('https://wise.prf.hn/click/camref:example123');
		expect(switched!.rel).toBe('sponsored noopener');
		expect(switched!.linkType).toBe('affiliate');
		expect(switched!.eventName).toBe(AFFILIATE_CLICK_EVENT);
		expect(switched!.ftcDisclosure).toContain('FTC 16 CFR Part 255');
	});

	it('falls back safely to official URL when affiliate is true but affiliateUrl is null or invalid', () => {
		const missingUrl = resolveProviderOutbound('deel', '/', {
			deel: { affiliate: true, affiliateUrl: null },
		});
		expect(missingUrl!.isAffiliate).toBe(false);
		expect(missingUrl!.rel).toBe('noopener noreferrer');
		expect(missingUrl!.href).toBe('https://www.deel.com/contractor-management/');

		const nonHttpsUrl = resolveProviderOutbound('deel', '/', {
			deel: { affiliate: true, affiliateUrl: 'http://insecure.example.com' },
		});
		expect(nonHttpsUrl!.isAffiliate).toBe(false);
		expect(nonHttpsUrl!.rel).toBe('noopener noreferrer');
	});
});

describe('outbound_intent session deduplication', () => {
	beforeEach(() => {
		resetOutboundIntentMemoryForTests();
	});

	afterEach(() => {
		trackToolEventMock.mockClear();
		resetOutboundIntentMemoryForTests();
	});

	it('fires once per provider per session with first_in_session flag and sanitized page_path', () => {
		const storage = createMemoryStorage();

		const first = trackOutboundIntent({
			provider: 'wise',
			pagePath: '/wise-vs-payoneer-fee-calculator/?amount=9999&email=a@b.com#top',
			linkType: 'intent',
			storage,
		});
		expect(first).toEqual({
			sent: true,
			eventName: 'outbound_intent',
			firstInSession: true,
		});

		const duplicate = trackOutboundIntent({
			provider: 'wise',
			pagePath: '/wise-vs-payoneer-fee-calculator/',
			linkType: 'intent',
			storage,
		});
		expect(duplicate).toEqual({
			sent: false,
			eventName: 'outbound_intent',
			firstInSession: false,
		});

		const secondProvider = trackOutboundIntent({
			provider: 'payoneer',
			pagePath: '/wise-vs-payoneer-fee-calculator/',
			linkType: 'intent',
			storage,
		});
		expect(secondProvider).toEqual({
			sent: true,
			eventName: 'outbound_intent',
			firstInSession: false,
		});

		expect(trackToolEventMock).toHaveBeenCalledTimes(2);
		expect(trackToolEventMock).toHaveBeenNthCalledWith(1, 'outbound_intent', {
			provider: 'wise',
			page_path: '/wise-vs-payoneer-fee-calculator/',
			first_in_session: true,
			link_type: 'intent',
		});
		expect(trackToolEventMock).toHaveBeenNthCalledWith(2, 'outbound_intent', {
			provider: 'payoneer',
			page_path: '/wise-vs-payoneer-fee-calculator/',
			first_in_session: false,
			link_type: 'intent',
		});
		expect(JSON.parse(storage.dump()[OUTBOUND_SESSION_STORAGE_KEY]!)).toEqual([
			'wise',
			'payoneer',
		]);
	});

	it('falls back to in-memory dedup when storage is unavailable or throws', () => {
		const brokenStorage: OutboundStorageLike = {
			getItem: () => {
				throw new Error('blocked');
			},
			setItem: () => {
				throw new Error('blocked');
			},
		};

		const first = trackOutboundIntent({
			provider: 'deel',
			pagePath: '/deel-withdrawal-fee-calculator/',
			storage: brokenStorage,
		});
		const repeat = trackOutboundIntent({
			provider: 'deel',
			pagePath: '/deel-withdrawal-fee-calculator/',
			storage: null,
		});

		expect(first.sent).toBe(true);
		expect(first.firstInSession).toBe(true);
		expect(repeat.sent).toBe(false);
		expect(trackToolEventMock).toHaveBeenCalledTimes(1);
	});

	it('emits affiliate_click when linkType is affiliate', () => {
		const storage = createMemoryStorage();
		const res = trackOutboundIntent({
			provider: 'wise',
			pagePath: '/',
			linkType: 'affiliate',
			storage,
		});
		expect(res).toEqual({
			sent: true,
			eventName: 'affiliate_click',
			firstInSession: true,
		});
		expect(trackToolEventMock).toHaveBeenCalledWith('affiliate_click', {
			provider: 'wise',
			page_path: '/',
			first_in_session: true,
			link_type: 'affiliate',
		});
	});

	it('sanitizes edge-case page paths cleanly', () => {
		expect(sanitizeOutboundPagePath('')).toBe('/');
		expect(sanitizeOutboundPagePath('///wise-vs-payoneer-philippines/?foo=bar#sec')).toBe(
			'/wise-vs-payoneer-philippines/',
		);
		expect(sanitizeOutboundPagePath('about/?secret=123')).toBe('/about/');
	});
});

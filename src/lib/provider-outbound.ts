import type { BillingCurrency, PayoutCurrency, ProviderId } from './types';

export type OutboundProviderId = Exclude<ProviderId, 'swift-wire'>;

export type OutboundLinkType = 'intent' | 'affiliate';

export type OutboundEventName = 'outbound_intent' | 'affiliate_click';

export interface ProviderOutboundConfig {
	providerId: OutboundProviderId;
	displayName: string;
	officialUrl: string;
	ctaLabel: string;
	ctaSubtext: string;
	affiliate: boolean;
	affiliateUrl: string | null;
	ftcDisclosure: string;
}

export interface RouteOutboundOverride {
	officialUrl?: string;
	affiliateUrl?: string | null;
	ctaLabel?: string;
	ctaSubtext?: string;
	onlyWhenBillingCurrency?: BillingCurrency;
	onlyWhenPayoutCurrency?: PayoutCurrency;
}

export interface ResolveOutboundCorridor {
	billingCurrency?: BillingCurrency;
	payoutCurrency?: PayoutCurrency;
}

export interface ResolvedProviderOutbound {
	providerId: OutboundProviderId;
	displayName: string;
	href: string;
	rel: 'noopener noreferrer' | 'sponsored noopener';
	linkType: OutboundLinkType;
	eventName: OutboundEventName;
	isAffiliate: boolean;
	ctaLabel: string;
	ctaSubtext: string;
	ftcDisclosure: string | null;
}

const DEFAULT_FTC_DISCLOSURE =
	'FTC 16 CFR Part 255 disclosure: ContractorFX may earn a referral commission if you open an account through this link, at no extra cost to you. Calculator rankings remain strictly sorted by lowest calculated fee drag.';

export const PROVIDER_OUTBOUND_CONFIG: Readonly<Record<OutboundProviderId, ProviderOutboundConfig>> = {
	wise: {
		providerId: 'wise',
		displayName: 'Wise Business',
		officialUrl: 'https://wise.com/us/business/',
		ctaLabel: 'Check official Wise rates',
		ctaSubtext: 'Inspect live mid-market conversion and upfront fees on Wise',
		affiliate: false,
		affiliateUrl: null,
		ftcDisclosure: DEFAULT_FTC_DISCLOSURE,
	},
	payoneer: {
		providerId: 'payoneer',
		displayName: 'Payoneer',
		officialUrl: 'https://www.payoneer.com/',
		ctaLabel: 'Check official Payoneer account',
		ctaSubtext: 'Review receiving accounts and local currency withdrawal terms',
		affiliate: false,
		affiliateUrl: null,
		ftcDisclosure: DEFAULT_FTC_DISCLOSURE,
	},
	deel: {
		providerId: 'deel',
		displayName: 'Deel',
		officialUrl: 'https://www.deel.com/contractor-management/',
		ctaLabel: 'View official Deel contractor plan',
		ctaSubtext: 'Review $49/seat contractor management, W-8BEN, and compliance',
		affiliate: false,
		affiliateUrl: null,
		ftcDisclosure: DEFAULT_FTC_DISCLOSURE,
	},
	remote: {
		providerId: 'remote',
		displayName: 'Remote',
		officialUrl: 'https://remote.com/contractors',
		ctaLabel: 'View official Remote contractor plan',
		ctaSubtext: 'Review $29/seat contractor onboarding and local rail payouts',
		affiliate: false,
		affiliateUrl: null,
		ftcDisclosure: DEFAULT_FTC_DISCLOSURE,
	},
};

export const ROUTE_OUTBOUND_OVERRIDES: Readonly<
	Record<string, Partial<Record<OutboundProviderId, RouteOutboundOverride>>>
> = {
	'/wise-vs-payoneer-fee-calculator/': {
		wise: {
			officialUrl: 'https://wise.com/us/send-money/send-money-to-philippines',
			ctaLabel: 'Check live Wise USD to PHP rate',
			ctaSubtext: 'Verify live peso delivery over InstaPay and PESONet on Wise',
			onlyWhenBillingCurrency: 'USD',
			onlyWhenPayoutCurrency: 'PHP',
		},
	},
	'/wise-vs-payoneer-philippines/': {
		wise: {
			officialUrl: 'https://wise.com/us/send-money/send-money-to-philippines',
			ctaLabel: 'Check live Wise USD to PHP rate',
			ctaSubtext: 'Verify live peso delivery over InstaPay and PESONet on Wise',
			onlyWhenBillingCurrency: 'USD',
			onlyWhenPayoutCurrency: 'PHP',
		},
	},
};

const ROUTE_FEATURED_PROVIDERS: Readonly<Record<string, readonly OutboundProviderId[]>> = {
	'/': ['wise', 'payoneer', 'deel'],
	'/wise-vs-payoneer-fee-calculator/': ['wise', 'payoneer'],
	'/wise-vs-payoneer-philippines/': ['wise', 'payoneer'],
	'/deel-withdrawal-fee-calculator/': ['deel', 'wise'],
	'/deel-vs-wise-contractor-payouts/': ['wise', 'deel'],
	'/deel-vs-remote-contractor-calculator/': ['deel', 'remote', 'wise'],
	'/payoneer-fees-calculator-india/': ['payoneer', 'wise'],
	'/fiverr-payoneer-withdrawal-fee/': ['payoneer', 'wise'],
	'/upwork-withdrawal-fee-payoneer/': ['payoneer', 'wise'],
};

const DEFAULT_FEATURED_PROVIDERS: readonly OutboundProviderId[] = ['wise', 'deel'];

export function isOutboundProviderId(value: string): value is OutboundProviderId {
	return value === 'wise' || value === 'payoneer' || value === 'deel' || value === 'remote';
}

export function getFeaturedOutboundProviders(routePath: string): OutboundProviderId[] {
	const list = ROUTE_FEATURED_PROVIDERS[routePath] ?? DEFAULT_FEATURED_PROVIDERS;
	return [...list];
}

export function resolveProviderOutbound(
	providerId: ProviderId | string,
	routePath = '/',
	configOverride?: Partial<Record<OutboundProviderId, Partial<ProviderOutboundConfig>>>,
	corridor?: ResolveOutboundCorridor | PayoutCurrency,
): ResolvedProviderOutbound | null {
	if (!isOutboundProviderId(providerId)) {
		return null;
	}

	const base = PROVIDER_OUTBOUND_CONFIG[providerId];
	const custom = configOverride?.[providerId];
	const cfg: ProviderOutboundConfig = custom ? { ...base, ...custom } : base;

	const billingCurrency =
		typeof corridor === 'object' && corridor !== null ? corridor.billingCurrency : undefined;
	const payoutCurrency =
		typeof corridor === 'string'
			? corridor
			: typeof corridor === 'object' && corridor !== null
				? corridor.payoutCurrency
				: undefined;

	const rawRouteOverride = ROUTE_OUTBOUND_OVERRIDES[routePath]?.[providerId];
	const matchesBilling =
		!rawRouteOverride?.onlyWhenBillingCurrency ||
		billingCurrency === undefined ||
		billingCurrency === rawRouteOverride.onlyWhenBillingCurrency;
	const matchesPayout =
		!rawRouteOverride?.onlyWhenPayoutCurrency ||
		payoutCurrency === undefined ||
		payoutCurrency === rawRouteOverride.onlyWhenPayoutCurrency;
	const routeOverride = rawRouteOverride && matchesBilling && matchesPayout ? rawRouteOverride : undefined;

	const ctaLabel = routeOverride?.ctaLabel ?? cfg.ctaLabel;
	const ctaSubtext = routeOverride?.ctaSubtext ?? cfg.ctaSubtext;
	const officialUrl = routeOverride?.officialUrl ?? cfg.officialUrl;

	const candidateAffiliateUrl = routeOverride?.affiliateUrl ?? cfg.affiliateUrl;
	const rawAffiliateUrl =
		typeof candidateAffiliateUrl === 'string' ? candidateAffiliateUrl.trim() : '';
	const isActiveAffiliate = cfg.affiliate === true && rawAffiliateUrl.startsWith('https://');

	if (isActiveAffiliate) {
		return {
			providerId,
			displayName: cfg.displayName,
			href: rawAffiliateUrl,
			rel: 'sponsored noopener',
			linkType: 'affiliate',
			eventName: 'affiliate_click',
			isAffiliate: true,
			ctaLabel,
			ctaSubtext,
			ftcDisclosure: cfg.ftcDisclosure,
		};
	}

	return {
		providerId,
		displayName: cfg.displayName,
		href: officialUrl,
		rel: 'noopener noreferrer',
		linkType: 'intent',
		eventName: 'outbound_intent',
		isAffiliate: false,
		ctaLabel,
		ctaSubtext,
		ftcDisclosure: null,
	};
}

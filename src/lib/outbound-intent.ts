import { trackToolEvent } from './analytics';
import type {
	OutboundEventName,
	OutboundLinkType,
	OutboundProviderId,
} from './provider-outbound';

export const OUTBOUND_INTENT_EVENT = 'outbound_intent';
export const AFFILIATE_CLICK_EVENT = 'affiliate_click';
export const OUTBOUND_SESSION_STORAGE_KEY = 'contractorfx_outbound_intent_v1';

export interface OutboundStorageLike {
	getItem(key: string): string | null;
	setItem(key: string, value: string): void;
}

export interface TrackOutboundIntentInput {
	provider: OutboundProviderId;
	pagePath: string;
	linkType?: OutboundLinkType;
	storage?: OutboundStorageLike | null;
}

export interface TrackOutboundIntentResult {
	sent: boolean;
	eventName: OutboundEventName;
	firstInSession: boolean;
}

const memorySeenProviders = new Set<string>();

export function resetOutboundIntentMemoryForTests(): void {
	memorySeenProviders.clear();
}

export function sanitizeOutboundPagePath(rawPath: string): string {
	const withoutQueryOrHash = String(rawPath ?? '')
		.split('#')[0]
		.split('?')[0]
		.trim();
	if (!withoutQueryOrHash) {
		return '/';
	}
	const collapsed = withoutQueryOrHash.replace(/\/{2,}/g, '/');
	const withLeadingSlash = collapsed.startsWith('/') ? collapsed : `/${collapsed}`;
	return withLeadingSlash.slice(0, 100);
}

function resolveStorage(explicitStorage?: OutboundStorageLike | null): OutboundStorageLike | null {
	if (explicitStorage !== undefined) {
		return explicitStorage;
	}
	if (typeof window === 'undefined') {
		return null;
	}
	try {
		return window.sessionStorage;
	} catch {
		return null;
	}
}

function readSeenProviders(storage: OutboundStorageLike | null): string[] {
	const merged = new Set<string>(memorySeenProviders);
	if (storage) {
		try {
			const raw = storage.getItem(OUTBOUND_SESSION_STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) {
					for (const item of parsed) {
						if (typeof item === 'string' && item.trim()) {
							merged.add(item);
						}
					}
				}
			}
		} catch {
			// Fall back to in-memory set when storage is unavailable or corrupt.
		}
	}
	return Array.from(merged);
}

function writeSeenProviders(storage: OutboundStorageLike | null, providers: string[]): void {
	for (const provider of providers) {
		memorySeenProviders.add(provider);
	}
	if (!storage) {
		return;
	}
	try {
		storage.setItem(OUTBOUND_SESSION_STORAGE_KEY, JSON.stringify(providers));
	} catch {
		// Ignore storage quota or security errors; memory fallback already recorded it.
	}
}

export function trackOutboundIntent({
	provider,
	pagePath,
	linkType = 'intent',
	storage,
}: TrackOutboundIntentInput): TrackOutboundIntentResult {
	const eventName: OutboundEventName =
		linkType === 'affiliate' ? AFFILIATE_CLICK_EVENT : OUTBOUND_INTENT_EVENT;
	const resolvedStorage = resolveStorage(storage);
	const seenProviders = readSeenProviders(resolvedStorage);

	if (seenProviders.includes(provider)) {
		return {
			sent: false,
			eventName,
			firstInSession: false,
		};
	}

	const firstInSession = seenProviders.length === 0;
	const nextSeen = [...seenProviders, provider];
	writeSeenProviders(resolvedStorage, nextSeen);

	trackToolEvent(eventName, {
		provider,
		page_path: sanitizeOutboundPagePath(pagePath),
		first_in_session: firstInSession,
		link_type: linkType,
	});

	return {
		sent: true,
		eventName,
		firstInSession,
	};
}

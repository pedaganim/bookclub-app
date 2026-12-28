import { ClubEvent } from '../types';

export interface EventMeta {
  /** True when the event is run by an external organisation rather than a TownWink member. */
  isExternal: boolean;
  /** Actual organiser to display & emit in Event JSON-LD (never the importing user for external events). */
  organizerName: string;
  /** Official booking or event details URL for external events. */
  bookingUrl: string;
  /** Friendly CTA button label for the official booking URL. */
  bookingButtonLabel: string;
  /** True when the event description indicates a free listing. */
  isFree: boolean;
}

const RUN_BY_RE = /Run by\s+([^.\n]+?),\s*not\s+TownWink/i;
const URL_RE = /https?:\/\/[^\s)>"']+/i;

function getBookingButtonLabel(url: string): string {
  try {
    const host = new URL(url).hostname.toLowerCase();
    if (host.includes('eventbrite')) return 'Book on Eventbrite';
    if (host.includes('humanitix')) return 'Book on Humanitix';
    if (host.includes('trybooking')) return 'Book on TryBooking';
    if (host.includes('wyndham.vic.gov.au')) return 'View on Wyndham City';
    if (host.includes('parkrun')) return 'Register on parkrun';
    if (host.includes('nhanya.org.au')) return 'Register with Nhanya';
  } catch {
    // ignore malformed URL
  }
  return 'Book / Official Details';
}

export function getEventMeta(evt: Pick<ClubEvent, 'description' | 'creatorName' | 'organizerName' | 'externalUrl' | 'isExternal'> | null | undefined): EventMeta {
  if (!evt) {
    return {
      isExternal: false,
      organizerName: '',
      bookingUrl: '',
      bookingButtonLabel: 'Book / Official Details',
      isFree: false,
    };
  }

  const desc = String(evt.description || '');
  const runByMatch = desc.match(RUN_BY_RE);
  const urlMatch = desc.match(URL_RE);

  const parsedHost = runByMatch ? runByMatch[1].trim() : '';
  const parsedUrl = runByMatch && urlMatch ? urlMatch[0].replace(/[.,;:]+$/, '') : '';

  const organizerName = String(evt.organizerName || parsedHost || '').trim();
  const bookingUrl = String(evt.externalUrl || parsedUrl || '').trim();
  const isExternal = Boolean(evt.isExternal || organizerName || bookingUrl);
  const isFree = /^\s*FREE\b/i.test(desc) || /\bfree\b/i.test(desc);

  return {
    isExternal,
    organizerName: isExternal ? organizerName : String(evt.creatorName || '').trim(),
    bookingUrl,
    bookingButtonLabel: bookingUrl ? getBookingButtonLabel(bookingUrl) : 'Book / Official Details',
    isFree,
  };
}

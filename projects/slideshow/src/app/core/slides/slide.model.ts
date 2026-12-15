/** One slide inside a service item (song stanza or Bible verse). */
export interface Slide {
    /** "Verse 1", "Chorus", "Verse 1 cont." or "यूहन्ना ३:१६". */
    label: string;
    /** Main Nepali (Devanagari) lines. */
    lines: string[];
    /** Romanized (Latin script) lines. */
    romanLines: string[];
    /** Nepali reference for verse slides. */
    reference?: string;
    /** English reference for verse slides. */
    referenceEn?: string;
}

export type ServiceItemKind = 'song' | 'verse';

/** One entry in the service order. Slides are stored so the order survives reloads offline. */
export interface ServiceItem {
    id: string;
    kind: ServiceItemKind;
    title: string;
    /** Secondary text, e.g. song code or English reference. */
    subtitle?: string;
    slides: Slide[];
}

let counter = 0;

/** Reasonably unique id for a new service item. */
export function newItemId(): string {
    counter = (counter + 1) % 1_000_000;
    return `${Date.now().toString(36)}-${counter.toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

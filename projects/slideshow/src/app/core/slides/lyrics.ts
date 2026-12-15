import { Slide } from './slide.model';

/** Stanzas are separated by two or more blank lines. */
export const STANZA_SEPARATOR = /\n\n\n+/;

const DEVANAGARI = /[ऀ-ॿ]/;

/**
 * Section headers such as "Verse 1:", "Chorus:", "Chorus 2:", "Pre-Chorus:", "Soft echo:".
 * Short Latin text that starts with a capital letter and ends with a colon.
 */
const SECTION_HEADER = /^[A-Z][A-Za-z ()'-]{0,24}?(\s*\d{1,2})?\s*:$/;

/** True when the line contains at least one Devanagari character (U+0900–U+097F). */
export function isDevanagari(line: string): boolean {
    return DEVANAGARI.test(line);
}

export function isSectionHeader(line: string): boolean {
    const trimmed = line.trim();
    return !isDevanagari(trimmed) && SECTION_HEADER.test(trimmed);
}

export interface StanzaParts {
    /** Header found in the stanza ("Verse 1"), without the colon. */
    header: string | null;
    lines: string[];
    romanLines: string[];
}

/** Split one stanza into its optional header, Devanagari lines and romanized lines. */
export function splitStanza(stanza: string): StanzaParts {
    let header: string | null = null;
    const lines: string[] = [];
    const romanLines: string[] = [];

    for (const raw of stanza.split(/\r?\n/)) {
        const line = raw.trim();
        if (!line) continue;
        if (isSectionHeader(line)) {
            // Only the first header labels the slide; later ones are dropped too.
            header ??= line.replace(/\s*:$/, '');
            continue;
        }
        (isDevanagari(line) ? lines : romanLines).push(line);
    }
    return { header, lines, romanLines };
}

/**
 * Turn song lyrics into slides: one slide per stanza.
 * Stanzas without a header inherit "<previous label> cont.".
 * A song that has no Devanagari lines at all keeps its Latin lines as main lines.
 */
export function lyricsToSlides(lyrics: string | null | undefined): Slide[] {
    if (!lyrics) return [];
    const slides: Slide[] = [];
    let previousLabel = '';

    for (const stanza of lyrics.replace(/\r\n/g, '\n').split(STANZA_SEPARATOR)) {
        const { header, lines, romanLines } = splitStanza(stanza);
        if (!lines.length && !romanLines.length) continue;

        let label: string;
        if (header) {
            label = header;
        } else if (previousLabel) {
            label = previousLabel.endsWith(' cont.') ? previousLabel : `${previousLabel} cont.`;
        } else {
            label = '';
        }
        if (header) previousLabel = header;
        else if (label) previousLabel = label;

        slides.push(lines.length ? { label, lines, romanLines } : { label, lines: romanLines, romanLines: [] });
    }

    // Unlabelled slides get a running number so the thumbnail grid stays readable.
    return slides.map((slide, i) => (slide.label ? slide : { ...slide, label: `Slide ${i + 1}` }));
}

/**
 * Socket protocol shared by the control screen, the projector screen and the
 * relay server (websocket/utils/constant.js mirrors these names; keep them identical).
 */
export const SocketEvents = {
    /** control -> server: show this SlidePayload. */
    SLIDE_CHANGE: 'slideChange',
    /** server -> clients: the SlidePayload to show (also replayed on connect). */
    UPDATE_SLIDE: 'updateSlide',
    /** server -> clients: `{ count }` connected projector screens. */
    PROJECTOR_COUNT: 'projectorCount',
} as const;

export type ClientRole = 'projector' | 'control';

export type SlideKind = 'song' | 'verse' | 'blank';

/** One slide as sent over the socket to every projector. */
export interface SlidePayload {
    kind: SlideKind;
    /** Title of the service item (song title or passage reference). */
    itemTitle: string;
    /** Short label such as "Verse 1", "Chorus" or "यूहन्ना ३:१६". */
    label: string;
    /** Main (Nepali / Devanagari) lines. */
    lines: string[];
    /** Romanized lines, shown under the main lines when showRoman is true. */
    romanLines: string[];
    /** Verse reference in Nepali, e.g. "यूहन्ना ३:१६". */
    reference?: string;
    /** Verse reference in English, e.g. "John 3:16". */
    referenceEn?: string;
    /** Zero-based slide index inside the item. */
    index: number;
    /** Number of slides in the item (0 for blank). */
    total: number;
    showRoman: boolean;
}

export interface ProjectorCountPayload {
    count: number;
}

/** The empty black screen. */
export const BLANK_SLIDE: SlidePayload = {
    kind: 'blank',
    itemTitle: '',
    label: '',
    lines: [],
    romanLines: [],
    index: 0,
    total: 0,
    showRoman: false,
};

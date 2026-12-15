/**
 * Socket protocol constants. Keep these names identical to
 * projects/slideshow-lib/src/lib/slides/slide-protocol.ts in the Angular app.
 */
export const SOCKET_EVENTS = Object.freeze({
    /** control -> server: a new slide (SlidePayload) should be shown. */
    SLIDE_CHANGE: 'slideChange',
    /** server -> clients: the slide to show (SlidePayload). Also sent on connect. */
    UPDATE_SLIDE: 'updateSlide',
    /** server -> clients: { count } number of connected projector screens. */
    PROJECTOR_COUNT: 'projectorCount',
    /** server -> client: connection status message (kept for compatibility). */
    CONNECTION_STATUS: 'connection_status',
});

export const CLIENT_ROLES = Object.freeze({
    PROJECTOR: 'projector',
    CONTROL: 'control',
    /** Clients that did not say who they are: they receive slides but cannot send them. */
    VIEWER: 'viewer',
});

export const SLIDE_KINDS = Object.freeze(['song', 'verse', 'blank']);

export const PAYLOAD_LIMITS = Object.freeze({
    MAX_BYTES: 20 * 1024,
    MAX_TITLE: 200,
    MAX_LABEL: 120,
    MAX_REFERENCE: 120,
    MAX_LINES: 60,
    MAX_LINE: 4000,
    MAX_INDEX: 10000,
});

export const CONNECTION_STATUS = Object.freeze({
    SUCCESS: {
        status: 'success',
        message: 'Successfully connected to the local network.',
    },
    ERROR: {
        status: 'error',
        message: 'Connection failed. Please ensure you are connected to the same network as the server.',
    },
});

/** Split a comma separated env value into trimmed, non-empty parts. */
export function splitList(value) {
    return (value || '')
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean);
}

/** Read the server configuration from environment variables. */
export function loadConfig(env = process.env) {
    return {
        SERVER_HOST: env.SERVER_HOST || '0.0.0.0',
        SERVER_PORT: Number(env.PORT) || 3000,
        CLIENT_ORIGINS: splitList(env.CLIENT_ORIGINS || env.CLIENT_ORIGIN),
        ALLOWED_CIDRS: splitList(env.ALLOWED_CIDRS),
        ROOM_PIN: (env.ROOM_PIN || '').trim(),
        STATIC_DIR: (env.STATIC_DIR || '').trim(),
        CORS_METHODS: ['GET', 'POST'],
    };
}

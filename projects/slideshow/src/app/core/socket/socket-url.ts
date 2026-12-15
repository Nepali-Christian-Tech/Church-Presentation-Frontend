export interface LocationLike {
    protocol: string;
    hostname: string;
}

/**
 * The socket server URL: the configured one if set, otherwise the host that served
 * the app on the socket port (so it works from any machine on the church LAN).
 */
export function resolveSocketUrl(configured: string | undefined, location: LocationLike, port: number): string {
    const explicit = configured?.trim();
    if (explicit) return explicit;
    const protocol = location.protocol === 'https:' ? 'https:' : 'http:';
    const hostname = location.hostname || 'localhost';
    const host = hostname.includes(':') && !hostname.startsWith('[') ? `[${hostname}]` : hostname;
    return `${protocol}//${host}:${port}`;
}

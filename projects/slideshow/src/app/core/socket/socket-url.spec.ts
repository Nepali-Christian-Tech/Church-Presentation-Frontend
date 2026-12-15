import { resolveSocketUrl } from './socket-url';

describe('resolveSocketUrl', () => {
    it('uses the configured URL when set', () => {
        expect(resolveSocketUrl('http://10.0.0.5:4000', { protocol: 'http:', hostname: 'x' }, 3000)).toBe('http://10.0.0.5:4000');
    });
    it('derives the URL from the page host', () => {
        expect(resolveSocketUrl('', { protocol: 'http:', hostname: '192.168.1.20' }, 3000)).toBe('http://192.168.1.20:3000');
        expect(resolveSocketUrl(undefined, { protocol: 'https:', hostname: 'church.local' }, 3000)).toBe('https://church.local:3000');
    });
    it('brackets IPv6 hosts and falls back to localhost', () => {
        expect(resolveSocketUrl('', { protocol: 'http:', hostname: '::1' }, 3000)).toBe('http://[::1]:3000');
        expect(resolveSocketUrl('', { protocol: 'http:', hostname: '[::1]' }, 3000)).toBe('http://[::1]:3000');
        expect(resolveSocketUrl('', { protocol: 'file:', hostname: '' }, 3000)).toBe('http://localhost:3000');
    });
});

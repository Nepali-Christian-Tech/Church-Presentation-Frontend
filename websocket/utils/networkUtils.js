import { BlockList, isIP } from 'node:net';
import os from 'node:os';

const LOOPBACK_CIDRS = ['127.0.0.0/8', '::1/128'];

/**
 * Normalise an address from a socket handshake:
 * strips IPv4-mapped IPv6 prefixes (::ffff:192.168.1.5 -> 192.168.1.5),
 * IPv6 zone ids (fe80::1%eth0) and surrounding brackets.
 * @param {string} address
 * @returns {string} normalised address, or '' if it is not an IP address
 */
export function normalizeIp(address) {
    if (typeof address !== 'string') return '';
    let value = address.trim().replace(/^\[|\]$/g, '');
    const zone = value.indexOf('%');
    if (zone !== -1) value = value.slice(0, zone);
    const mapped = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i.exec(value);
    if (mapped) value = mapped[1];
    return isIP(value) ? value.toLowerCase() : '';
}

/**
 * Parse "a.b.c.d/nn" or "fe80::/10" into { address, prefix, family }.
 * A bare address is treated as a single host.
 * @param {string} cidr
 */
export function parseCidr(cidr) {
    const [rawAddress, rawPrefix] = String(cidr).trim().split('/');
    const address = normalizeIp(rawAddress);
    if (!address) throw new Error(`Invalid CIDR address: ${cidr}`);
    const family = isIP(address) === 4 ? 'ipv4' : 'ipv6';
    const max = family === 'ipv4' ? 32 : 128;
    const prefix = rawPrefix === undefined ? max : Number(rawPrefix);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > max) {
        throw new Error(`Invalid CIDR prefix: ${cidr}`);
    }
    return { address, prefix, family };
}

/**
 * Build a matcher for a list of CIDR ranges.
 * @param {string[]} cidrs
 * @returns {(address: string) => boolean}
 */
export function createSubnetMatcher(cidrs) {
    const list = new BlockList();
    for (const cidr of cidrs) {
        const { address, prefix, family } = parseCidr(cidr);
        list.addSubnet(address, prefix, family);
    }
    return (clientAddress) => {
        const ip = normalizeIp(clientAddress);
        if (!ip) return false;
        return list.check(ip, isIP(ip) === 4 ? 'ipv4' : 'ipv6');
    };
}

function isPrivateIPv4(address) {
    return createSubnetMatcher(['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16'])(address);
}

function isPrivateIPv6(address) {
    // Unique local (fc00::/7) and link-local (fe80::/10).
    return createSubnetMatcher(['fc00::/7', 'fe80::/10'])(address);
}

/**
 * Default allow list: the subnets of this machine's private interfaces plus loopback.
 * @param {ReturnType<typeof os.networkInterfaces>} interfaces
 * @returns {string[]}
 */
export function defaultAllowedCidrs(interfaces = os.networkInterfaces()) {
    const cidrs = new Set(LOOPBACK_CIDRS);
    for (const entries of Object.values(interfaces)) {
        for (const entry of entries || []) {
            if (entry.internal || !entry.cidr) continue;
            const isPrivate = entry.family === 'IPv4' || entry.family === 4
                ? isPrivateIPv4(entry.address)
                : isPrivateIPv6(entry.address);
            if (isPrivate) cidrs.add(entry.cidr);
        }
    }
    return [...cidrs];
}

/**
 * Check if a client address is allowed.
 * @param {string} clientIPAddress address from socket.handshake.address
 * @param {string[]} [allowedCidrs] defaults to defaultAllowedCidrs()
 * @returns {boolean}
 */
export function isClientInLocalNetwork(clientIPAddress, allowedCidrs = defaultAllowedCidrs()) {
    return createSubnetMatcher(allowedCidrs)(clientIPAddress);
}

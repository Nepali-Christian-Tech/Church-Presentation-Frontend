import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
    createSubnetMatcher,
    defaultAllowedCidrs,
    isClientInLocalNetwork,
    normalizeIp,
    parseCidr,
} from '../utils/networkUtils.js';

describe('normalizeIp', () => {
    it('strips IPv4-mapped IPv6 prefixes', () => {
        assert.equal(normalizeIp('::ffff:192.168.1.20'), '192.168.1.20');
        assert.equal(normalizeIp('::FFFF:10.0.0.1'), '10.0.0.1');
    });
    it('keeps plain addresses and loopback', () => {
        assert.equal(normalizeIp('192.168.1.20'), '192.168.1.20');
        assert.equal(normalizeIp('::1'), '::1');
    });
    it('strips zone ids and brackets', () => {
        assert.equal(normalizeIp('fe80::1%eth0'), 'fe80::1');
        assert.equal(normalizeIp('[::1]'), '::1');
    });
    it('returns empty string for garbage', () => {
        assert.equal(normalizeIp('not-an-ip'), '');
        assert.equal(normalizeIp(undefined), '');
        assert.equal(normalizeIp('192.168.1'), '');
    });
});

describe('parseCidr', () => {
    it('parses IPv4 and IPv6 ranges', () => {
        assert.deepEqual(parseCidr('192.168.1.0/24'), { address: '192.168.1.0', prefix: 24, family: 'ipv4' });
        assert.deepEqual(parseCidr('fd00::/8'), { address: 'fd00::', prefix: 8, family: 'ipv6' });
    });
    it('treats a bare address as a single host', () => {
        assert.equal(parseCidr('10.1.2.3').prefix, 32);
    });
    it('rejects invalid input', () => {
        assert.throws(() => parseCidr('192.168.1.0/33'));
        assert.throws(() => parseCidr('nope/24'));
    });
});

describe('createSubnetMatcher', () => {
    const allowed = createSubnetMatcher(['192.168.1.0/24', '127.0.0.0/8', '::1/128']);

    it('allows addresses inside the subnet, including IPv4-mapped IPv6', () => {
        assert.equal(allowed('192.168.1.1'), true);
        assert.equal(allowed('192.168.1.254'), true);
        assert.equal(allowed('::ffff:192.168.1.77'), true);
    });
    it('allows loopback in both families', () => {
        assert.equal(allowed('127.0.0.1'), true);
        assert.equal(allowed('::ffff:127.0.0.1'), true);
        assert.equal(allowed('::1'), true);
    });
    it('rejects addresses outside the subnet', () => {
        assert.equal(allowed('192.168.2.1'), false);
        // The old string-prefix check accepted this one ("192.168.1" prefix).
        assert.equal(allowed('192.168.10.5'), false);
        assert.equal(allowed('8.8.8.8'), false);
        assert.equal(allowed('2001:db8::1'), false);
        assert.equal(allowed(''), false);
    });
    it('supports non /24 subnets', () => {
        const wide = createSubnetMatcher(['10.0.0.0/16']);
        assert.equal(wide('10.0.200.3'), true);
        assert.equal(wide('10.1.0.1'), false);
    });
});

describe('defaultAllowedCidrs', () => {
    const interfaces = {
        lo: [{ address: '127.0.0.1', family: 'IPv4', internal: true, cidr: '127.0.0.1/8' }],
        wlan0: [
            { address: '192.168.101.3', family: 'IPv4', internal: false, cidr: '192.168.101.3/24' },
            { address: 'fe80::abcd', family: 'IPv6', internal: false, cidr: 'fe80::abcd/64' },
        ],
        wan0: [{ address: '203.0.113.9', family: 'IPv4', internal: false, cidr: '203.0.113.9/24' }],
    };

    it('includes loopback and private interface subnets only', () => {
        const cidrs = defaultAllowedCidrs(interfaces);
        assert.ok(cidrs.includes('127.0.0.0/8'));
        assert.ok(cidrs.includes('::1/128'));
        assert.ok(cidrs.includes('192.168.101.3/24'));
        assert.ok(cidrs.includes('fe80::abcd/64'));
        assert.ok(!cidrs.includes('203.0.113.9/24'));
    });

    it('lets neighbours on the same LAN in', () => {
        const cidrs = defaultAllowedCidrs(interfaces);
        assert.equal(isClientInLocalNetwork('::ffff:192.168.101.50', cidrs), true);
        assert.equal(isClientInLocalNetwork('192.168.102.50', cidrs), false);
        assert.equal(isClientInLocalNetwork('203.0.113.10', cidrs), false);
    });
});

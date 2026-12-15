import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { PAYLOAD_LIMITS } from '../utils/constant.js';
import { pinMatches, validateSlidePayload } from '../utils/validation.js';

const valid = () => ({
    kind: 'verse',
    itemTitle: 'यूहन्ना ३',
    label: 'यूहन्ना ३:१६',
    lines: ['किनभने परमेश्वरले संसारलाई यस्तो प्रेम गर्नुभयो'],
    romanLines: [],
    reference: 'यूहन्ना ३:१६',
    referenceEn: 'John 3:16',
    index: 0,
    total: 3,
    showRoman: true,
});

describe('validateSlidePayload', () => {
    it('accepts a valid payload and returns a clean copy', () => {
        const input = valid();
        const result = validateSlidePayload(input);
        assert.deepEqual(result, input);
        assert.notEqual(result, input);
    });

    it('drops unknown fields', () => {
        const result = validateSlidePayload({ ...valid(), evil: '<script>' });
        assert.equal(result && 'evil' in result, false);
    });

    it('accepts a blank slide without reference fields', () => {
        const blank = { kind: 'blank', itemTitle: '', label: '', lines: [], romanLines: [], index: 0, total: 0, showRoman: false };
        assert.deepEqual(validateSlidePayload(blank), blank);
    });

    it('rejects non objects', () => {
        for (const bad of [null, undefined, 'hello', 42, [], ['a']]) {
            assert.equal(validateSlidePayload(bad), null, `expected ${JSON.stringify(bad)} to be rejected`);
        }
    });

    it('rejects unknown kinds and wrong types', () => {
        assert.equal(validateSlidePayload({ ...valid(), kind: 'video' }), null);
        assert.equal(validateSlidePayload({ ...valid(), itemTitle: 5 }), null);
        assert.equal(validateSlidePayload({ ...valid(), lines: 'line' }), null);
        assert.equal(validateSlidePayload({ ...valid(), lines: [1, 2] }), null);
        assert.equal(validateSlidePayload({ ...valid(), showRoman: 'yes' }), null);
        assert.equal(validateSlidePayload({ ...valid(), reference: 7 }), null);
    });

    it('rejects bad indexes', () => {
        assert.equal(validateSlidePayload({ ...valid(), index: -1 }), null);
        assert.equal(validateSlidePayload({ ...valid(), index: 1.5 }), null);
        assert.equal(validateSlidePayload({ ...valid(), index: 3, total: 3 }), null);
    });

    it('rejects over-long strings and too many lines', () => {
        assert.equal(validateSlidePayload({ ...valid(), itemTitle: 'x'.repeat(PAYLOAD_LIMITS.MAX_TITLE + 1) }), null);
        assert.equal(validateSlidePayload({ ...valid(), lines: Array(PAYLOAD_LIMITS.MAX_LINES + 1).fill('a') }), null);
    });

    it('rejects payloads over the byte limit', () => {
        const big = Array(10).fill('क'.repeat(1000)); // 10 * 3000 bytes of UTF-8
        assert.equal(validateSlidePayload({ ...valid(), lines: big }), null);
    });

    it('rejects objects with a custom prototype', () => {
        const sneaky = Object.assign(Object.create({ polluted: true }), valid());
        assert.equal(validateSlidePayload(sneaky), null);
    });
});

describe('pinMatches', () => {
    it('matches only the exact pin', () => {
        assert.equal(pinMatches('1234', '1234'), true);
        assert.equal(pinMatches('1235', '1234'), false);
        assert.equal(pinMatches('12345', '1234'), false);
        assert.equal(pinMatches(undefined, '1234'), false);
        assert.equal(pinMatches('', ''), false);
    });
});

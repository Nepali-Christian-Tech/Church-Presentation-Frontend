import { createHash, timingSafeEqual } from 'node:crypto';
import { PAYLOAD_LIMITS, SLIDE_KINDS } from './constant.js';

const isPlainObject = (value) =>
    value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.getPrototypeOf(value) === Object.prototype;

const isBoundedString = (value, max) => typeof value === 'string' && value.length <= max;

const isStringArray = (value) =>
    Array.isArray(value)
    && value.length <= PAYLOAD_LIMITS.MAX_LINES
    && value.every((line) => isBoundedString(line, PAYLOAD_LIMITS.MAX_LINE));

const isIndex = (value) =>
    Number.isInteger(value) && value >= 0 && value <= PAYLOAD_LIMITS.MAX_INDEX;

/**
 * Validate a SlidePayload received from a control client.
 * Returns a clean copy containing only known fields, or null when invalid.
 * @param {unknown} data
 * @returns {object | null}
 */
export function validateSlidePayload(data) {
    if (!isPlainObject(data)) return null;

    let size;
    try {
        size = Buffer.byteLength(JSON.stringify(data), 'utf8');
    } catch {
        return null;
    }
    if (size > PAYLOAD_LIMITS.MAX_BYTES) return null;

    const { kind, itemTitle, label, lines, romanLines, reference, referenceEn, index, total, showRoman } = data;

    if (!SLIDE_KINDS.includes(kind)) return null;
    if (!isBoundedString(itemTitle, PAYLOAD_LIMITS.MAX_TITLE)) return null;
    if (!isBoundedString(label, PAYLOAD_LIMITS.MAX_LABEL)) return null;
    if (!isStringArray(lines) || !isStringArray(romanLines)) return null;
    if (reference !== undefined && !isBoundedString(reference, PAYLOAD_LIMITS.MAX_REFERENCE)) return null;
    if (referenceEn !== undefined && !isBoundedString(referenceEn, PAYLOAD_LIMITS.MAX_REFERENCE)) return null;
    if (!isIndex(index) || !isIndex(total)) return null;
    if (total > 0 && index >= total) return null;
    if (typeof showRoman !== 'boolean') return null;

    const clean = { kind, itemTitle, label, lines: [...lines], romanLines: [...romanLines], index, total, showRoman };
    if (reference !== undefined) clean.reference = reference;
    if (referenceEn !== undefined) clean.referenceEn = referenceEn;
    return clean;
}

/**
 * Compare two strings without leaking their content through timing.
 * @param {unknown} given
 * @param {string} expected
 */
export function pinMatches(given, expected) {
    if (typeof given !== 'string' || typeof expected !== 'string' || !expected) return false;
    const hash = (value) => createHash('sha256').update(value, 'utf8').digest();
    return timingSafeEqual(hash(given), hash(expected));
}

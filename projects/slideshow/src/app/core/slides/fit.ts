/**
 * Pick a font size (in % of stage width, i.e. cqw) so the slide text fits a 16:9 stage.
 * Nepali lines use the size; romanized lines use ROMAN_SCALE of it.
 */
export const MAX_FONT = 6;
export const MIN_FONT = 2.4;
export const ROMAN_SCALE = 0.55;

const LINE_HEIGHT = 1.3;
/** Usable text box in cqw: 16:9 stage minus padding, reference and footer. */
const BOX_WIDTH = 86;
const BOX_HEIGHT = 40;
/** Average glyph width relative to the font size. */
const GLYPH = 0.52;

function rowsFor(line: string, size: number): number {
    return Math.max(1, Math.ceil((line.length * GLYPH * size) / BOX_WIDTH));
}

export function fitFontSize(lines: string[], romanLines: string[] = []): number {
    for (let size = MAX_FONT; size > MIN_FONT; size = Math.round((size - 0.1) * 10) / 10) {
        const roman = size * ROMAN_SCALE;
        const height =
            lines.reduce((sum, line) => sum + rowsFor(line, size), 0) * size * LINE_HEIGHT
            + romanLines.reduce((sum, line) => sum + rowsFor(line, roman), 0) * roman * LINE_HEIGHT
            + (romanLines.length ? size * 0.6 : 0);
        if (height <= BOX_HEIGHT) return size;
    }
    return MIN_FONT;
}

import { createCanvas } from 'canvas';

/**
 * Font family mapping
 */
const FONT_FAMILIES: Record<number, string> = {
    1: 'Virgil, Segoe UI Emoji',
    2: 'Helvetica, Segoe UI Emoji',
    3: 'Cascadia, Segoe UI Emoji',
    4: 'Assistant, Segoe UI Emoji',
};

/**
 * Measure text dimensions using canvas
 * @param text - Text to measure
 * @param fontSize - Font size in pixels
 * @param fontFamily - Font family ID (1-4)
 * @returns Dimensions { width, height }
 */
export function measureText(
    text: string,
    fontSize: number,
    fontFamily: number = 1
): { width: number; height: number } {
    const canvas = createCanvas(100, 100);
    const context = canvas.getContext('2d');

    const family = FONT_FAMILIES[fontFamily] || FONT_FAMILIES[1];
    context.font = `${fontSize}px ${family}`;

    const lines = text.split('\n');
    let maxWidth = 0;

    // Measure width of each line
    for (const line of lines) {
        const metrics = context.measureText(line);
        maxWidth = Math.max(maxWidth, metrics.width);
    }

    // Calculate height based on line count and line height (approx 1.25 * fontSize)
    const lineHeight = fontSize * 1.25;
    const height = lines.length * lineHeight;

    return {
        width: Math.ceil(maxWidth),
        height: Math.ceil(height),
    };
}

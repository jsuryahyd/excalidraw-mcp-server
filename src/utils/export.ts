/// <reference path="../types/excalidraw-to-svg.d.ts" />
import exportToSvg from 'excalidraw-to-svg';
import { JSDOM } from 'jsdom';
import sharp from 'sharp';
import { AnyExcalidrawElement } from '../types/excalidraw';

/**
 * Setup JSDOM environment for excalidraw-to-svg
 */
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');

// Polyfill globals
const polyfills = {
    window: dom.window,
    document: dom.window.document,
    navigator: dom.window.navigator,
    TextEncoder: TextEncoder,
    TextDecoder: TextDecoder,
    crypto: {
        getRandomValues: (arr: any) => require('crypto').randomFillSync(arr),
        subtle: require('crypto').webcrypto.subtle,
    },
    ResizeObserver: class ResizeObserver {
        observe() { }
        unobserve() { }
        disconnect() { }
    },
};

Object.entries(polyfills).forEach(([key, value]) => {
    if (!global[key as keyof typeof global]) {
        Object.defineProperty(global, key, {
            value,
            writable: true,
            configurable: true,
        });
    }
});

// Polyfill for requestAnimationFrame
if (!global.requestAnimationFrame) {
    (global as any).requestAnimationFrame = (callback: any) => setTimeout(callback, 0);
}
if (!global.cancelAnimationFrame) {
    (global as any).cancelAnimationFrame = (id: any) => clearTimeout(id);
}

/**
 * Convert Excalidraw elements to SVG string
 */
export async function generateSvg(
    elements: AnyExcalidrawElement[],
    appState: any = {},
    files: any = {}
): Promise<string> {
    const svg = await exportToSvg({
        elements,
        appState: {
            ...appState,
            exportWithDarkMode: false,
            viewBackgroundColor: appState.viewBackgroundColor || '#ffffff',
        },
        files,
    });
    return svg.outerHTML;
}

/**
 * Convert Excalidraw elements to PNG buffer
 */
export async function generatePng(
    elements: AnyExcalidrawElement[],
    appState: any = {},
    files: any = {},
    scale: number = 1
): Promise<Buffer> {
    const svg = await generateSvg(elements, appState, files);
    return sharp(Buffer.from(svg))
        .png()
        .toBuffer();
}

/**
 * Convert Excalidraw elements to WebP buffer
 */
export async function generateWebp(
    elements: AnyExcalidrawElement[],
    appState: any = {},
    files: any = {},
    scale: number = 1
): Promise<Buffer> {
    const svg = await generateSvg(elements, appState, files);
    return sharp(Buffer.from(svg))
        .webp()
        .toBuffer();
}

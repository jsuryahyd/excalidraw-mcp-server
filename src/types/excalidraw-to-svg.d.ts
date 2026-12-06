declare module 'excalidraw-to-svg' {
    import { AnyExcalidrawElement } from './excalidraw';

    export interface ExportToSvgOptions {
        elements: AnyExcalidrawElement[];
        appState?: any;
        files?: any;
        exportPadding?: number;
    }

    export default function exportToSvg(options: ExportToSvgOptions): Promise<SVGElement>;
}

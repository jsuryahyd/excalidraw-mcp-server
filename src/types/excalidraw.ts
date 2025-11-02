/**
 * Excalidraw element types and interfaces
 * Based on the official Excalidraw specification
 */

/**
 * Supported Excalidraw element types
 */
export type ExcalidrawElementType =
  | 'rectangle'
  | 'ellipse'
  | 'diamond'
  | 'arrow'
  | 'line'
  | 'text'
  | 'freedraw'
  | 'image'
  | 'frame';

/**
 * Stroke style options
 */
export type StrokeStyle = 'solid' | 'dashed' | 'dotted';

/**
 * Fill style options
 */
export type FillStyle = 'hachure' | 'cross-hatch' | 'solid';

/**
 * Text alignment options
 */
export type TextAlign = 'left' | 'center' | 'right';

/**
 * Vertical alignment options
 */
export type VerticalAlign = 'top' | 'middle' | 'bottom';

/**
 * Font family options
 */
export type FontFamily = 1 | 2 | 3 | 4; // 1: Virgil, 2: Helvetica, 3: Cascadia, 4: Assistant

/**
 * Element binding for arrows
 */
export interface ElementBinding {
  elementId: string;
  focus: number;
  gap: number;
  fixedPoint?: [number, number] | null;
}

/**
 * Point for lines, arrows, and freedraw elements
 */
export type Point = [number, number];

/**
 * Base Excalidraw element interface
 */
export interface ExcalidrawElement {
  id: string;
  type: ExcalidrawElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  angle: number;
  strokeColor: string;
  backgroundColor: string;
  fillStyle: FillStyle;
  strokeWidth: number;
  strokeStyle: StrokeStyle;
  roughness: number;
  opacity: number;
  groupIds: string[];
  frameId: string | null;
  locked: boolean;
  link: string | null;
  version: number;
  versionNonce: number;
  isDeleted: boolean;
  boundElements?: { id: string; type: 'arrow' | 'text' }[] | null;
}

/**
 * Rectangle element
 */
export interface RectangleElement extends ExcalidrawElement {
  type: 'rectangle';
  roundness?: { type: number; value?: number } | null;
}

/**
 * Ellipse element
 */
export interface EllipseElement extends ExcalidrawElement {
  type: 'ellipse';
}

/**
 * Diamond element
 */
export interface DiamondElement extends ExcalidrawElement {
  type: 'diamond';
}

/**
 * Arrow element with bindings
 */
export interface ArrowElement extends ExcalidrawElement {
  type: 'arrow';
  points: Point[];
  startBinding: ElementBinding | null;
  endBinding: ElementBinding | null;
  startArrowhead: 'arrow' | 'bar' | 'dot' | null;
  endArrowhead: 'arrow' | 'bar' | 'dot' | null;
}

/**
 * Line element
 */
export interface LineElement extends ExcalidrawElement {
  type: 'line';
  points: Point[];
  startBinding: ElementBinding | null;
  endBinding: ElementBinding | null;
  startArrowhead: null;
  endArrowhead: null;
}

/**
 * Text element
 */
export interface TextElement extends ExcalidrawElement {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: FontFamily;
  textAlign: TextAlign;
  verticalAlign: VerticalAlign;
  lineHeight: number;
  containerId: string | null;
  originalText: string;
}

/**
 * Freedraw element
 */
export interface FreedrawElement extends ExcalidrawElement {
  type: 'freedraw';
  points: Point[];
  pressures: number[];
  simulatePressure: boolean;
}

/**
 * Image element
 */
export interface ImageElement extends ExcalidrawElement {
  type: 'image';
  fileId: string;
  scale: [number, number];
  status: 'pending' | 'saved' | 'error';
}

/**
 * Frame element for organizing sections
 */
export interface FrameElement extends ExcalidrawElement {
  type: 'frame';
  name: string | null;
}

/**
 * Union type of all element types
 */
export type AnyExcalidrawElement =
  | RectangleElement
  | EllipseElement
  | DiamondElement
  | ArrowElement
  | LineElement
  | TextElement
  | FreedrawElement
  | ImageElement
  | FrameElement;

/**
 * Bounding box for collision detection
 */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}
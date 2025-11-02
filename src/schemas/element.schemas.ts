/**
 * Zod schemas for validating MCP tool inputs
 * Implements FR-004, FR-054: Input validation using Zod
 */

import { z } from 'zod';

/**
 * Common element properties schema
 */
const baseElementSchema = z.object({
  id: z.string().min(1, 'Element ID is required'),
  x: z.number(),
  y: z.number(),
  width: z.number().min(0, 'Width must be non-negative'),
  height: z.number().min(0, 'Height must be non-negative'),
  angle: z.number().default(0),
  strokeColor: z.string().default('#000000'),
  backgroundColor: z.string().default('transparent'),
  fillStyle: z.enum(['hachure', 'cross-hatch', 'solid']).default('hachure'),
  strokeWidth: z.number().min(0).default(1),
  strokeStyle: z.enum(['solid', 'dashed', 'dotted']).default('solid'),
  roughness: z.number().min(0).max(2).default(1),
  opacity: z.number().min(0).max(100).default(100),
  groupIds: z.array(z.string()).default([]),
  frameId: z.string().nullable().default(null),
  locked: z.boolean().default(false),
  link: z.string().nullable().default(null),
});

/**
 * Point schema for lines, arrows, and freedraw
 */
const pointSchema = z.tuple([z.number(), z.number()]);

/**
 * Element binding schema for arrows
 */
const elementBindingSchema = z.object({
  elementId: z.string(),
  focus: z.number(),
  gap: z.number(),
  fixedPoint: z.tuple([z.number(), z.number()]).nullable().optional(),
});

/**
 * Rectangle element schema
 */
export const rectangleElementSchema = baseElementSchema.extend({
  type: z.literal('rectangle'),
  roundness: z
    .object({
      type: z.number(),
      value: z.number().optional(),
    })
    .nullable()
    .optional(),
});

/**
 * Ellipse element schema
 */
export const ellipseElementSchema = baseElementSchema.extend({
  type: z.literal('ellipse'),
});

/**
 * Diamond element schema
 */
export const diamondElementSchema = baseElementSchema.extend({
  type: z.literal('diamond'),
});

/**
 * Arrow element schema
 */
export const arrowElementSchema = baseElementSchema.extend({
  type: z.literal('arrow'),
  points: z.array(pointSchema).min(2, 'Arrow must have at least 2 points'),
  startBinding: elementBindingSchema.nullable().default(null),
  endBinding: elementBindingSchema.nullable().default(null),
  startArrowhead: z.enum(['arrow', 'bar', 'dot']).nullable().default(null),
  endArrowhead: z.enum(['arrow', 'bar', 'dot']).nullable().default('arrow'),
});

/**
 * Line element schema
 */
export const lineElementSchema = baseElementSchema.extend({
  type: z.literal('line'),
  points: z.array(pointSchema).min(2, 'Line must have at least 2 points'),
  startBinding: elementBindingSchema.nullable().default(null),
  endBinding: elementBindingSchema.nullable().default(null),
});

/**
 * Text element schema
 */
export const textElementSchema = baseElementSchema.extend({
  type: z.literal('text'),
  text: z.string(),
  fontSize: z.number().min(1).default(20),
  fontFamily: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).default(1),
  textAlign: z.enum(['left', 'center', 'right']).default('left'),
  verticalAlign: z.enum(['top', 'middle', 'bottom']).default('top'),
  lineHeight: z.number().min(0).default(1.25),
  containerId: z.string().nullable().default(null),
});

/**
 * Freedraw element schema
 */
export const freedrawElementSchema = baseElementSchema.extend({
  type: z.literal('freedraw'),
  points: z.array(pointSchema).min(1, 'Freedraw must have at least 1 point'),
  pressures: z.array(z.number()).default([]),
  simulatePressure: z.boolean().default(true),
});

/**
 * Image element schema
 */
export const imageElementSchema = baseElementSchema.extend({
  type: z.literal('image'),
  fileId: z.string(),
  scale: z.tuple([z.number(), z.number()]).default([1, 1]),
  status: z.enum(['pending', 'saved', 'error']).default('pending'),
});

/**
 * Frame element schema
 */
export const frameElementSchema = baseElementSchema.extend({
  type: z.literal('frame'),
  name: z.string().nullable().default(null),
});

/**
 * Union schema for any element type
 */
export const anyElementSchema = z.discriminatedUnion('type', [
  rectangleElementSchema,
  ellipseElementSchema,
  diamondElementSchema,
  arrowElementSchema,
  lineElementSchema,
  textElementSchema,
  freedrawElementSchema,
  imageElementSchema,
  frameElementSchema,
]);

/**
 * Schema for batch element creation
 */
export const batchCreateElementsSchema = z.object({
  elements: z.array(anyElementSchema).min(1, 'At least one element is required'),
});

/**
 * Schema for element update
 */
export const updateElementSchema = z.object({
  id: z.string(),
  expectedVersion: z.number(),
  updates: z.record(z.unknown()),
});

/**
 * Schema for element deletion
 */
export const deleteElementSchema = z.object({
  id: z.string(),
  expectedVersion: z.number(),
});

/**
 * Type exports for TypeScript
 */
export type RectangleElementInput = z.infer<typeof rectangleElementSchema>;
export type EllipseElementInput = z.infer<typeof ellipseElementSchema>;
export type DiamondElementInput = z.infer<typeof diamondElementSchema>;
export type ArrowElementInput = z.infer<typeof arrowElementSchema>;
export type LineElementInput = z.infer<typeof lineElementSchema>;
export type TextElementInput = z.infer<typeof textElementSchema>;
export type FreedrawElementInput = z.infer<typeof freedrawElementSchema>;
export type ImageElementInput = z.infer<typeof imageElementSchema>;
export type FrameElementInput = z.infer<typeof frameElementSchema>;
export type AnyElementInput = z.infer<typeof anyElementSchema>;
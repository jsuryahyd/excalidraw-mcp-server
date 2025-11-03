/**
 * Intelligent positioning utilities for Excalidraw elements
 * Implements FR-016, FR-017, FR-018, FR-019
 */

import { BoundingBox } from '../types/excalidraw.js';

/**
 * Direction preference for positioning new elements
 */
export type PositionDirection = 'right' | 'below' | 'left' | 'above';

/**
 * Result of position suggestion
 */
export interface PositionSuggestion {
  x: number;
  y: number;
  hasOverlap: boolean;
  overlapCount: number;
  warning?: string;
}

/**
 * Configuration for positioning algorithm
 */
export interface PositioningConfig {
  minSpacing: number; // Minimum spacing between elements (default: 20px)
  preferredDirection?: PositionDirection;
  allowOverlap?: boolean;
}

/**
 * Check if two bounding boxes overlap
 * @param box1 - First bounding box
 * @param box2 - Second bounding box
 * @returns True if boxes overlap
 */
export function checkOverlap(box1: BoundingBox, box2: BoundingBox): boolean {
  return !(
    box1.x + box1.width <= box2.x ||
    box2.x + box2.width <= box1.x ||
    box1.y + box1.height <= box2.y ||
    box2.y + box2.height <= box1.y
  );
}

/**
 * Calculate overlap area between two bounding boxes
 * @param box1 - First bounding box
 * @param box2 - Second bounding box
 * @returns Overlap area in square pixels
 */
export function calculateOverlapArea(box1: BoundingBox, box2: BoundingBox): number {
  if (!checkOverlap(box1, box2)) {
    return 0;
  }

  const overlapX = Math.min(box1.x + box1.width, box2.x + box2.width) - Math.max(box1.x, box2.x);
  const overlapY =
    Math.min(box1.y + box1.height, box2.y + box2.height) - Math.max(box1.y, box2.y);

  return overlapX * overlapY;
}

/**
 * Count overlaps for a proposed bounding box
 * @param proposedBox - The proposed bounding box
 * @param existingBoxes - Map of existing element bounding boxes
 * @returns Number of overlapping elements
 */
export function countOverlaps(
  proposedBox: BoundingBox,
  existingBoxes: Map<string, BoundingBox>
): number {
  let count = 0;
  for (const box of existingBoxes.values()) {
    if (checkOverlap(proposedBox, box)) {
      count++;
    }
  }
  return count;
}

/**
 * Calculate total overlap area for a proposed bounding box
 * @param proposedBox - The proposed bounding box
 * @param existingBoxes - Map of existing element bounding boxes
 * @returns Total overlap area in square pixels
 */
export function calculateTotalOverlap(
  proposedBox: BoundingBox,
  existingBoxes: Map<string, BoundingBox>
): number {
  let totalArea = 0;
  for (const box of existingBoxes.values()) {
    totalArea += calculateOverlapArea(proposedBox, box);
  }
  return totalArea;
}

/**
 * Suggest optimal position for a new element
 * @param width - Width of the new element
 * @param height - Height of the new element
 * @param existingBoxes - Map of existing element bounding boxes
 * @param config - Positioning configuration
 * @returns Suggested position with overlap information
 */
export function suggestPosition(
  width: number,
  height: number,
  existingBoxes: Map<string, BoundingBox>,
  config: PositioningConfig = { minSpacing: 20 }
): PositionSuggestion {
  const minSpacing = config.minSpacing || 20;
  const preferredDirection = config.preferredDirection;
  const allowOverlap = config.allowOverlap || false;

  // If no existing elements, start at origin with some padding
  if (existingBoxes.size === 0) {
    return {
      x: 100,
      y: 100,
      hasOverlap: false,
      overlapCount: 0,
    };
  }

  // Find the best position based on preferred direction or try all directions
  const directions: PositionDirection[] = preferredDirection
    ? [preferredDirection]
    : ['right', 'below', 'left', 'above'];

  let bestSuggestion: PositionSuggestion | null = null;
  let minOverlap = Infinity;

  for (const direction of directions) {
    const candidates = generateCandidatePositions(
      width,
      height,
      existingBoxes,
      direction,
      minSpacing
    );

    for (const candidate of candidates) {
      const proposedBox: BoundingBox = {
        x: candidate.x,
        y: candidate.y,
        width,
        height,
      };

      const overlapCount = countOverlaps(proposedBox, existingBoxes);
      const totalOverlap = calculateTotalOverlap(proposedBox, existingBoxes);

      // If no overlap found, return immediately
      if (overlapCount === 0) {
        return {
          x: candidate.x,
          y: candidate.y,
          hasOverlap: false,
          overlapCount: 0,
        };
      }

      // Track best option with minimum overlap
      if (totalOverlap < minOverlap) {
        minOverlap = totalOverlap;
        bestSuggestion = {
          x: candidate.x,
          y: candidate.y,
          hasOverlap: true,
          overlapCount,
          warning: allowOverlap
            ? undefined
            : `Warning: Suggested position overlaps with ${overlapCount} existing element(s). Consider adjusting canvas layout.`,
        };
      }
    }
  }

  // Return best suggestion found, or default position if none found
  return (
    bestSuggestion || {
      x: 100,
      y: 100,
      hasOverlap: false,
      overlapCount: 0,
    }
  );
}

/**
 * Generate candidate positions based on direction
 * @param width - Width of the new element
 * @param height - Height of the new element
 * @param existingBoxes - Map of existing element bounding boxes
 * @param direction - Preferred direction
 * @param minSpacing - Minimum spacing between elements
 * @returns Array of candidate positions
 */
function generateCandidatePositions(
  width: number,
  height: number,
  existingBoxes: Map<string, BoundingBox>,
  direction: PositionDirection,
  minSpacing: number
): Array<{ x: number; y: number }> {
  const candidates: Array<{ x: number; y: number }> = [];
  const boxes = Array.from(existingBoxes.values());

  // Sort boxes by position based on direction
  switch (direction) {
    case 'right':
      boxes.sort((a, b) => b.x + b.width - (a.x + a.width));
      break;
    case 'below':
      boxes.sort((a, b) => b.y + b.height - (a.y + a.height));
      break;
    case 'left':
      boxes.sort((a, b) => a.x - b.x);
      break;
    case 'above':
      boxes.sort((a, b) => a.y - b.y);
      break;
  }

  // Generate candidates for each existing element
  for (const box of boxes) {
    switch (direction) {
      case 'right':
        candidates.push({
          x: box.x + box.width + minSpacing,
          y: box.y,
        });
        break;
      case 'below':
        candidates.push({
          x: box.x,
          y: box.y + box.height + minSpacing,
        });
        break;
      case 'left':
        candidates.push({
          x: box.x - width - minSpacing,
          y: box.y,
        });
        break;
      case 'above':
        candidates.push({
          x: box.x,
          y: box.y - height - minSpacing,
        });
        break;
    }
  }

  // Add some grid-based candidates for better coverage
  const gridStep = Math.max(width, height) + minSpacing;
  for (let i = 0; i < 5; i++) {
    switch (direction) {
      case 'right':
        candidates.push({ x: 100 + i * gridStep, y: 100 });
        break;
      case 'below':
        candidates.push({ x: 100, y: 100 + i * gridStep });
        break;
      case 'left':
        candidates.push({ x: 100 - i * gridStep, y: 100 });
        break;
      case 'above':
        candidates.push({ x: 100, y: 100 - i * gridStep });
        break;
    }
  }

  return candidates;
}

/**
 * Find available space regions on the canvas
 * @param existingBoxes - Map of existing element bounding boxes
 * @param minWidth - Minimum width of space needed
 * @param minHeight - Minimum height of space needed
 * @returns Array of available space regions
 */
export function findAvailableSpace(
  existingBoxes: Map<string, BoundingBox>,
  minWidth: number,
  minHeight: number
): BoundingBox[] {
  if (existingBoxes.size === 0) {
    return [{ x: 0, y: 0, width: 10000, height: 10000 }];
  }

  // This is a simplified implementation
  // A more sophisticated algorithm could use space partitioning
  const availableRegions: BoundingBox[] = [];

  // Find bounds of existing elements
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  for (const box of existingBoxes.values()) {
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }

  // Add regions around the existing content
  availableRegions.push(
    { x: maxX + 50, y: minY, width: minWidth, height: minHeight }, // Right
    { x: minX, y: maxY + 50, width: minWidth, height: minHeight }, // Below
    { x: minX - minWidth - 50, y: minY, width: minWidth, height: minHeight }, // Left
    { x: minX, y: minY - minHeight - 50, width: minWidth, height: minHeight } // Above
  );

  return availableRegions;
}
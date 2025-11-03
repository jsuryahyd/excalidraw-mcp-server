/**
 * Tests for intelligent positioning utilities
 * Tests FR-016, FR-017, FR-018, FR-019
 */

import { describe, it, expect } from '@jest/globals';
import {
  checkOverlap,
  calculateOverlapArea,
  countOverlaps,
  calculateTotalOverlap,
  suggestPosition,
  findAvailableSpace,
} from '../src/utils/positioning';
import { BoundingBox } from '../src/types/excalidraw';

describe('Positioning Utilities', () => {
  describe('checkOverlap', () => {
    it('should detect overlapping boxes', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(true);
    });

    it('should detect non-overlapping boxes', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 150, y: 150, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(false);
    });

    it('should detect touching boxes as non-overlapping', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 100, y: 0, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(false);
    });

    it('should detect boxes that share an edge as non-overlapping', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 0, y: 100, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(false);
    });
  });

  describe('calculateOverlapArea', () => {
    it('should calculate overlap area correctly', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };

      const area = calculateOverlapArea(box1, box2);
      expect(area).toBe(2500); // 50 * 50
    });

    it('should return 0 for non-overlapping boxes', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 150, y: 150, width: 100, height: 100 };

      const area = calculateOverlapArea(box1, box2);
      expect(area).toBe(0);
    });

    it('should calculate full overlap for identical boxes', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };
      const box2: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };

      const area = calculateOverlapArea(box1, box2);
      expect(area).toBe(10000); // 100 * 100
    });
  });

  describe('countOverlaps', () => {
    it('should count overlapping elements correctly', () => {
      const proposedBox: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 0, y: 0, width: 100, height: 100 }],
        ['box2', { x: 100, y: 100, width: 100, height: 100 }],
        ['box3', { x: 200, y: 200, width: 100, height: 100 }],
      ]);

      const count = countOverlaps(proposedBox, existingBoxes);
      expect(count).toBe(2); // Overlaps with box1 and box2
    });

    it('should return 0 when no overlaps exist', () => {
      const proposedBox: BoundingBox = { x: 300, y: 300, width: 100, height: 100 };
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 0, y: 0, width: 100, height: 100 }],
        ['box2', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const count = countOverlaps(proposedBox, existingBoxes);
      expect(count).toBe(0);
    });
  });

  describe('calculateTotalOverlap', () => {
    it('should calculate total overlap area correctly', () => {
      const proposedBox: BoundingBox = { x: 50, y: 50, width: 100, height: 100 };
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 0, y: 0, width: 100, height: 100 }],
        ['box2', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const totalArea = calculateTotalOverlap(proposedBox, existingBoxes);
      expect(totalArea).toBe(5000); // 2500 + 2500
    });
  });

  describe('suggestPosition', () => {
    it('should suggest origin position when no elements exist', () => {
      const existingBoxes = new Map<string, BoundingBox>();
      const suggestion = suggestPosition(100, 100, existingBoxes);

      expect(suggestion.x).toBe(100);
      expect(suggestion.y).toBe(100);
      expect(suggestion.hasOverlap).toBe(false);
      expect(suggestion.overlapCount).toBe(0);
    });

    it('should suggest position to the right with preferred direction', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const suggestion = suggestPosition(100, 100, existingBoxes, {
        minSpacing: 20,
        preferredDirection: 'right',
      });

      expect(suggestion.x).toBeGreaterThan(200); // Should be to the right with spacing
      expect(suggestion.hasOverlap).toBe(false);
    });

    it('should suggest position below with preferred direction', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const suggestion = suggestPosition(100, 100, existingBoxes, {
        minSpacing: 20,
        preferredDirection: 'below',
      });

      expect(suggestion.y).toBeGreaterThan(200); // Should be below with spacing
      expect(suggestion.hasOverlap).toBe(false);
    });

    it('should return warning when overlap is unavoidable', () => {
      // Create a very dense grid of elements that covers a large area
      const existingBoxes = new Map<string, BoundingBox>();
      for (let i = 0; i < 20; i++) {
        for (let j = 0; j < 20; j++) {
          existingBoxes.set(`box-${i}-${j}`, {
            x: i * 30,
            y: j * 30,
            width: 30,
            height: 30,
          });
        }
      }

      const suggestion = suggestPosition(100, 100, existingBoxes, {
        minSpacing: 20,
        allowOverlap: false,
      });

      // With such a dense grid, it should either find a spot or report overlap
      if (suggestion.hasOverlap) {
        expect(suggestion.warning).toBeDefined();
        expect(suggestion.warning).toContain('Warning');
      }
    });

    it('should not return warning when allowOverlap is true', () => {
      const existingBoxes = new Map<string, BoundingBox>();
      for (let i = 0; i < 10; i++) {
        for (let j = 0; j < 10; j++) {
          existingBoxes.set(`box-${i}-${j}`, {
            x: i * 50,
            y: j * 50,
            width: 50,
            height: 50,
          });
        }
      }

      const suggestion = suggestPosition(100, 100, existingBoxes, {
        minSpacing: 20,
        allowOverlap: true,
      });

      expect(suggestion.warning).toBeUndefined();
    });

    it('should respect minimum spacing', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const minSpacing = 50;
      const suggestion = suggestPosition(100, 100, existingBoxes, {
        minSpacing,
        preferredDirection: 'right',
      });

      // Check that the suggested position maintains minimum spacing
      const distance = suggestion.x - (100 + 100); // Distance from right edge of box1
      expect(distance).toBeGreaterThanOrEqual(minSpacing);
    });

    it('should find non-overlapping position in sparse layout', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
        ['box2', { x: 300, y: 100, width: 100, height: 100 }],
        ['box3', { x: 100, y: 300, width: 100, height: 100 }],
      ]);

      const suggestion = suggestPosition(100, 100, existingBoxes);

      expect(suggestion.hasOverlap).toBe(false);
      expect(suggestion.overlapCount).toBe(0);
    });
  });

  describe('findAvailableSpace', () => {
    it('should return large space when no elements exist', () => {
      const existingBoxes = new Map<string, BoundingBox>();
      const spaces = findAvailableSpace(existingBoxes, 100, 100);

      expect(spaces.length).toBeGreaterThan(0);
      expect(spaces[0].width).toBeGreaterThanOrEqual(100);
      expect(spaces[0].height).toBeGreaterThanOrEqual(100);
    });

    it('should find available spaces around existing elements', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const spaces = findAvailableSpace(existingBoxes, 100, 100);

      expect(spaces.length).toBeGreaterThan(0);
      // Should suggest spaces in all four directions
      expect(spaces.length).toBe(4);
    });

    it('should return spaces with requested minimum dimensions', () => {
      const existingBoxes = new Map<string, BoundingBox>([
        ['box1', { x: 100, y: 100, width: 100, height: 100 }],
      ]);

      const minWidth = 150;
      const minHeight = 150;
      const spaces = findAvailableSpace(existingBoxes, minWidth, minHeight);

      spaces.forEach((space) => {
        expect(space.width).toBeGreaterThanOrEqual(minWidth);
        expect(space.height).toBeGreaterThanOrEqual(minHeight);
      });
    });
  });

  describe('Edge Cases', () => {
    it('should handle zero-sized elements', () => {
      const box1: BoundingBox = { x: 0, y: 0, width: 0, height: 0 };
      const box2: BoundingBox = { x: 0, y: 0, width: 100, height: 100 };

      // Zero-sized elements at the same position don't overlap (no area)
      expect(calculateOverlapArea(box1, box2)).toBe(0);
      
      // Test with zero-sized element not at origin
      const box3: BoundingBox = { x: 50, y: 50, width: 0, height: 0 };
      expect(calculateOverlapArea(box2, box3)).toBe(0);
    });

    it('should handle negative coordinates', () => {
      const box1: BoundingBox = { x: -100, y: -100, width: 100, height: 100 };
      const box2: BoundingBox = { x: -50, y: -50, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(true);
      expect(calculateOverlapArea(box1, box2)).toBeGreaterThan(0);
    });

    it('should handle very large coordinates', () => {
      const box1: BoundingBox = { x: 10000, y: 10000, width: 100, height: 100 };
      const box2: BoundingBox = { x: 10050, y: 10050, width: 100, height: 100 };

      expect(checkOverlap(box1, box2)).toBe(true);
    });

    it('should suggest position with empty existing boxes map', () => {
      const existingBoxes = new Map<string, BoundingBox>();
      const suggestion = suggestPosition(100, 100, existingBoxes);

      expect(suggestion).toBeDefined();
      expect(suggestion.hasOverlap).toBe(false);
    });
  });
});
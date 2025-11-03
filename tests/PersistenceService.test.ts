/**
 * Integration tests for PersistenceService
 * Tests FR-027 through FR-033: Diagram persistence
 */

import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as fs from 'fs';
import * as path from 'path';
import { DatabaseManager } from '../src/database/Database';
import { PersistenceService } from '../src/persistence/PersistenceService';
import { AnyExcalidrawElement } from '../src/types/excalidraw';

describe('PersistenceService Integration Tests', () => {
  let db: DatabaseManager;
  let persistenceService: PersistenceService;
  const testDataDir = path.join(__dirname, 'test-data');
  const testDbPath = path.join(testDataDir, 'test-diagrams.db');

  beforeEach(() => {
    // Create test data directory
    if (!fs.existsSync(testDataDir)) {
      fs.mkdirSync(testDataDir, { recursive: true });
    }

    // Initialize database and persistence service
    db = new DatabaseManager(testDbPath, testDataDir);
    persistenceService = new PersistenceService(db);
  });

  afterEach(() => {
    // Clean up
    db.close();

    // Remove test data directory
    if (fs.existsSync(testDataDir)) {
      fs.rmSync(testDataDir, { recursive: true, force: true });
    }
  });

  describe('saveDiagram (FR-027, FR-028)', () => {
    it('should save a diagram with elements to disk and database', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      const metadata = await persistenceService.saveDiagram(
        'test-diagram-1',
        'Test Diagram',
        elements
      );

      // Verify metadata
      expect(metadata.id).toBe('test-diagram-1');
      expect(metadata.name).toBe('Test Diagram');
      expect(metadata.elementCount).toBe(1);
      expect(metadata.filePath).toBe('test-diagram-1.excalidraw');

      // Verify file exists
      const filePath = path.join(db.getDiagramsDirectory(), metadata.filePath);
      expect(fs.existsSync(filePath)).toBe(true);

      // Verify database entry
      const dbMetadata = db.getDiagramMetadata('test-diagram-1');
      expect(dbMetadata).toBeDefined();
      expect(dbMetadata?.name).toBe('Test Diagram');
    });

    it('should update existing diagram', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      // Save initial version
      const metadata1 = await persistenceService.saveDiagram(
        'test-diagram-2',
        'Test Diagram',
        elements
      );

      // Wait a bit to ensure different timestamp
      await new Promise((resolve) => setTimeout(resolve, 10));

      // Update with more elements
      const updatedElements = [
        ...elements,
        {
          ...elements[0],
          id: 'rect2',
          x: 300,
        },
      ];

      const metadata2 = await persistenceService.saveDiagram(
        'test-diagram-2',
        'Test Diagram Updated',
        updatedElements
      );

      // Verify metadata updated
      expect(metadata2.id).toBe('test-diagram-2');
      expect(metadata2.name).toBe('Test Diagram Updated');
      expect(metadata2.elementCount).toBe(2);
      expect(metadata2.createdAt).toBe(metadata1.createdAt); // Should preserve original creation time
      expect(metadata2.updatedAt).not.toBe(metadata1.updatedAt); // Should have new update time
    });
  });

  describe('loadDiagram (FR-029)', () => {
    it('should load a saved diagram', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      await persistenceService.saveDiagram('test-diagram-3', 'Test Diagram', elements);

      const loaded = await persistenceService.loadDiagram('test-diagram-3');

      expect(loaded.type).toBe('excalidraw');
      expect(loaded.elements).toHaveLength(1);
      expect(loaded.elements[0].id).toBe('rect1');
    });

    it('should throw error for non-existent diagram', async () => {
      await expect(persistenceService.loadDiagram('non-existent')).rejects.toThrow(
        'Diagram not found'
      );
    });
  });

  describe('listDiagrams (FR-032)', () => {
    it('should list all saved diagrams', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      await persistenceService.saveDiagram('diagram-1', 'Diagram 1', elements);
      await persistenceService.saveDiagram('diagram-2', 'Diagram 2', elements);
      await persistenceService.saveDiagram('diagram-3', 'Diagram 3', elements);

      const diagrams = await persistenceService.listDiagrams();

      expect(diagrams).toHaveLength(3);
      expect(diagrams.map((d) => d.name)).toContain('Diagram 1');
      expect(diagrams.map((d) => d.name)).toContain('Diagram 2');
      expect(diagrams.map((d) => d.name)).toContain('Diagram 3');
    });

    it('should return empty array when no diagrams exist', async () => {
      const diagrams = await persistenceService.listDiagrams();
      expect(diagrams).toHaveLength(0);
    });
  });

  describe('deleteDiagram', () => {
    it('should delete diagram from both file and database', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      const metadata = await persistenceService.saveDiagram(
        'test-diagram-4',
        'Test Diagram',
        elements
      );

      const filePath = path.join(db.getDiagramsDirectory(), metadata.filePath);
      expect(fs.existsSync(filePath)).toBe(true);

      const deleted = await persistenceService.deleteDiagram('test-diagram-4');

      expect(deleted).toBe(true);
      expect(fs.existsSync(filePath)).toBe(false);
      expect(db.getDiagramMetadata('test-diagram-4')).toBeUndefined();
    });

    it('should return false for non-existent diagram', async () => {
      const deleted = await persistenceService.deleteDiagram('non-existent');
      expect(deleted).toBe(false);
    });
  });

  describe('exportDiagram (FR-030)', () => {
    it('should export diagram in standard Excalidraw format', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      await persistenceService.saveDiagram('test-diagram-5', 'Test Diagram', elements);

      const exportData = await persistenceService.exportDiagram('test-diagram-5');
      const parsed = JSON.parse(exportData);

      expect(parsed.type).toBe('excalidraw');
      expect(parsed.version).toBe(2);
      expect(parsed.elements).toHaveLength(1);
      expect(parsed.elements[0].id).toBe('rect1');
    });
  });

  describe('importDiagram (FR-031)', () => {
    it('should import diagram from standard Excalidraw format', async () => {
      const excalidrawData = {
        type: 'excalidraw',
        version: 2,
        source: 'https://excalidraw.com',
        elements: [
          {
            id: 'imported-rect',
            type: 'rectangle',
            x: 50,
            y: 50,
            width: 100,
            height: 100,
            angle: 0,
            strokeColor: '#000000',
            backgroundColor: 'transparent',
            fillStyle: 'solid',
            strokeWidth: 2,
            strokeStyle: 'solid',
            roughness: 1,
            opacity: 100,
            groupIds: [],
            frameId: null,
            locked: false,
            link: null,
            version: 1,
            versionNonce: 789012,
            isDeleted: false,
            boundElements: null,
          },
        ],
      };

      const metadata = await persistenceService.importDiagram(
        'Imported Diagram',
        JSON.stringify(excalidrawData)
      );

      expect(metadata.name).toBe('Imported Diagram');
      expect(metadata.elementCount).toBe(1);

      // Verify we can load it
      const loaded = await persistenceService.loadDiagram(metadata.id);
      expect(loaded.elements).toHaveLength(1);
      expect(loaded.elements[0].id).toBe('imported-rect');
    });

    it('should reject invalid Excalidraw format', async () => {
      const invalidData = {
        type: 'invalid',
        elements: [],
      };

      await expect(
        persistenceService.importDiagram('Invalid', JSON.stringify(invalidData))
      ).rejects.toThrow('Invalid Excalidraw format');
    });

    it('should reject data without elements', async () => {
      const invalidData = {
        type: 'excalidraw',
        version: 2,
      };

      await expect(
        persistenceService.importDiagram('Invalid', JSON.stringify(invalidData))
      ).rejects.toThrow('Invalid Excalidraw format');
    });
  });

  describe('Atomicity', () => {
    it('should rollback file creation if database save fails', async () => {
      const elements: AnyExcalidrawElement[] = [
        {
          id: 'rect1',
          type: 'rectangle',
          x: 100,
          y: 100,
          width: 200,
          height: 150,
          angle: 0,
          strokeColor: '#000000',
          backgroundColor: 'transparent',
          fillStyle: 'solid',
          strokeWidth: 2,
          strokeStyle: 'solid',
          roughness: 1,
          opacity: 100,
          groupIds: [],
          frameId: null,
          locked: false,
          link: null,
          version: 1,
          versionNonce: 123456,
          isDeleted: false,
          boundElements: null,
        },
      ];

      // Close database to simulate failure
      db.close();

      await expect(
        persistenceService.saveDiagram('test-diagram-6', 'Test Diagram', elements)
      ).rejects.toThrow();

      // Verify file was not left behind
      const filePath = path.join(testDataDir, 'diagrams', 'test-diagram-6.excalidraw');
      expect(fs.existsSync(filePath)).toBe(false);
    });
  });
});
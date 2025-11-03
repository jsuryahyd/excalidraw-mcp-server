import * as fs from 'fs';
import * as path from 'path';
import { DatabaseManager, DiagramMetadata } from '../database/Database.js';
import { AnyExcalidrawElement } from '../types/excalidraw.js';

/**
 * Interface for a complete diagram with elements and metadata
 */
export interface DiagramData {
  type: 'excalidraw';
  version: number;
  source: string;
  elements: AnyExcalidrawElement[];
  appState?: {
    viewBackgroundColor?: string;
    currentItemStrokeColor?: string;
    currentItemBackgroundColor?: string;
    currentItemFillStyle?: string;
    currentItemStrokeWidth?: number;
    currentItemStrokeStyle?: string;
    currentItemRoughness?: number;
    currentItemOpacity?: number;
    currentItemFontFamily?: number;
    currentItemFontSize?: number;
    [key: string]: unknown;
  };
  files?: Record<string, unknown>;
}

/**
 * Service for persisting diagrams to disk and database
 * Implements FR-027 through FR-033
 */
export class PersistenceService {
  private db: DatabaseManager;

  constructor(db: DatabaseManager) {
    this.db = db;
  }

  /**
   * Save a diagram to disk and database (FR-027, FR-028)
   * @param id - Diagram ID
   * @param name - Diagram name
   * @param elements - Excalidraw elements
   * @param appState - Optional app state
   * @returns Saved diagram metadata
   */
  async saveDiagram(
    id: string,
    name: string,
    elements: AnyExcalidrawElement[],
    appState?: DiagramData['appState']
  ): Promise<DiagramMetadata> {
    const timestamp = new Date().toISOString();
    const fileName = `${id}.excalidraw`;
    const filePath = path.join(this.db.getDiagramsDirectory(), fileName);

    // Prepare diagram data in Excalidraw format
    const diagramData: DiagramData = {
      type: 'excalidraw',
      version: 2,
      source: 'excalidraw-mcp-server',
      elements,
      appState,
    };

    // Use transaction to ensure atomicity
    return this.db.transaction(() => {
      try {
        // Write diagram to file
        fs.writeFileSync(filePath, JSON.stringify(diagramData, null, 2), 'utf-8');

        // Check if diagram already exists to preserve createdAt
        const existing = this.db.getDiagramMetadata(id);
        const createdAt = existing?.createdAt || timestamp;

        // Save metadata to database
        const metadata: DiagramMetadata = {
          id,
          name,
          createdAt,
          updatedAt: timestamp,
          elementCount: elements.length,
          filePath: fileName,
        };

        this.db.saveDiagramMetadata(metadata);

        return metadata;
      } catch (error) {
        // Clean up file if database operation fails
        if (fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }
        throw new Error(`Failed to save diagram: ${error}`);
      }
    });
  }

  /**
   * Load a diagram from disk (FR-029)
   * @param id - Diagram ID
   * @returns Diagram data with elements
   */
  async loadDiagram(id: string): Promise<DiagramData> {
    const metadata = this.db.getDiagramMetadata(id);
    if (!metadata) {
      throw new Error(`Diagram not found: ${id}`);
    }

    const filePath = path.join(this.db.getDiagramsDirectory(), metadata.filePath);

    try {
      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const diagramData = JSON.parse(fileContent) as DiagramData;

      // Validate diagram data
      if (!diagramData.elements || !Array.isArray(diagramData.elements)) {
        throw new Error('Invalid diagram format: missing or invalid elements array');
      }

      return diagramData;
    } catch (error) {
      throw new Error(`Failed to load diagram: ${error}`);
    }
  }

  /**
   * List all saved diagrams (FR-032)
   * @returns Array of diagram metadata
   */
  async listDiagrams(): Promise<DiagramMetadata[]> {
    return this.db.listDiagrams();
  }

  /**
   * Delete a diagram from disk and database
   * @param id - Diagram ID
   * @returns True if deleted successfully
   */
  async deleteDiagram(id: string): Promise<boolean> {
    const metadata = this.db.getDiagramMetadata(id);
    if (!metadata) {
      return false;
    }

    const filePath = path.join(this.db.getDiagramsDirectory(), metadata.filePath);

    // Use transaction to ensure atomicity
    return this.db.transaction(() => {
      try {
        // Delete from database first
        const deleted = this.db.deleteDiagramMetadata(id);

        // Then delete file if database deletion succeeded
        if (deleted && fs.existsSync(filePath)) {
          fs.unlinkSync(filePath);
        }

        return deleted;
      } catch (error) {
        throw new Error(`Failed to delete diagram: ${error}`);
      }
    });
  }

  /**
   * Export a diagram in standard Excalidraw format (FR-030)
   * @param id - Diagram ID
   * @returns Diagram data as JSON string
   */
  async exportDiagram(id: string): Promise<string> {
    const diagramData = await this.loadDiagram(id);

    // Ensure compatibility with official Excalidraw app
    const exportData: DiagramData = {
      type: 'excalidraw',
      version: 2,
      source: diagramData.source || 'excalidraw-mcp-server',
      elements: diagramData.elements,
      appState: diagramData.appState,
      files: diagramData.files,
    };

    return JSON.stringify(exportData, null, 2);
  }

  /**
   * Import a diagram from standard Excalidraw format (FR-031)
   * @param name - Name for the imported diagram
   * @param jsonData - Excalidraw JSON data
   * @returns Imported diagram metadata
   */
  async importDiagram(name: string, jsonData: string): Promise<DiagramMetadata> {
    try {
      const diagramData = JSON.parse(jsonData) as DiagramData;

      // Validate imported data
      if (!diagramData.elements || !Array.isArray(diagramData.elements)) {
        throw new Error('Invalid Excalidraw format: missing or invalid elements array');
      }

      if (diagramData.type !== 'excalidraw') {
        throw new Error('Invalid Excalidraw format: incorrect type field');
      }

      // Generate new ID for imported diagram
      const id = this.generateId();

      // Save the imported diagram
      return await this.saveDiagram(id, name, diagramData.elements, diagramData.appState);
    } catch (error) {
      throw new Error(`Failed to import diagram: ${error}`);
    }
  }

  /**
   * Check if a diagram exists
   * @param id - Diagram ID
   * @returns True if diagram exists
   */
  async diagramExists(id: string): Promise<boolean> {
    const metadata = this.db.getDiagramMetadata(id);
    if (!metadata) {
      return false;
    }

    const filePath = path.join(this.db.getDiagramsDirectory(), metadata.filePath);
    return fs.existsSync(filePath);
  }

  /**
   * Get diagram metadata
   * @param id - Diagram ID
   * @returns Diagram metadata or undefined
   */
  async getDiagramMetadata(id: string): Promise<DiagramMetadata | undefined> {
    return this.db.getDiagramMetadata(id);
  }

  /**
   * Generate a unique diagram ID
   * @returns Unique ID string
   */
  private generateId(): string {
    return `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Validate diagram data structure
   * @param data - Data to validate
   * @returns True if valid
   */
  private validateDiagramData(data: unknown): data is DiagramData {
    if (typeof data !== 'object' || data === null) {
      return false;
    }

    const diagram = data as Partial<DiagramData>;

    return (
      diagram.type === 'excalidraw' &&
      Array.isArray(diagram.elements) &&
      typeof diagram.version === 'number'
    );
  }
}
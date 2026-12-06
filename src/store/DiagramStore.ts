/**
 * In-memory store for diagram elements with versioning support
 * Now supports session-based element isolation
 */

import { AnyExcalidrawElement, BoundingBox } from '../types/excalidraw';
import { BroadcastManager } from '../broadcast/BroadcastManager';
import { PersistenceService } from '../persistence/PersistenceService';

/**
 * Store for managing diagram elements in memory
 * Implements versioning for optimistic locking (FR-006, FR-007)
 * Supports session-based element isolation for concurrent work
 */
export class DiagramStore {
  // Session-based storage: sessionId -> elements map
  private sessionElements: Map<string, Map<string, AnyExcalidrawElement>>;
  private sessionBoundingBoxes: Map<string, Map<string, BoundingBox>>;
  private broadcastManager?: BroadcastManager;
  private persistenceService?: PersistenceService;
  private autoSaveEnabled: boolean = false;
  private autoSaveInterval?: NodeJS.Timeout;
  private autoSaveIntervalMs: number = 30000; // 30 seconds default
  private currentDiagramId?: string;
  private currentDiagramName?: string;
  private isDirty: boolean = false;
  private currentSessionId: string = 'default';

  constructor() {
    this.sessionElements = new Map();
    this.sessionBoundingBoxes = new Map();
    // Initialize default session
    this.sessionElements.set('default', new Map());
    this.sessionBoundingBoxes.set('default', new Map());
  }

  /**
   * Set the current session ID
   * @param sessionId - The session ID to use
   */
  setCurrentSession(sessionId: string): void {
    this.currentSessionId = sessionId;
    // Ensure session exists
    if (!this.sessionElements.has(sessionId)) {
      this.sessionElements.set(sessionId, new Map());
      this.sessionBoundingBoxes.set(sessionId, new Map());
    }
  }

  /**
   * Get the current session ID
   * @returns Current session ID
   */
  getCurrentSession(): string {
    return this.currentSessionId;
  }

  /**
   * Get elements map for current session
   */
  private getSessionElements(): Map<string, AnyExcalidrawElement> {
    let elements = this.sessionElements.get(this.currentSessionId);
    if (!elements) {
      elements = new Map();
      this.sessionElements.set(this.currentSessionId, elements);
    }
    return elements;
  }

  /**
   * Get bounding boxes map for current session
   */
  private getSessionBoundingBoxes(): Map<string, BoundingBox> {
    let boxes = this.sessionBoundingBoxes.get(this.currentSessionId);
    if (!boxes) {
      boxes = new Map();
      this.sessionBoundingBoxes.set(this.currentSessionId, boxes);
    }
    return boxes;
  }

  /**
   * Set the broadcast manager for real-time updates
   * @param manager - The broadcast manager instance
   */
  setBroadcastManager(manager: BroadcastManager): void {
    this.broadcastManager = manager;
  }

  /**
   * Set the persistence service for auto-save functionality
   * @param service - The persistence service instance
   */
  setPersistenceService(service: PersistenceService): void {
    this.persistenceService = service;
  }

  /**
   * Enable or disable auto-save functionality
   * @param enabled - Whether to enable auto-save
   * @param intervalMs - Auto-save interval in milliseconds (default: 30000)
   */
  setAutoSave(enabled: boolean, intervalMs: number = 30000): void {
    this.autoSaveEnabled = enabled;
    this.autoSaveIntervalMs = intervalMs;

    // Clear existing interval if any
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }

    // Start new interval if enabled
    if (enabled && this.persistenceService) {
      this.autoSaveInterval = setInterval(() => {
        this.performAutoSave();
      }, intervalMs);
    }
  }

  /**
   * Set the current diagram ID and name for auto-save
   * @param id - Diagram ID
   * @param name - Diagram name
   */
  setCurrentDiagram(id: string, name: string): void {
    this.currentDiagramId = id;
    this.currentDiagramName = name;
  }

  /**
   * Perform auto-save if enabled and diagram is dirty
   */
  private async performAutoSave(): Promise<void> {
    if (!this.autoSaveEnabled || !this.isDirty || !this.persistenceService) {
      return;
    }

    if (!this.currentDiagramId || !this.currentDiagramName) {
      console.warn('Auto-save skipped: No current diagram set');
      return;
    }

    try {
      const elements = this.getAllElements();
      await this.persistenceService.saveDiagram(
        this.currentDiagramId,
        this.currentDiagramName,
        elements
      );
      this.isDirty = false;
      console.log(`Auto-saved diagram: ${this.currentDiagramName}`);
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }

  /**
   * Mark the diagram as dirty (needs saving)
   */
  private markDirty(): void {
    this.isDirty = true;
  }

  /**
   * Add a new element to the store (in current session)
   * @param element - The element to add
   * @throws Error if element with same ID already exists
   */
  async addElement(element: AnyExcalidrawElement): Promise<void> {
    const elements = this.getSessionElements();
    if (elements.has(element.id)) {
      throw new Error(`Element with id ${element.id} already exists`);
    }

    elements.set(element.id, element);
    this.updateBoundingBox(element);
    this.markDirty();

    // Broadcast element creation (FR-020)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementCreated(element);
    }
  }

  /**
   * Add multiple elements in a batch operation (in current session)
   * @param elements - Array of elements to add
   * @throws Error if any element ID already exists
   */
  addElements(elements: AnyExcalidrawElement[]): void {
    const sessionElements = this.getSessionElements();
    // Validate all elements first (FR-005a: reject entire batch on failure)
    for (const element of elements) {
      if (sessionElements.has(element.id)) {
        throw new Error(`Element with id ${element.id} already exists`);
      }
    }

    // If validation passes, add all elements
    for (const element of elements) {
      sessionElements.set(element.id, element);
      this.updateBoundingBox(element);
    }
    this.markDirty();
  }

  /**
   * Get an element by ID (from current session)
   * @param id - Element ID
   * @returns The element or undefined if not found
   */
  getElement(id: string): AnyExcalidrawElement | undefined {
    return this.getSessionElements().get(id);
  }

  /**
   * Get all elements (from current session)
   * @returns Array of all elements
   */
  getAllElements(): AnyExcalidrawElement[] {
    return Array.from(this.getSessionElements().values());
  }

  /**
   * Update an existing element with optimistic locking (in current session)
   * @param id - Element ID
   * @param updates - Partial element updates
   * @param expectedVersion - Expected version for optimistic locking
   * @throws Error if element not found or version mismatch (FR-007, FR-008)
   */
  async updateElement(
    id: string,
    updates: Partial<AnyExcalidrawElement>,
    expectedVersion: number
  ): Promise<AnyExcalidrawElement> {
    const elements = this.getSessionElements();
    const element = elements.get(id);

    if (!element) {
      throw new Error(`Element with id ${id} not found`);
    }

    // Optimistic locking: check version (FR-007)
    if (element.version !== expectedVersion) {
      throw new Error(
        `Version mismatch for element ${id}. Expected ${expectedVersion}, got ${element.version}. Current state: ${JSON.stringify(element)}`
      );
    }

    // Increment version and apply updates
    const updatedElement = {
      ...element,
      ...updates,
      version: element.version + 1,
      versionNonce: Math.floor(Math.random() * 1000000),
    } as AnyExcalidrawElement;

    elements.set(id, updatedElement);
    this.updateBoundingBox(updatedElement);
    this.markDirty();

    // Broadcast element update (FR-021)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementUpdated(updatedElement);
    }

    return updatedElement;
  }

  /**
   * Delete an element with optimistic locking (from current session)
   * @param id - Element ID
   * @param expectedVersion - Expected version for optimistic locking
   * @throws Error if element not found or version mismatch
   */
  async deleteElement(id: string, expectedVersion: number): Promise<void> {
    const elements = this.getSessionElements();
    const boundingBoxes = this.getSessionBoundingBoxes();
    const element = elements.get(id);

    if (!element) {
      throw new Error(`Element with id ${id} not found`);
    }

    // Optimistic locking: check version
    if (element.version !== expectedVersion) {
      throw new Error(
        `Version mismatch for element ${id}. Expected ${expectedVersion}, got ${element.version}`
      );
    }

    elements.delete(id);
    boundingBoxes.delete(id);
    this.markDirty();

    // Broadcast element deletion (FR-022)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementDeleted(id);
    }
  }

  /**
   * Get bounding box for an element (from current session)
   * @param id - Element ID
   * @returns Bounding box or undefined if not found
   */
  getBoundingBox(id: string): BoundingBox | undefined {
    return this.getSessionBoundingBoxes().get(id);
  }

  /**
   * Get all bounding boxes (from current session)
   * @returns Map of element IDs to bounding boxes
   */
  getAllBoundingBoxes(): Map<string, BoundingBox> {
    return new Map(this.getSessionBoundingBoxes());
  }

  /**
   * Clear all elements from the current session
   */
  clear(): void {
    this.getSessionElements().clear();
    this.getSessionBoundingBoxes().clear();
    this.isDirty = false;
  }

  /**
   * Clean up resources (stop auto-save timer)
   */
  destroy(): void {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = undefined;
    }
  }

  /**
   * Get the count of elements in the current session
   * @returns Number of elements
   */
  getElementCount(): number {
    return this.getSessionElements().size;
  }

  /**
   * Update the bounding box for an element (in current session)
   * @param element - The element to calculate bounding box for
   */
  private updateBoundingBox(element: AnyExcalidrawElement): void {
    // For now, use simple bounding box based on x, y, width, height
    // In the future, this could be enhanced to handle rotation and complex shapes
    const boundingBox: BoundingBox = {
      x: element.x,
      y: element.y,
      width: element.width,
      height: element.height,
    };

    this.getSessionBoundingBoxes().set(element.id, boundingBox);
  }
}
/**
 * In-memory store for diagram elements with versioning support
 */

import { AnyExcalidrawElement, BoundingBox } from '../types/excalidraw';
import { BroadcastManager } from '../broadcast/BroadcastManager';

/**
 * Store for managing diagram elements in memory
 * Implements versioning for optimistic locking (FR-006, FR-007)
 */
export class DiagramStore {
  private elements: Map<string, AnyExcalidrawElement>;
  private boundingBoxes: Map<string, BoundingBox>;
  private broadcastManager?: BroadcastManager;

  constructor() {
    this.elements = new Map();
    this.boundingBoxes = new Map();
  }

  /**
   * Set the broadcast manager for real-time updates
   * @param manager - The broadcast manager instance
   */
  setBroadcastManager(manager: BroadcastManager): void {
    this.broadcastManager = manager;
  }

  /**
   * Add a new element to the store
   * @param element - The element to add
   * @throws Error if element with same ID already exists
   */
  async addElement(element: AnyExcalidrawElement): Promise<void> {
    if (this.elements.has(element.id)) {
      throw new Error(`Element with id ${element.id} already exists`);
    }

    this.elements.set(element.id, element);
    this.updateBoundingBox(element);

    // Broadcast element creation (FR-020)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementCreated(element);
    }
  }

  /**
   * Add multiple elements in a batch operation
   * @param elements - Array of elements to add
   * @throws Error if any element ID already exists
   */
  addElements(elements: AnyExcalidrawElement[]): void {
    // Validate all elements first (FR-005a: reject entire batch on failure)
    for (const element of elements) {
      if (this.elements.has(element.id)) {
        throw new Error(`Element with id ${element.id} already exists`);
      }
    }

    // If validation passes, add all elements
    for (const element of elements) {
      this.elements.set(element.id, element);
      this.updateBoundingBox(element);
    }
  }

  /**
   * Get an element by ID
   * @param id - Element ID
   * @returns The element or undefined if not found
   */
  getElement(id: string): AnyExcalidrawElement | undefined {
    return this.elements.get(id);
  }

  /**
   * Get all elements
   * @returns Array of all elements
   */
  getAllElements(): AnyExcalidrawElement[] {
    return Array.from(this.elements.values());
  }

  /**
   * Update an existing element with optimistic locking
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
    const element = this.elements.get(id);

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

    this.elements.set(id, updatedElement);
    this.updateBoundingBox(updatedElement);

    // Broadcast element update (FR-021)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementUpdated(updatedElement);
    }

    return updatedElement;
  }

  /**
   * Delete an element with optimistic locking
   * @param id - Element ID
   * @param expectedVersion - Expected version for optimistic locking
   * @throws Error if element not found or version mismatch
   */
  async deleteElement(id: string, expectedVersion: number): Promise<void> {
    const element = this.elements.get(id);

    if (!element) {
      throw new Error(`Element with id ${id} not found`);
    }

    // Optimistic locking: check version
    if (element.version !== expectedVersion) {
      throw new Error(
        `Version mismatch for element ${id}. Expected ${expectedVersion}, got ${element.version}`
      );
    }

    this.elements.delete(id);
    this.boundingBoxes.delete(id);

    // Broadcast element deletion (FR-022)
    if (this.broadcastManager) {
      await this.broadcastManager.broadcastElementDeleted(id);
    }
  }

  /**
   * Get bounding box for an element
   * @param id - Element ID
   * @returns Bounding box or undefined if not found
   */
  getBoundingBox(id: string): BoundingBox | undefined {
    return this.boundingBoxes.get(id);
  }

  /**
   * Get all bounding boxes
   * @returns Map of element IDs to bounding boxes
   */
  getAllBoundingBoxes(): Map<string, BoundingBox> {
    return new Map(this.boundingBoxes);
  }

  /**
   * Clear all elements from the store
   */
  clear(): void {
    this.elements.clear();
    this.boundingBoxes.clear();
  }

  /**
   * Get the count of elements in the store
   * @returns Number of elements
   */
  getElementCount(): number {
    return this.elements.size;
  }

  /**
   * Update the bounding box for an element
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

    this.boundingBoxes.set(element.id, boundingBox);
  }
}
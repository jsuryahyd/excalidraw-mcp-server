/**
 * Basic integration tests for DiagramStore
 * Tests FR-006, FR-007, FR-008: Element versioning and optimistic locking
 */

import { DiagramStore } from '../src/store/DiagramStore';
import { RectangleElement, TextElement } from '../src/types/excalidraw';

describe('DiagramStore', () => {
  let store: DiagramStore;

  beforeEach(() => {
    store = new DiagramStore();
  });

  test('should add a new element', async () => {
    const element: RectangleElement = {
      id: 'rect-1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      angle: 0,
      strokeColor: '#000000',
      backgroundColor: 'transparent',
      fillStyle: 'hachure',
      strokeWidth: 1,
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
    };

    await store.addElement(element);
    const retrieved = store.getElement('rect-1');

    expect(retrieved).toBeDefined();
    expect(retrieved?.id).toBe('rect-1');
    expect(retrieved?.type).toBe('rectangle');
  });

  test('should throw error when adding duplicate element', async () => {
    const element: RectangleElement = {
      id: 'rect-1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      angle: 0,
      strokeColor: '#000000',
      backgroundColor: 'transparent',
      fillStyle: 'hachure',
      strokeWidth: 1,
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
    };

    await store.addElement(element);

    await expect(store.addElement(element)).rejects.toThrow('Element with id rect-1 already exists');
  });

  test('should update element with correct version', async () => {
    const element: TextElement = {
      id: 'text-1',
      type: 'text',
      x: 50,
      y: 50,
      width: 100,
      height: 30,
      angle: 0,
      strokeColor: '#000000',
      backgroundColor: 'transparent',
      fillStyle: 'hachure',
      strokeWidth: 1,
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
      text: 'Hello',
      fontSize: 20,
      fontFamily: 1,
      textAlign: 'left',
      verticalAlign: 'top',
      lineHeight: 1.25,
      containerId: null,
      originalText: 'Hello',
    };

    await store.addElement(element);

    const updated = await store.updateElement('text-1', { text: 'Hello World' }, 1) as TextElement;

    expect(updated.text).toBe('Hello World');
    expect(updated.version).toBe(2);
  });

  test('should throw error on version mismatch (optimistic locking)', async () => {
    const element: TextElement = {
      id: 'text-1',
      type: 'text',
      x: 50,
      y: 50,
      width: 100,
      height: 30,
      angle: 0,
      strokeColor: '#000000',
      backgroundColor: 'transparent',
      fillStyle: 'hachure',
      strokeWidth: 1,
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
      text: 'Hello',
      fontSize: 20,
      fontFamily: 1,
      textAlign: 'left',
      verticalAlign: 'top',
      lineHeight: 1.25,
      containerId: null,
      originalText: 'Hello',
    };

    await store.addElement(element);

    // Try to update with wrong version
    await expect(store.updateElement('text-1', { text: 'Hello World' }, 999)).rejects.toThrow('Version mismatch');
  });

  test('should add multiple elements in batch', () => {
    const elements: RectangleElement[] = [
      {
        id: 'rect-1',
        type: 'rectangle',
        x: 100,
        y: 100,
        width: 200,
        height: 150,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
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
      {
        id: 'rect-2',
        type: 'rectangle',
        x: 300,
        y: 300,
        width: 200,
        height: 150,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        locked: false,
        link: null,
        version: 1,
        versionNonce: 123457,
        isDeleted: false,
        boundElements: null,
      },
    ];

    store.addElements(elements);

    expect(store.getElementCount()).toBe(2);
    expect(store.getElement('rect-1')).toBeDefined();
    expect(store.getElement('rect-2')).toBeDefined();
  });

  test('should reject entire batch if any element is invalid (FR-005a)', async () => {
    const element1: RectangleElement = {
      id: 'rect-1',
      type: 'rectangle',
      x: 100,
      y: 100,
      width: 200,
      height: 150,
      angle: 0,
      strokeColor: '#000000',
      backgroundColor: 'transparent',
      fillStyle: 'hachure',
      strokeWidth: 1,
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
    };

    // Add first element
    await store.addElement(element1);

    // Try to add batch with duplicate ID
    const elements: RectangleElement[] = [
      {
        id: 'rect-2',
        type: 'rectangle',
        x: 300,
        y: 300,
        width: 200,
        height: 150,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        locked: false,
        link: null,
        version: 1,
        versionNonce: 123457,
        isDeleted: false,
        boundElements: null,
      },
      element1, // Duplicate ID
    ];

    expect(() => {
      store.addElements(elements);
    }).toThrow('Element with id rect-1 already exists');

    // Verify that rect-2 was NOT added (entire batch rejected)
    expect(store.getElement('rect-2')).toBeUndefined();
    expect(store.getElementCount()).toBe(1); // Only the original element
  });
});
/**
 * MCP tool definitions for Excalidraw element creation
 * Implements FR-002, FR-003: MCP tools for creating elements
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { DiagramStore } from '../store/DiagramStore.js';
import { PersistenceService } from '../persistence/PersistenceService.js';
import {
  rectangleElementSchema,
  textElementSchema,
  ellipseElementSchema,
  diamondElementSchema,
  arrowElementSchema,
  lineElementSchema,
  batchCreateElementsSchema,
  type RectangleElementInput,
  type TextElementInput,
  type EllipseElementInput,
  type DiamondElementInput,
  type ArrowElementInput,
  type LineElementInput,
} from '../schemas/element.schemas';
import {
  RectangleElement,
  TextElement,
  EllipseElement,
  DiamondElement,
  ArrowElement,
  LineElement,
  AnyExcalidrawElement,
} from '../types/excalidraw';

/**
 * Convert input to full element with required fields
 */
function createElementFromInput<T extends AnyExcalidrawElement>(
  input: Partial<T>,
  type: T['type']
): T {
  return {
    ...input,
    type,
    version: 1,
    versionNonce: Math.floor(Math.random() * 1000000),
    isDeleted: false,
    boundElements: null,
  } as T;
}

/**
 * Register all MCP tools with the server
 * @param server - MCP server instance
 * @param store - Diagram store instance
 * @param persistenceService - Optional persistence service for save/load operations
 */
export function registerMCPTools(
  server: Server,
  store: DiagramStore,
  persistenceService?: PersistenceService
): void {
  /**
   * Tool: createRectangle
   * Creates a rectangle element on the canvas
   */
  // @ts-ignore - MCP SDK type issue
  server.setRequestHandler('tools/call', async (request) => {
    // @ts-ignore - MCP SDK type issue
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'createRectangle': {
          // Validate input (FR-004, FR-054)
          const validatedInput = rectangleElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<RectangleElement>(
            validatedInput,
            'rectangle'
          );

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Rectangle element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'createText': {
          // Validate input
          const validatedInput = textElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<TextElement>(validatedInput, 'text');

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Text element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'createEllipse': {
          // Validate input
          const validatedInput = ellipseElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<EllipseElement>(validatedInput, 'ellipse');

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Ellipse element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'createDiamond': {
          // Validate input
          const validatedInput = diamondElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<DiamondElement>(validatedInput, 'diamond');

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Diamond element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'createArrow': {
          // Validate input
          const validatedInput = arrowElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<ArrowElement>(validatedInput, 'arrow');

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Arrow element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'createLine': {
          // Validate input
          const validatedInput = lineElementSchema.parse(args);

          // Create element
          const element = createElementFromInput<LineElement>(validatedInput, 'line');

          // Add to store
          store.addElement(element);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                  message: `Line element created with id: ${element.id}`,
                }),
              },
            ],
          };
        }

        case 'batchCreateElements': {
          // Validate input (FR-003: batch creation)
          const validatedInput = batchCreateElementsSchema.parse(args);

          // Convert all inputs to full elements
          const elements = validatedInput.elements.map((input) =>
            createElementFromInput(input, input.type)
          );

          // Add all elements (FR-005a: reject entire batch on failure)
          store.addElements(elements);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  elements,
                  message: `Successfully created ${elements.length} elements`,
                }),
              },
            ],
          };
        }

        case 'getAllElements': {
          const elements = store.getAllElements();

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  elements,
                  count: elements.length,
                }),
              },
            ],
          };
        }

        case 'getElement': {
          const { id } = args as { id: string };
          const element = store.getElement(id);

          if (!element) {
            throw new Error(`Element with id ${id} not found`);
          }

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element,
                }),
              },
            ],
          };
        }

        case 'clearCanvas': {
          store.clear();

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: 'Canvas cleared successfully',
                }),
              },
            ],
          };
        }

        case 'saveDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { id, name: diagramName } = args as { id?: string; name: string };
          const elements = store.getAllElements();

          // Generate ID if not provided
          const diagramId = id || `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

          const metadata = await persistenceService.saveDiagram(
            diagramId,
            diagramName,
            elements
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  metadata,
                  message: `Diagram saved successfully: ${diagramName}`,
                }),
              },
            ],
          };
        }

        case 'loadDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { id } = args as { id: string };
          const diagramData = await persistenceService.loadDiagram(id);

          // Clear current canvas and load new elements
          store.clear();
          store.addElements(diagramData.elements);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  diagram: diagramData,
                  message: `Diagram loaded successfully: ${id}`,
                }),
              },
            ],
          };
        }

        case 'listDiagrams': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const diagrams = await persistenceService.listDiagrams();

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  diagrams,
                  count: diagrams.length,
                }),
              },
            ],
          };
        }

        case 'deleteDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { id } = args as { id: string };
          const deleted = await persistenceService.deleteDiagram(id);

          if (!deleted) {
            throw new Error(`Diagram not found: ${id}`);
          }

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Diagram deleted successfully: ${id}`,
                }),
              },
            ],
          };
        }

        case 'exportDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { id } = args as { id: string };
          const exportData = await persistenceService.exportDiagram(id);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  data: exportData,
                  message: `Diagram exported successfully: ${id}`,
                }),
              },
            ],
          };
        }

        case 'importDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { name: diagramName, data } = args as { name: string; data: string };
          const metadata = await persistenceService.importDiagram(diagramName, data);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  metadata,
                  message: `Diagram imported successfully: ${diagramName}`,
                }),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
      // FR-005: Return detailed error messages
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error occurred';

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: false,
              error: errorMessage,
            }),
          },
        ],
        isError: true,
      };
    }
  });

  /**
   * Register tool list handler
   */
  // @ts-ignore - MCP SDK type issue
  server.setRequestHandler('tools/list', async () => {
    return {
      tools: [
        {
          name: 'createRectangle',
          description: 'Create a rectangle element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              width: { type: 'number', description: 'Width of the rectangle' },
              height: { type: 'number', description: 'Height of the rectangle' },
              strokeColor: { type: 'string', description: 'Stroke color (hex)' },
              backgroundColor: { type: 'string', description: 'Background color (hex)' },
              fillStyle: {
                type: 'string',
                enum: ['hachure', 'cross-hatch', 'solid'],
                description: 'Fill style',
              },
              strokeWidth: { type: 'number', description: 'Stroke width' },
              strokeStyle: {
                type: 'string',
                enum: ['solid', 'dashed', 'dotted'],
                description: 'Stroke style',
              },
            },
            required: ['id', 'x', 'y', 'width', 'height'],
          },
        },
        {
          name: 'createText',
          description: 'Create a text element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              text: { type: 'string', description: 'Text content' },
              fontSize: { type: 'number', description: 'Font size' },
              fontFamily: {
                type: 'number',
                enum: [1, 2, 3, 4],
                description: 'Font family (1: Virgil, 2: Helvetica, 3: Cascadia, 4: Assistant)',
              },
              textAlign: {
                type: 'string',
                enum: ['left', 'center', 'right'],
                description: 'Text alignment',
              },
            },
            required: ['id', 'x', 'y', 'text'],
          },
        },
        {
          name: 'createEllipse',
          description: 'Create an ellipse element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              width: { type: 'number', description: 'Width of the ellipse' },
              height: { type: 'number', description: 'Height of the ellipse' },
            },
            required: ['id', 'x', 'y', 'width', 'height'],
          },
        },
        {
          name: 'createDiamond',
          description: 'Create a diamond element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              width: { type: 'number', description: 'Width of the diamond' },
              height: { type: 'number', description: 'Height of the diamond' },
            },
            required: ['id', 'x', 'y', 'width', 'height'],
          },
        },
        {
          name: 'createArrow',
          description: 'Create an arrow element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              points: {
                type: 'array',
                items: {
                  type: 'array',
                  items: { type: 'number' },
                  minItems: 2,
                  maxItems: 2,
                },
                description: 'Array of [x, y] points defining the arrow path',
              },
            },
            required: ['id', 'x', 'y', 'points'],
          },
        },
        {
          name: 'createLine',
          description: 'Create a line element on the Excalidraw canvas',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Unique identifier for the element' },
              x: { type: 'number', description: 'X coordinate' },
              y: { type: 'number', description: 'Y coordinate' },
              points: {
                type: 'array',
                items: {
                  type: 'array',
                  items: { type: 'number' },
                  minItems: 2,
                  maxItems: 2,
                },
                description: 'Array of [x, y] points defining the line path',
              },
            },
            required: ['id', 'x', 'y', 'points'],
          },
        },
        {
          name: 'batchCreateElements',
          description: 'Create multiple elements in a single operation',
          inputSchema: {
            type: 'object',
            properties: {
              elements: {
                type: 'array',
                items: { type: 'object' },
                description: 'Array of element definitions',
              },
            },
            required: ['elements'],
          },
        },
        {
          name: 'getAllElements',
          description: 'Get all elements from the canvas',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'getElement',
          description: 'Get a specific element by ID',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Element ID' },
            },
            required: ['id'],
          },
        },
        {
          name: 'clearCanvas',
          description: 'Clear all elements from the canvas',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'saveDiagram',
          description: 'Save the current diagram to persistent storage',
          inputSchema: {
            type: 'object',
            properties: {
              id: {
                type: 'string',
                description: 'Optional diagram ID (generated if not provided)',
              },
              name: { type: 'string', description: 'Name for the diagram' },
            },
            required: ['name'],
          },
        },
        {
          name: 'loadDiagram',
          description: 'Load a saved diagram from persistent storage',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Diagram ID to load' },
            },
            required: ['id'],
          },
        },
        {
          name: 'listDiagrams',
          description: 'List all saved diagrams with metadata',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'deleteDiagram',
          description: 'Delete a saved diagram from persistent storage',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Diagram ID to delete' },
            },
            required: ['id'],
          },
        },
        {
          name: 'exportDiagram',
          description: 'Export a diagram in standard Excalidraw JSON format',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Diagram ID to export' },
            },
            required: ['id'],
          },
        },
        {
          name: 'importDiagram',
          description: 'Import a diagram from standard Excalidraw JSON format',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Name for the imported diagram' },
              data: { type: 'string', description: 'Excalidraw JSON data' },
            },
            required: ['name', 'data'],
          },
        },
      ],
    };
  });
}
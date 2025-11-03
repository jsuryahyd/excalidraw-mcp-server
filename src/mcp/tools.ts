/**
 * MCP tool definitions for Excalidraw element creation
 * Implements FR-002, FR-003: MCP tools for creating elements
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { DiagramStore } from '../store/DiagramStore.js';
import { PersistenceService } from '../persistence/PersistenceService.js';
import { DatabaseManager } from '../database/Database.js';
import {
  rectangleElementSchema,
  textElementSchema,
  ellipseElementSchema,
  diamondElementSchema,
  arrowElementSchema,
  lineElementSchema,
  batchCreateElementsSchema,
  updateElementSchema,
  deleteElementSchema,
  type RectangleElementInput,
  type TextElementInput,
  type EllipseElementInput,
  type DiamondElementInput,
  type ArrowElementInput,
  type LineElementInput,
} from '../schemas/element.schemas.js';
import {
  RectangleElement,
  TextElement,
  EllipseElement,
  DiamondElement,
  ArrowElement,
  LineElement,
  AnyExcalidrawElement,
} from '../types/excalidraw.js';
import {
  suggestPosition,
  type PositionDirection,
  type PositioningConfig,
} from '../utils/positioning.js';
import { z } from 'zod';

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
 * @param databaseManager - Optional database manager for user preferences
 */
export function registerMCPTools(
  server: Server,
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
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

        case 'updateElement': {
          const validatedInput = updateElementSchema.parse(args);
          const updatedElement = await store.updateElement(
            validatedInput.id,
            validatedInput.updates,
            validatedInput.expectedVersion
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  element: updatedElement,
                  message: `Element updated successfully: ${updatedElement.id}`,
                }),
              },
            ],
          };
        }

        case 'deleteElement': {
          const validatedInput = deleteElementSchema.parse(args);
          await store.deleteElement(validatedInput.id, validatedInput.expectedVersion);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Element deleted successfully: ${validatedInput.id}`,
                }),
              },
            ],
          };
        }

        case 'getBoundingBoxes': {
          const boundingBoxes = store.getAllBoundingBoxes();
          const boxesArray = Array.from(boundingBoxes.entries()).map(([id, box]) => ({
            id,
            ...box,
          }));

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  boundingBoxes: boxesArray,
                  count: boxesArray.length,
                }),
              },
            ],
          };
        }

        case 'suggestPosition': {
          const {
            width,
            height,
            minSpacing = 20,
            preferredDirection,
            allowOverlap = false,
          } = args as {
            width: number;
            height: number;
            minSpacing?: number;
            preferredDirection?: PositionDirection;
            allowOverlap?: boolean;
          };

          const config: PositioningConfig = {
            minSpacing,
            preferredDirection,
            allowOverlap,
          };

          const suggestion = suggestPosition(
            width,
            height,
            store.getAllBoundingBoxes(),
            config
          );

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  suggestion,
                  message: suggestion.warning || 'Position suggested successfully',
                }),
              },
            ],
          };
        }

        case 'saveStylePreference': {
          if (!databaseManager) {
            throw new Error('Database manager not available');
          }

          const {
            userId = 'default',
            profileName,
            strokeColor = '#000000',
            backgroundColor = 'transparent',
            fillStyle = 'hachure',
            strokeWidth = 2,
            strokeStyle = 'solid',
            roughness = 1,
            opacity = 100,
            fontFamily = '1',
            fontSize = 20,
          } = args as {
            userId?: string;
            profileName: string;
            strokeColor?: string;
            backgroundColor?: string;
            fillStyle?: string;
            strokeWidth?: number;
            strokeStyle?: string;
            roughness?: number;
            opacity?: number;
            fontFamily?: string;
            fontSize?: number;
          };

          const now = new Date().toISOString();
          databaseManager.saveUserPreference({
            userId,
            profileName,
            strokeColor,
            backgroundColor,
            fillStyle,
            strokeWidth,
            strokeStyle,
            roughness,
            opacity,
            fontFamily,
            fontSize,
            createdAt: now,
            updatedAt: now,
          });

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Style preference saved: ${profileName}`,
                }),
              },
            ],
          };
        }

        case 'getStylePreferences': {
          if (!databaseManager) {
            throw new Error('Database manager not available');
          }

          const { userId = 'default', profileName } = args as {
            userId?: string;
            profileName?: string;
          };

          if (profileName) {
            const preference = databaseManager.getUserPreference(userId, profileName);
            if (!preference) {
              // Return default preferences
              return {
                content: [
                  {
                    type: 'text',
                    text: JSON.stringify({
                      success: true,
                      preference: {
                        strokeColor: '#000000',
                        backgroundColor: 'transparent',
                        fillStyle: 'hachure',
                        strokeWidth: 2,
                        strokeStyle: 'solid',
                        roughness: 1,
                        opacity: 100,
                        fontFamily: '1',
                        fontSize: 20,
                      },
                      message: 'No saved preference found, returning defaults',
                    }),
                  },
                ],
              };
            }

            return {
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    success: true,
                    preference,
                  }),
                },
              ],
            };
          }

          // Get all preferences for user
          const preferences = databaseManager.getUserPreferences(userId);
          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  preferences,
                  count: preferences.length,
                }),
              },
            ],
          };
        }

        case 'applyStylePreference': {
          if (!databaseManager) {
            throw new Error('Database manager not available');
          }

          const { userId = 'default', profileName, elementData } = args as {
            userId?: string;
            profileName: string;
            elementData: Partial<AnyExcalidrawElement>;
          };

          const preference = databaseManager.getUserPreference(userId, profileName);
          if (!preference) {
            throw new Error(`Style preference not found: ${profileName}`);
          }

          // Apply preference to element data
          const styledElement = {
            ...elementData,
            strokeColor: preference.strokeColor,
            backgroundColor: preference.backgroundColor,
            fillStyle: preference.fillStyle,
            strokeWidth: preference.strokeWidth,
            strokeStyle: preference.strokeStyle,
            roughness: preference.roughness,
            opacity: preference.opacity,
          };

          // If it's a text element, apply font preferences
          if (elementData.type === 'text') {
            Object.assign(styledElement, {
              fontFamily: parseInt(preference.fontFamily),
              fontSize: preference.fontSize,
            });
          }

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  styledElement,
                  message: `Style preference applied: ${profileName}`,
                }),
              },
            ],
          };
        }

        case 'deleteStylePreference': {
          if (!databaseManager) {
            throw new Error('Database manager not available');
          }

          const { userId = 'default', profileName } = args as {
            userId?: string;
            profileName: string;
          };

          const deleted = databaseManager.deleteUserPreference(userId, profileName);
          if (!deleted) {
            throw new Error(`Style preference not found: ${profileName}`);
          }

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  message: `Style preference deleted: ${profileName}`,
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
        {
          name: 'updateElement',
          description: 'Update an existing element with optimistic locking',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Element ID to update' },
              expectedVersion: {
                type: 'number',
                description: 'Expected version number for optimistic locking',
              },
              updates: {
                type: 'object',
                description: 'Partial element updates to apply',
              },
            },
            required: ['id', 'expectedVersion', 'updates'],
          },
        },
        {
          name: 'deleteElement',
          description: 'Delete an element with optimistic locking',
          inputSchema: {
            type: 'object',
            properties: {
              id: { type: 'string', description: 'Element ID to delete' },
              expectedVersion: {
                type: 'number',
                description: 'Expected version number for optimistic locking',
              },
            },
            required: ['id', 'expectedVersion'],
          },
        },
        {
          name: 'getBoundingBoxes',
          description: 'Get bounding boxes for all elements on the canvas',
          inputSchema: {
            type: 'object',
            properties: {},
          },
        },
        {
          name: 'suggestPosition',
          description:
            'Suggest optimal position for a new element that avoids overlaps with existing elements',
          inputSchema: {
            type: 'object',
            properties: {
              width: { type: 'number', description: 'Width of the new element' },
              height: { type: 'number', description: 'Height of the new element' },
              minSpacing: {
                type: 'number',
                description: 'Minimum spacing between elements (default: 20px)',
              },
              preferredDirection: {
                type: 'string',
                enum: ['right', 'below', 'left', 'above'],
                description: 'Preferred direction for positioning',
              },
              allowOverlap: {
                type: 'boolean',
                description: 'Allow overlaps if no ideal space is found (default: false)',
              },
            },
            required: ['width', 'height'],
          },
        },
        {
          name: 'saveStylePreference',
          description: 'Save user drawing style preferences for consistent diagram styling',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (default: "default")',
              },
              profileName: {
                type: 'string',
                description: 'Profile name (e.g., "professional", "casual")',
              },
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
              roughness: {
                type: 'number',
                description: 'Roughness (0-2)',
              },
              opacity: {
                type: 'number',
                description: 'Opacity (0-100)',
              },
              fontFamily: {
                type: 'string',
                description: 'Font family (1: Virgil, 2: Helvetica, 3: Cascadia, 4: Assistant)',
              },
              fontSize: { type: 'number', description: 'Font size' },
            },
            required: ['profileName'],
          },
        },
        {
          name: 'getStylePreferences',
          description: 'Get saved user style preferences',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (default: "default")',
              },
              profileName: {
                type: 'string',
                description: 'Profile name to retrieve (omit to get all profiles)',
              },
            },
          },
        },
        {
          name: 'applyStylePreference',
          description: 'Apply a saved style preference to element data',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (default: "default")',
              },
              profileName: {
                type: 'string',
                description: 'Profile name to apply',
              },
              elementData: {
                type: 'object',
                description: 'Element data to apply styles to',
              },
            },
            required: ['profileName', 'elementData'],
          },
        },
        {
          name: 'deleteStylePreference',
          description: 'Delete a saved style preference',
          inputSchema: {
            type: 'object',
            properties: {
              userId: {
                type: 'string',
                description: 'User ID (default: "default")',
              },
              profileName: {
                type: 'string',
                description: 'Profile name to delete',
              },
            },
            required: ['profileName'],
          },
        },
      ],
    };
  });
}
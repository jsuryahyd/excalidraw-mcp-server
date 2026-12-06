/**
 * MCP tool definitions for Excalidraw element creation
 * Implements FR-002, FR-003: MCP tools for creating elements
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { DiagramStore } from '../store/DiagramStore';
import { PersistenceService } from '../persistence/PersistenceService';
import { DatabaseManager } from '../database/Database';
import { logger } from '../utils/logger';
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
import {
  suggestPosition,
  countOverlaps,
  type PositionDirection,
  type PositioningConfig,
} from '../utils/positioning';
import { measureText } from '../utils/text';
import { z } from 'zod';

/**
 * Helper function to log incoming tool requests for debugging
 */
function logToolRequest(toolName: string, args: unknown): void {
  logger.debug('MCP Tool Request', {
    tool: toolName,
    arguments: args,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Helper to check for overlaps and generate warning
 */
function getOverlapWarning(
  element: AnyExcalidrawElement,
  store: DiagramStore
): string | undefined {
  const boundingBox = {
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
  };

  const overlapCount = countOverlaps(boundingBox, store.getAllBoundingBoxes());
  if (overlapCount > 0) {
    return `Warning: New element overlaps with ${overlapCount} existing element(s).`;
  }
  return undefined;
}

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
  server: McpServer,
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
): void {
  // Tool: startSession
  server.registerTool(
    'startSession',
    {
      description: `Start a new isolated drawing session for creating diagrams. This tool should be called BEFORE creating any diagram elements when you want to work in a dedicated session. Each session maintains its own canvas and elements, allowing multiple AI agents or tasks to work simultaneously without interfering with each other.

Use this when:
- You're about to create a new diagram or visualization
- You want to isolate your work from other concurrent operations
- You need a clean canvas for a specific task

The session will be named as "{agentName}-{diagramName}" where:
- agentName: Your identifier (e.g., "claude", "gpt4", "agent1")
- diagramName: A descriptive name for what you're creating (e.g., "system-architecture", "user-flow", "data-model")

Returns the session ID that will be automatically used for all subsequent drawing operations in this context.`,
      inputSchema: {
        agentName: z.string().describe('Your agent identifier (e.g., "claude", "assistant", "agent1")'),
        diagramName: z.string().describe('Descriptive name for the diagram you\'re creating (e.g., "system-architecture", "user-flow")'),
      },
    },
    async (args) => {
      logToolRequest('startSession', args);

      // Create session ID and name
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const sessionName = `${args.agentName}-${args.diagramName}`;

      // Set this as the current session in the store
      store.setCurrentSession(sessionId);

      logger.info('New session started', {
        sessionId,
        sessionName,
        agentName: args.agentName,
        diagramName: args.diagramName,
      });

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              sessionId,
              sessionName,
              message: `Session started: ${sessionName}. All subsequent drawing operations will use this session. Connect to WebSocket at: ws://localhost:3000?session=${sessionId}`,
            }),
          },
        ],
      };
    }
  );

  // Tool: createRectangle
  server.registerTool(
    'createRectangle',
    {
      description: 'Create a rectangle element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
        strokeColor: z.string().optional(),
        backgroundColor: z.string().optional(),
        fillStyle: z.enum(['hachure', 'cross-hatch', 'solid']).optional(),
        strokeWidth: z.number().optional(),
        strokeStyle: z.enum(['solid', 'dashed', 'dotted']).optional(),
      },
    },
    async (args) => {
      logToolRequest('createRectangle', args);
      const validatedInput = rectangleElementSchema.parse({ ...args, type: 'rectangle' });
      const element = createElementFromInput<RectangleElement>(validatedInput, 'rectangle');

      // Check for overlaps BEFORE adding to store
      const warning = getOverlapWarning(element, store);

      store.addElement(element);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              element,
              message: `Rectangle element created with id: ${element.id}${warning ? '. ' + warning : ''}`,
            }),
          },
        ],
      };
    }
  );

  // Tool: createText
  server.registerTool(
    'createText',
    {
      description: 'Create a text element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        text: z.string(),
        fontSize: z.number().optional(),
        fontFamily: z.number().optional(),
        textAlign: z.enum(['left', 'center', 'right']).optional(),
      },
    },
    async (args) => {
      logToolRequest('createText', args);

      // Calculate dimensions
      const fontSize = args.fontSize || 20;
      const fontFamily = args.fontFamily || 1;
      const { width, height } = measureText(args.text, fontSize, fontFamily);

      const validatedInput = textElementSchema.parse({
        ...args,
        type: 'text',
        width,
        height,
        fontSize,
        fontFamily
      });

      const element = createElementFromInput<TextElement>(validatedInput, 'text');

      // Check for overlaps
      const warning = getOverlapWarning(element, store);

      store.addElement(element);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              element,
              message: `Text element created with id: ${element.id}${warning ? '. ' + warning : ''}`,
            }),
          },
        ],
      };
    }
  );

  // Tool: createEllipse
  server.registerTool(
    'createEllipse',
    {
      description: 'Create an ellipse element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
      },
    },
    async (args) => {
      logToolRequest('createEllipse', args);
      const validatedInput = ellipseElementSchema.parse({ ...args, type: 'ellipse' });
      const element = createElementFromInput<EllipseElement>(validatedInput, 'ellipse');

      // Check for overlaps
      const warning = getOverlapWarning(element, store);

      store.addElement(element);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              element,
              message: `Ellipse element created with id: ${element.id}${warning ? '. ' + warning : ''}`,
            }),
          },
        ],
      };
    }
  );

  // Tool: createDiamond
  server.registerTool(
    'createDiamond',
    {
      description: 'Create a diamond element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        width: z.number(),
        height: z.number(),
      },
    },
    async (args) => {
      logToolRequest('createDiamond', args);
      const validatedInput = diamondElementSchema.parse({ ...args, type: 'diamond' });
      const element = createElementFromInput<DiamondElement>(validatedInput, 'diamond');

      // Check for overlaps
      const warning = getOverlapWarning(element, store);

      store.addElement(element);

      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({
              success: true,
              element,
              message: `Diamond element created with id: ${element.id}${warning ? '. ' + warning : ''}`,
            }),
          },
        ],
      };
    }
  );

  // Tool: createArrow
  server.registerTool(
    'createArrow',
    {
      description: 'Create an arrow element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        points: z.array(z.tuple([z.number(), z.number()])),
      },
    },
    async (args) => {
      logToolRequest('createArrow', args);
      const validatedInput = arrowElementSchema.parse({ ...args, type: 'arrow' });
      const element = createElementFromInput<ArrowElement>(validatedInput, 'arrow');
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
  );

  // Tool: createLine
  server.registerTool(
    'createLine',
    {
      description: 'Create a line element on the Excalidraw canvas',
      inputSchema: {
        id: z.string(),
        x: z.number(),
        y: z.number(),
        points: z.array(z.tuple([z.number(), z.number()])),
      },
    },
    async (args) => {
      logToolRequest('createLine', args);
      const validatedInput = lineElementSchema.parse({ ...args, type: 'line' });
      const element = createElementFromInput<LineElement>(validatedInput, 'line');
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
  );

  // Tool: batchCreateElements
  server.registerTool(
    'batchCreateElements',
    {
      description: 'Create multiple elements in a single operation',
      inputSchema: {
        elements: z.array(z.any()),
      },
    },
    async (args) => {
      logToolRequest('batchCreateElements', args);
      const validatedInput = batchCreateElementsSchema.parse(args);
      const elements = validatedInput.elements.map((input) =>
        createElementFromInput(input, input.type)
      );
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
  );

  // Tool: getAllElements
  server.registerTool(
    'getAllElements',
    {
      description: 'Get all elements from the canvas',
      inputSchema: {},
    },
    async () => {
      logToolRequest('getAllElements', {});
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
  );

  // Tool: getElement
  server.registerTool(
    'getElement',
    {
      description: 'Get a specific element by ID',
      inputSchema: {
        id: z.string(),
      },
    },
    async (args) => {
      logToolRequest('getElement', args);
      const element = store.getElement(args.id);

      if (!element) {
        throw new Error(`Element with id ${args.id} not found`);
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
  );

  // Tool: clearCanvas
  server.registerTool(
    'clearCanvas',
    {
      description: 'Clear all elements from the canvas',
      inputSchema: {},
    },
    async () => {
      logToolRequest('clearCanvas', {});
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
  );

  // Tool: saveDiagram
  if (persistenceService) {
    server.registerTool(
      'saveDiagram',
      {
        description: 'Save the current diagram to persistent storage',
        inputSchema: {
          id: z.string().optional(),
          name: z.string(),
        },
      },
      async (args) => {
        logToolRequest('saveDiagram', args);
        const elements = store.getAllElements();
        const diagramId =
          args.id || `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

        const metadata = await persistenceService.saveDiagram(diagramId, args.name, elements);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                metadata,
                message: `Diagram saved successfully: ${args.name}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: loadDiagram
    server.registerTool(
      'loadDiagram',
      {
        description: 'Load a saved diagram from persistent storage',
        inputSchema: {
          id: z.string(),
        },
      },
      async (args) => {
        logToolRequest('loadDiagram', args);
        const diagramData = await persistenceService.loadDiagram(args.id);
        store.clear();
        store.addElements(diagramData.elements);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                diagram: diagramData,
                message: `Diagram loaded successfully: ${args.id}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: listDiagrams
    server.registerTool(
      'listDiagrams',
      {
        description: 'List all saved diagrams with metadata',
        inputSchema: {},
      },
      async () => {
        logToolRequest('listDiagrams', {});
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
    );

    // Tool: deleteDiagram
    server.registerTool(
      'deleteDiagram',
      {
        description: 'Delete a saved diagram from persistent storage',
        inputSchema: {
          id: z.string(),
        },
      },
      async (args) => {
        logToolRequest('deleteDiagram', args);
        const deleted = await persistenceService.deleteDiagram(args.id);

        if (!deleted) {
          throw new Error(`Diagram not found: ${args.id}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Diagram deleted successfully: ${args.id}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: exportDiagram
    server.registerTool(
      'exportDiagram',
      {
        description: 'Export a diagram in standard Excalidraw JSON format',
        inputSchema: {
          id: z.string(),
        },
      },
      async (args) => {
        logToolRequest('exportDiagram', args);
        const exportData = await persistenceService.exportDiagram(args.id);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                data: exportData,
                message: `Diagram exported successfully: ${args.id}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: importDiagram
    server.registerTool(
      'importDiagram',
      {
        description: 'Import a diagram from standard Excalidraw JSON format',
        inputSchema: {
          name: z.string(),
          data: z.string(),
        },
      },
      async (args) => {
        logToolRequest('importDiagram', args);
        const metadata = await persistenceService.importDiagram(args.name, args.data);

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                metadata,
                message: `Diagram imported successfully: ${args.name}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: exportDiagramImage
    server.registerTool(
      'exportDiagramImage',
      {
        description: 'Export a diagram as an image (SVG, PNG, or WebP)',
        inputSchema: {
          id: z.string(),
          format: z.enum(['svg', 'png', 'webp']).optional().default('svg'),
          scale: z.number().optional().default(1),
        },
      },
      async (args) => {
        logToolRequest('exportDiagramImage', args);
        const diagram = await persistenceService.loadDiagram(args.id);

        // Import export utilities dynamically
        const { generateSvg, generatePng, generateWebp } = await import('../utils/export');

        const { elements, appState } = diagram;
        const scale = args.scale || 1;

        let content: any;

        switch (args.format) {
          case 'png': {
            const buffer = await generatePng(elements, appState, {}, scale);
            content = {
              type: 'image',
              data: buffer.toString('base64'),
              mimeType: 'image/png',
            };
            break;
          }
          case 'webp': {
            const buffer = await generateWebp(elements, appState, {}, scale);
            content = {
              type: 'image',
              data: buffer.toString('base64'),
              mimeType: 'image/webp',
            };
            break;
          }
          case 'svg':
          default: {
            const svg = await generateSvg(elements, appState, {});
            content = {
              type: 'text',
              text: svg,
              mimeType: 'image/svg+xml',
            };
            break;
          }
        }

        return {
          content: [content],
        };
      }
    );
  }

  // Tool: updateElement
  server.registerTool(
    'updateElement',
    {
      description: 'Update an existing element with optimistic locking',
      inputSchema: {
        id: z.string(),
        expectedVersion: z.number(),
        updates: z.any(),
      },
    },
    async (args) => {
      logToolRequest('updateElement', args);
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
  );

  // Tool: deleteElement
  server.registerTool(
    'deleteElement',
    {
      description: 'Delete an element with optimistic locking',
      inputSchema: {
        id: z.string(),
        expectedVersion: z.number(),
      },
    },
    async (args) => {
      logToolRequest('deleteElement', args);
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
  );

  // Tool: getBoundingBoxes
  server.registerTool(
    'getBoundingBoxes',
    {
      description: 'Get bounding boxes for all elements on the canvas',
      inputSchema: {},
    },
    async () => {
      logToolRequest('getBoundingBoxes', {});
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
  );

  // Tool: suggestPosition
  server.registerTool(
    'suggestPosition',
    {
      description:
        'Suggest optimal position for a new element that avoids overlaps with existing elements',
      inputSchema: {
        width: z.number(),
        height: z.number(),
        minSpacing: z.number().optional(),
        preferredDirection: z.enum(['right', 'below', 'left', 'above']).optional(),
        allowOverlap: z.boolean().optional(),
      },
    },
    async (args) => {
      logToolRequest('suggestPosition', args);
      const config: PositioningConfig = {
        minSpacing: args.minSpacing ?? 20,
        preferredDirection: args.preferredDirection as PositionDirection | undefined,
        allowOverlap: args.allowOverlap ?? false,
      };

      const suggestion = suggestPosition(
        args.width,
        args.height,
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
  );

  // Database-dependent tools
  if (databaseManager) {
    // Tool: saveStylePreference
    server.registerTool(
      'saveStylePreference',
      {
        description: 'Save user drawing style preferences for consistent diagram styling',
        inputSchema: {
          userId: z.string().optional(),
          profileName: z.string(),
          strokeColor: z.string().optional(),
          backgroundColor: z.string().optional(),
          fillStyle: z.enum(['hachure', 'cross-hatch', 'solid']).optional(),
          strokeWidth: z.number().optional(),
          strokeStyle: z.enum(['solid', 'dashed', 'dotted']).optional(),
          roughness: z.number().optional(),
          opacity: z.number().optional(),
          fontFamily: z.string().optional(),
          fontSize: z.number().optional(),
        },
      },
      async (args) => {
        logToolRequest('saveStylePreference', args);
        const userId = args.userId || 'default';
        const now = new Date().toISOString();

        databaseManager.saveUserPreference({
          userId,
          profileName: args.profileName,
          strokeColor: args.strokeColor || '#000000',
          backgroundColor: args.backgroundColor || 'transparent',
          fillStyle: args.fillStyle || 'hachure',
          strokeWidth: args.strokeWidth || 2,
          strokeStyle: args.strokeStyle || 'solid',
          roughness: args.roughness || 1,
          opacity: args.opacity || 100,
          fontFamily: args.fontFamily || '1',
          fontSize: args.fontSize || 20,
          createdAt: now,
          updatedAt: now,
        });

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Style preference saved: ${args.profileName}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: getStylePreferences
    server.registerTool(
      'getStylePreferences',
      {
        description: 'Get saved user style preferences',
        inputSchema: {
          userId: z.string().optional(),
          profileName: z.string().optional(),
        },
      },
      async (args) => {
        logToolRequest('getStylePreferences', args);
        const userId = args.userId || 'default';

        if (args.profileName) {
          const preference = databaseManager.getUserPreference(userId, args.profileName);
          if (!preference) {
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
    );

    // Tool: applyStylePreference
    server.registerTool(
      'applyStylePreference',
      {
        description: 'Apply a saved style preference to element data',
        inputSchema: {
          userId: z.string().optional(),
          profileName: z.string(),
          elementData: z.any(),
        },
      },
      async (args) => {
        logToolRequest('applyStylePreference', args);
        const userId = args.userId || 'default';
        const preference = databaseManager.getUserPreference(userId, args.profileName);

        if (!preference) {
          throw new Error(`Style preference not found: ${args.profileName}`);
        }

        const styledElement = {
          ...args.elementData,
          strokeColor: preference.strokeColor,
          backgroundColor: preference.backgroundColor,
          fillStyle: preference.fillStyle,
          strokeWidth: preference.strokeWidth,
          strokeStyle: preference.strokeStyle,
          roughness: preference.roughness,
          opacity: preference.opacity,
        };

        if (args.elementData.type === 'text') {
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
                message: `Style preference applied: ${args.profileName}`,
              }),
            },
          ],
        };
      }
    );

    // Tool: deleteStylePreference
    server.registerTool(
      'deleteStylePreference',
      {
        description: 'Delete a saved style preference',
        inputSchema: {
          userId: z.string().optional(),
          profileName: z.string(),
        },
      },
      async (args) => {
        logToolRequest('deleteStylePreference', args);
        const userId = args.userId || 'default';
        const deleted = databaseManager.deleteUserPreference(userId, args.profileName);

        if (!deleted) {
          throw new Error(`Style preference not found: ${args.profileName}`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                success: true,
                message: `Style preference deleted: ${args.profileName}`,
              }),
            },
          ],
        };
      }
    );
  }
}
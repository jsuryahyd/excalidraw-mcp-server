/**
 * MCP Server implementation for Excalidraw
 * Simplified version for Phase 1
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';
import { DiagramStore } from '../store/DiagramStore.js';
import { PersistenceService } from '../persistence/PersistenceService.js';
import {
  rectangleElementSchema,
  textElementSchema,
  ellipseElementSchema,
  diamondElementSchema,
  arrowElementSchema,
  lineElementSchema,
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
 * Create and configure MCP server
 */
export async function createMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService
): Promise<Server> {
  const server = new Server(
    {
      name: 'excalidraw-mcp-server',
      version: '1.0.0',
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  // Register tool list handler
  server.setRequestHandler(ListToolsRequestSchema, async () => {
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
              },
              required: ['id', 'x', 'y', 'text'],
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
            name: 'saveDiagram',
            description: 'Save the current diagram to persistent storage',
            inputSchema: {
              type: 'object',
              properties: {
                id: { type: 'string', description: 'Optional diagram ID' },
                name: { type: 'string', description: 'Name for the diagram' },
              },
              required: ['name'],
            },
          },
          {
            name: 'loadDiagram',
            description: 'Load a saved diagram',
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
            description: 'List all saved diagrams',
            inputSchema: {
              type: 'object',
              properties: {},
            },
          },
          {
            name: 'deleteDiagram',
            description: 'Delete a saved diagram',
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
            description: 'Export a diagram in Excalidraw format',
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
            description: 'Import a diagram from Excalidraw format',
            inputSchema: {
              type: 'object',
              properties: {
                name: { type: 'string', description: 'Name for imported diagram' },
                data: { type: 'string', description: 'Excalidraw JSON data' },
              },
              required: ['name', 'data'],
            },
          },
        ],
      };
    }
  );

  // Register tool call handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;

    try {
      switch (name) {
        case 'createRectangle': {
          const validatedInput = rectangleElementSchema.parse(args);
          const element = createElementFromInput<RectangleElement>(
            validatedInput,
            'rectangle'
          );
          await store.addElement(element);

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
          const validatedInput = textElementSchema.parse(args);
          const element = createElementFromInput<TextElement>(validatedInput, 'text');
          await store.addElement(element);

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

        case 'saveDiagram': {
          if (!persistenceService) {
            throw new Error('Persistence service not available');
          }

          const { id, name: diagramName } = args as { id?: string; name: string };
          const elements = store.getAllElements();
          const diagramId = id || `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

          const metadata = await persistenceService.saveDiagram(diagramId, diagramName, elements);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  metadata,
                  message: `Diagram saved: ${diagramName}`,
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

          store.clear();
          store.addElements(diagramData.elements);

          return {
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  diagram: diagramData,
                  message: `Diagram loaded: ${id}`,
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
                  message: `Diagram deleted: ${id}`,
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
                  message: `Diagram exported: ${id}`,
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
                  message: `Diagram imported: ${diagramName}`,
                }),
              },
            ],
          };
        }

        default:
          throw new Error(`Unknown tool: ${name}`);
      }
    } catch (error) {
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

  return server;
}

/**
 * Start MCP server with stdio transport
 */
export async function startMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService
): Promise<void> {
  const server = await createMCPServer(store, persistenceService);
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('Excalidraw MCP Server running on stdio');
}
/**
 * MCP Server implementation for Excalidraw
 * Uses centralized tool registration from tools.ts
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { DiagramStore } from '../store/DiagramStore.js';
import { PersistenceService } from '../persistence/PersistenceService.js';
import { DatabaseManager } from '../database/Database.js';
import { registerMCPTools } from './tools.js';

/**
 * Create and configure MCP server
 */
export async function createMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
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

  // Register all MCP tools using centralized registration
  registerMCPTools(server, store, persistenceService, databaseManager);

  return server;
}

/**
 * Start MCP server with stdio transport
 */
export async function startMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
): Promise<void> {
  const server = await createMCPServer(store, persistenceService, databaseManager);
  const transport = new StdioServerTransport();
  await server.connect(transport);

  console.error('Excalidraw MCP Server running on stdio');
}
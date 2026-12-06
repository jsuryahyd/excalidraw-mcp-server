/**
 * MCP Server implementation for Excalidraw
 * Uses centralized tool registration from tools.ts
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { DiagramStore } from '../store/DiagramStore';
import { PersistenceService } from '../persistence/PersistenceService';
import { DatabaseManager } from '../database/Database';
import { registerMCPTools } from './tools';
import { logger } from '../utils/logger';

/**
 * Setup error handlers for the MCP server
 */
function setupErrorHandlers(): void {
  // Handle process-level errors
  process.on('uncaughtException', (error: Error) => {
    logger.error('MCP Uncaught Exception', {
      message: error.message,
      stack: error.stack,
      name: error.name,
    });
    // Don't exit - let the process continue
  });

  process.on('unhandledRejection', (reason: unknown, promise: Promise<unknown>) => {
    logger.error('MCP Unhandled Rejection', {
      reason: reason instanceof Error ? {
        message: reason.message,
        stack: reason.stack,
        name: reason.name,
      } : reason,
    });
  });

  // Handle SIGTERM and SIGINT for graceful shutdown
  process.on('SIGTERM', () => {
    logger.info('SIGTERM received, shutting down...');
    process.exit(0);
  });

  process.on('SIGINT', () => {
    logger.info('SIGINT received, shutting down...');
    process.exit(0);
  });
}

/**
 * Create and configure MCP server
 */
export async function createMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
): Promise<McpServer> {
  try {
    logger.info('Creating MCP server instance...');
    
    const server = new McpServer(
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

    logger.info('Server instance created successfully');
    logger.info('Registering MCP tools...');

    // Register all MCP tools using centralized registration
    registerMCPTools(server, store, persistenceService, databaseManager);

    logger.info('Tools registered successfully');

    return server;
  } catch (error) {
    logger.error('Error creating MCP server', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
}

/**
 * Start MCP server with stdio transport
 */
export async function startMCPServer(
  store: DiagramStore,
  persistenceService?: PersistenceService,
  databaseManager?: DatabaseManager
): Promise<void> {
  try {
    logger.info('Starting MCP server...');
    
    // Setup error handlers first
    setupErrorHandlers();
    logger.info('Error handlers configured');

    // Create server instance
    const server = await createMCPServer(store, persistenceService, databaseManager);
    logger.info('Server created successfully');

    // Create transport
    logger.info('Creating stdio transport...');
    const transport = new StdioServerTransport();
    logger.info('Transport created successfully');

    // Connect server to transport
    logger.info('Connecting server to transport...');
    await server.connect(transport);
    logger.info('Successfully connected to transport');

    logger.info('Excalidraw MCP Server running on stdio');
    logger.info('Ready to receive requests');
  } catch (error) {
    logger.error('Fatal error during MCP server startup', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
}
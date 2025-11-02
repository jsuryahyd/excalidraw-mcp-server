#!/usr/bin/env node

/**
 * Main entry point for Excalidraw MCP Server
 * Implements Phase 1: Core Server & MCP Foundation
 */

import { createServer } from 'http';
import { DiagramStore } from './store/DiagramStore';
import { createApp, setupWebSocketServer } from './server';
import { startMCPServer } from './mcp/mcpServer';

/**
 * Main function to start the server
 */
async function main(): Promise<void> {
  // Check if running in MCP mode (stdio)
  const isMCPMode = process.argv.includes('--mcp');

  // Create shared diagram store
  const store = new DiagramStore();

  if (isMCPMode) {
    // Run in MCP mode (stdio transport)
    console.error('Starting Excalidraw MCP Server in MCP mode...');
    await startMCPServer(store);
  } else {
    // Run in HTTP/WebSocket mode
    const PORT = parseInt(process.env.PORT || '3000', 10);
    const HOST = process.env.HOST || 'localhost';

    // Create Express app
    const app = createApp(store);

    // Create HTTP server
    const httpServer = createServer(app);

    // Setup WebSocket server
    const { wss, broadcastManager } = setupWebSocketServer(httpServer, store);

    // Set broadcast manager on store for real-time updates
    store.setBroadcastManager(broadcastManager);

    // Start listening
    httpServer.listen(PORT, HOST, () => {
      console.log(`Excalidraw MCP Server running on http://${HOST}:${PORT}`);
      console.log(`WebSocket server running on ws://${HOST}:${PORT}`);
      console.log(`Health check: http://${HOST}:${PORT}/health`);
      console.log('\nTo run in MCP mode, use: npm run dev -- --mcp');
    });

    // Graceful shutdown
    process.on('SIGTERM', () => {
      console.log('SIGTERM received, shutting down gracefully...');
      httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('\nSIGINT received, shutting down gracefully...');
      httpServer.close(() => {
        console.log('Server closed');
        process.exit(0);
      });
    });
  }
}

// Start the server
main().catch((error) => {
  console.error('Fatal error starting server:', error);
  process.exit(1);
});
#!/usr/bin/env node

/**
 * Main entry point for Excalidraw MCP Server
 * Implements Phase 1: Core Server & MCP Foundation
 */

import { createServer } from 'http';
import * as path from 'path';
import { DiagramStore } from './store/DiagramStore.js';
import { createApp, setupWebSocketServer } from './server.js';
import { startMCPServer } from './mcp/mcpServer.js';
import { DatabaseManager } from './database/Database.js';
import { PersistenceService } from './persistence/PersistenceService.js';

/**
 * Main function to start the server
 */
async function main(): Promise<void> {
  // Check if running in MCP mode (stdio)
  const isMCPMode = process.argv.includes('--mcp');

  // Initialize database and persistence (FR-051: use environment variables)
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const dbPath = process.env.DB_PATH || path.join(dataDir, 'diagrams.db');
  
  console.error(`Initializing database at: ${dbPath}`);
  console.error(`Data directory: ${dataDir}`);
  
  const db = new DatabaseManager(dbPath, dataDir);
  const persistenceService = new PersistenceService(db);

  // Create shared diagram store
  const store = new DiagramStore();
  
  // Configure persistence and auto-save
  store.setPersistenceService(persistenceService);
  
  const autoSaveEnabled = process.env.AUTO_SAVE_ENABLED === 'true';
  const autoSaveInterval = parseInt(process.env.AUTO_SAVE_INTERVAL || '30000', 10);
  
  if (autoSaveEnabled) {
    store.setAutoSave(true, autoSaveInterval);
    console.error(`Auto-save enabled with interval: ${autoSaveInterval}ms`);
  }

  if (isMCPMode) {
    // Run in MCP mode (stdio transport)
    console.error('Starting Excalidraw MCP Server in MCP mode...');
    await startMCPServer(store, persistenceService, db);
  } else {
    // Run in HTTP/WebSocket mode
    const PORT = parseInt(process.env.PORT || '3000', 10);
    const HOST = process.env.HOST || 'localhost';

    // Create Express app
    const app = createApp(store, persistenceService);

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
        store.destroy();
        db.close();
        console.log('Server closed');
        process.exit(0);
      });
    });

    process.on('SIGINT', () => {
      console.log('\nSIGINT received, shutting down gracefully...');
      httpServer.close(() => {
        store.destroy();
        db.close();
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
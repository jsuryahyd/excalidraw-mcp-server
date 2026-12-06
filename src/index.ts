#!/usr/bin/env node

/**
 * Main entry point for Excalidraw MCP Server
 * Implements Phase 1: Core Server & MCP Foundation
 */

import { createServer } from 'http';
import * as path from 'path';
import * as fs from 'fs';
import { DiagramStore } from './store/DiagramStore';
import { createApp, setupWebSocketServer } from './server';
import { startMCPServer } from './mcp/mcpServer';
import { DatabaseManager } from './database/Database';
import { PersistenceService } from './persistence/PersistenceService';
import { logger } from './utils/logger';

/**
 * Early logging function that writes directly to file
 * Used before winston logger is initialized
 */
function earlyLog(message: string, data?: any): void {
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'excalidraw-data');
  const logDir = path.join(dataDir, 'logs');
  const logFile = path.join(logDir, 'mcp-startup.log');
  
  try {
    // Ensure log directory exists
    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString();
    const logEntry = JSON.stringify({
      timestamp,
      message,
      data,
      pid: process.pid,
    }) + '\n';
    
    // Append to log file
    fs.appendFileSync(logFile, logEntry, 'utf8');
    
    // Also write to stderr for MCP client
    console.error(`[${timestamp}] ${message}`, data || '');
  } catch (error) {
    // If logging fails, at least try to write to stderr
    console.error(`[EARLY LOG ERROR] ${message}`, error);
  }
}

// Log startup immediately
earlyLog('=== Excalidraw MCP Server Starting ===', {
  nodeVersion: process.version,
  platform: process.platform,
  arch: process.arch,
  cwd: process.cwd(),
  argv: process.argv,
  env: {
    DATA_DIR: process.env.DATA_DIR,
    DB_PATH: process.env.DB_PATH,
    LOG_LEVEL: process.env.LOG_LEVEL,
  },
});

/**
 * Main function to start the server
 */
async function main(): Promise<void> {
  try {
    earlyLog('Entering main function');
    
    // Check if running in MCP mode (stdio)
    const isMCPMode = process.argv.includes('--mcp');
    earlyLog('Mode detected', { isMCPMode });

    // Initialize database and persistence (FR-051: use environment variables)
    const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'excalidraw-data');
    const dbPath = process.env.DB_PATH || path.join(dataDir, 'diagrams.db');
    
    earlyLog('Initializing database', { dbPath, dataDir });
    logger.info('Initializing database', { dbPath, dataDir });
    
    const db = new DatabaseManager(dbPath, dataDir);
    const persistenceService = new PersistenceService(db);
    earlyLog('Database and persistence initialized');

    // Create shared diagram store
    const store = new DiagramStore();
    earlyLog('Diagram store created');
    
    // Configure persistence and auto-save
    store.setPersistenceService(persistenceService);
    
    const autoSaveEnabled = process.env.AUTO_SAVE_ENABLED === 'true';
    const autoSaveInterval = parseInt(process.env.AUTO_SAVE_INTERVAL || '30000', 10);
    
    if (autoSaveEnabled) {
      store.setAutoSave(true, autoSaveInterval);
      logger.info('Auto-save enabled', { interval: autoSaveInterval });
      earlyLog('Auto-save configured', { interval: autoSaveInterval });
    }

    if (isMCPMode) {
      // Run in MCP mode (stdio transport)
      earlyLog('Starting MCP mode');
      logger.info('Starting Excalidraw MCP Server in MCP mode...');
      await startMCPServer(store, persistenceService, db);
      earlyLog('MCP server started successfully');
    } else {
      // Run in HTTP/WebSocket mode
      earlyLog('Starting HTTP/WebSocket mode');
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
        earlyLog('HTTP server started', { PORT, HOST });
      });

      // Graceful shutdown
      process.on('SIGTERM', () => {
        logger.info('SIGTERM received, shutting down gracefully...');
        httpServer.close(() => {
          store.destroy();
          db.close();
          logger.info('Server closed');
          process.exit(0);
        });
      });

      process.on('SIGINT', () => {
        logger.info('SIGINT received, shutting down gracefully...');
        httpServer.close(() => {
          store.destroy();
          db.close();
          logger.info('Server closed');
          process.exit(0);
        });
      });
    }
  } catch (error) {
    earlyLog('FATAL ERROR in main()', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
}

// Start the server
main().catch((error) => {
  earlyLog('FATAL ERROR - Server failed to start', {
    message: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
    name: error instanceof Error ? error.name : 'Unknown',
  });
  
  try {
    logger.error('Fatal error starting server', {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
  } catch (logError) {
    // Logger might not be initialized
    console.error('Failed to log error:', logError);
  }
  
  process.exit(1);
});
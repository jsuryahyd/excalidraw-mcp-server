/**
 * Main server file with Express and WebSocket integration
 * Implements FR-020 to FR-026: Real-time synchronization
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import path from 'path';
import { DiagramStore } from './store/DiagramStore';
import { AnyExcalidrawElement } from './types/excalidraw';
import { BroadcastManager } from './broadcast/BroadcastManager';
import { PersistenceService } from './persistence/PersistenceService';

/**
 * WebSocket message types
 */
interface WSMessage {
  type: 'element_created' | 'element_updated' | 'element_deleted' | 'sync_request';
  data?: unknown;
}

/**
 * Create and configure the Express application
 */
export function createApp(
  store: DiagramStore,
  persistenceService?: PersistenceService
): express.Application {
  const app = express();

  // Middleware
  app.use(express.json());

  // Enable CORS for frontend
  app.use((_req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  // Serve static files from frontend build (if available)
  const frontendPath = path.join(__dirname, '../../frontend/dist');
  app.use(express.static(frontendPath));

  // Health check endpoint (FR-052)
  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      elementCount: store.getElementCount(),
    });
  });

  // Get all elements
  app.get('/api/elements', (_req, res) => {
    try {
      const elements = store.getAllElements();
      res.json({
        success: true,
        elements,
        count: elements.length,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Get single element
  app.get('/api/elements/:id', (req, res) => {
    try {
      const element = store.getElement(req.params.id);
      if (!element) {
        res.status(404).json({
          success: false,
          error: 'Element not found',
        });
        return;
      }
      res.json({
        success: true,
        element,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Clear all elements
  app.delete('/api/elements', (_req, res) => {
    try {
      store.clear();
      res.json({
        success: true,
        message: 'All elements cleared',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Save diagram endpoint
  app.post('/api/diagrams/save', async (req, res) => {
    if (!persistenceService) {
      res.status(503).json({
        success: false,
        error: 'Persistence service not available',
      });
      return;
    }

    try {
      const { id, name, elements, appState } = req.body;

      if (!name || !elements) {
        res.status(400).json({
          success: false,
          error: 'Missing required fields: name, elements',
        });
        return;
      }

      const diagramId = id || `diagram_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const metadata = await persistenceService.saveDiagram(
        diagramId,
        name,
        elements,
        appState
      );

      res.json({
        success: true,
        metadata,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Load diagram endpoint
  app.get('/api/diagrams/load/:id', async (req, res) => {
    if (!persistenceService) {
      res.status(503).json({
        success: false,
        error: 'Persistence service not available',
      });
      return;
    }

    try {
      const { id } = req.params;
      const diagram = await persistenceService.loadDiagram(id);

      res.json({
        success: true,
        diagram,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(404).json({
        success: false,
        error: message,
      });
    }
  });

  // List diagrams endpoint
  app.get('/api/diagrams/list', async (_req, res) => {
    if (!persistenceService) {
      res.status(503).json({
        success: false,
        error: 'Persistence service not available',
      });
      return;
    }

    try {
      const diagrams = await persistenceService.listDiagrams();

      res.json({
        success: true,
        diagrams,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Delete diagram endpoint
  app.delete('/api/diagrams/delete/:id', async (req, res) => {
    if (!persistenceService) {
      res.status(503).json({
        success: false,
        error: 'Persistence service not available',
      });
      return;
    }

    try {
      const { id } = req.params;
      const deleted = await persistenceService.deleteDiagram(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          error: 'Diagram not found',
        });
        return;
      }

      res.json({
        success: true,
        message: 'Diagram deleted successfully',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  // Export diagram endpoint
  app.get('/api/diagrams/:id/export', async (req, res) => {
    if (!persistenceService) {
      res.status(503).json({
        success: false,
        error: 'Persistence service not available',
      });
      return;
    }

    try {
      const { id } = req.params;
      const format = (req.query.format as string) || 'svg';
      const scale = parseFloat((req.query.scale as string) || '1');

      const diagram = await persistenceService.loadDiagram(id);
      if (!diagram) {
        res.status(404).json({
          success: false,
          error: 'Diagram not found',
        });
        return;
      }

      const { elements, appState } = diagram;
      // Import dynamically to avoid issues if dependencies are missing
      const { generateSvg, generatePng, generateWebp } = await import('./utils/export');

      let buffer: Buffer | string;
      let contentType: string;

      switch (format.toLowerCase()) {
        case 'png':
          buffer = await generatePng(elements, appState, {}, scale);
          contentType = 'image/png';
          break;
        case 'webp':
          buffer = await generateWebp(elements, appState, {}, scale);
          contentType = 'image/webp';
          break;
        case 'svg':
        default:
          buffer = await generateSvg(elements, appState, {});
          contentType = 'image/svg+xml';
          break;
      }

      res.setHeader('Content-Type', contentType);
      res.send(buffer);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      console.error('Export error:', error);
      res.status(500).json({
        success: false,
        error: message,
      });
    }
  });

  return app;
}

/**
 * Setup WebSocket server for real-time updates with session support
 */
export function setupWebSocketServer(
  server: ReturnType<typeof createServer>,
  store: DiagramStore
): { wss: WebSocketServer; broadcastManager: BroadcastManager } {
  const wss = new WebSocketServer({ server });

  // Create broadcast manager with failure callback (FR-026)
  const broadcastManager = new BroadcastManager(wss, (operation) => {
    console.error(
      `[AI Agent Notification] Broadcast operation failed after all retries:`,
      JSON.stringify(operation, null, 2)
    );
  });

  // Track connected clients by session
  const sessionClients = new Map<string, Set<WebSocket>>();
  const clientSessions = new Map<WebSocket, string>();

  wss.on('connection', (ws: WebSocket, req) => {
    // Extract session ID from query parameters
    const url = new URL(req.url || '', `http://${req.headers.host}`);
    const sessionId = url.searchParams.get('session') || 'default';

    console.log(`New WebSocket client connected to session: ${sessionId}`);

    // Add client to session
    if (!sessionClients.has(sessionId)) {
      sessionClients.set(sessionId, new Set());
    }
    sessionClients.get(sessionId)!.add(ws);
    clientSessions.set(ws, sessionId);

    // Set the store to use this session
    store.setCurrentSession(sessionId);

    // Send current state to newly connected client (FR-023)
    const elements = store.getAllElements();
    ws.send(
      JSON.stringify({
        type: 'sync',
        data: {
          elements,
          timestamp: new Date().toISOString(),
        },
      })
    );

    // Handle incoming messages
    ws.on('message', (message: Buffer) => {
      try {
        const parsed = JSON.parse(message.toString()) as WSMessage;

        if (parsed.type === 'sync_request') {
          // Client requesting full sync - set session context
          const session = clientSessions.get(ws);
          if (session) {
            store.setCurrentSession(session);
          }
          const elements = store.getAllElements();
          ws.send(
            JSON.stringify({
              type: 'sync',
              data: {
                elements,
                timestamp: new Date().toISOString(),
              },
            })
          );
        }
      } catch (error) {
        console.error('Error handling WebSocket message:', error);
      }
    });

    // Handle client disconnect
    ws.on('close', () => {
      const session = clientSessions.get(ws);
      console.log(`WebSocket client disconnected from session: ${session}`);

      if (session) {
        const clients = sessionClients.get(session);
        if (clients) {
          clients.delete(ws);
          if (clients.size === 0) {
            sessionClients.delete(session);
          }
        }
        clientSessions.delete(ws);
      }
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      const session = clientSessions.get(ws);
      if (session) {
        const clients = sessionClients.get(session);
        if (clients) {
          clients.delete(ws);
        }
        clientSessions.delete(ws);
      }
    });
  });

  // Heartbeat/ping-pong (FR-024)
  const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.ping();
      }
    });
  }, 30000); // Every 30 seconds

  wss.on('close', () => {
    clearInterval(heartbeatInterval);
    broadcastManager.clearQueue();
    sessionClients.clear();
    clientSessions.clear();
  });

  return { wss, broadcastManager };
}

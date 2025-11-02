/**
 * Main server file with Express and WebSocket integration
 * Implements FR-020 to FR-026: Real-time synchronization
 */

import express from 'express';
import { createServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import { DiagramStore } from './store/DiagramStore';
import { AnyExcalidrawElement } from './types/excalidraw';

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
export function createApp(store: DiagramStore): express.Application {
  const app = express();

  // Middleware
  app.use(express.json());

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

  return app;
}

/**
 * Setup WebSocket server for real-time updates
 */
export function setupWebSocketServer(
  server: ReturnType<typeof createServer>,
  store: DiagramStore
): WebSocketServer {
  const wss = new WebSocketServer({ server });

  // Track connected clients
  const clients = new Set<WebSocket>();

  wss.on('connection', (ws: WebSocket) => {
    console.log('New WebSocket client connected');
    clients.add(ws);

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
          // Client requesting full sync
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
      console.log('WebSocket client disconnected');
      clients.delete(ws);
    });

    // Handle errors
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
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
  });

  return wss;
}

/**
 * Broadcast element creation to all connected clients (FR-020)
 */
export function broadcastElementCreated(
  wss: WebSocketServer,
  element: AnyExcalidrawElement
): void {
  const message = JSON.stringify({
    type: 'element_created',
    data: { element },
    timestamp: new Date().toISOString(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

/**
 * Broadcast element update to all connected clients (FR-021)
 */
export function broadcastElementUpdated(
  wss: WebSocketServer,
  element: AnyExcalidrawElement
): void {
  const message = JSON.stringify({
    type: 'element_updated',
    data: { element },
    timestamp: new Date().toISOString(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

/**
 * Broadcast element deletion to all connected clients (FR-022)
 */
export function broadcastElementDeleted(wss: WebSocketServer, elementId: string): void {
  const message = JSON.stringify({
    type: 'element_deleted',
    data: { elementId },
    timestamp: new Date().toISOString(),
  });

  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}
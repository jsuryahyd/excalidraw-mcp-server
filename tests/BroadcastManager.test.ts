/**
 * Integration tests for BroadcastManager
 * Tests FR-020 to FR-026: WebSocket broadcasting with retry logic
 */

import { WebSocketServer, WebSocket } from 'ws';
import { BroadcastManager } from '../src/broadcast/BroadcastManager';
import { createServer } from 'http';

describe('BroadcastManager', () => {
  let httpServer: ReturnType<typeof createServer>;
  let wss: WebSocketServer;
  let broadcastManager: BroadcastManager;
  let mockClients: WebSocket[] = [];

  beforeEach(() => {
    // Create HTTP server
    httpServer = createServer();
    
    // Create WebSocket server
    wss = new WebSocketServer({ server: httpServer });
    
    // Create broadcast manager
    broadcastManager = new BroadcastManager(wss);
    
    // Start server
    httpServer.listen(0); // Random port
  });

  afterEach((done) => {
    // Close all mock clients
    mockClients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.close();
      }
    });
    mockClients = [];

    // Close WebSocket server
    wss.close(() => {
      // Close HTTP server
      httpServer.close(() => {
        done();
      });
    });
  });

  /**
   * Helper to create a mock WebSocket client
   */
  const createMockClient = (): Promise<WebSocket> => {
    return new Promise((resolve) => {
      const address = httpServer.address();
      if (!address || typeof address === 'string') {
        throw new Error('Invalid server address');
      }

      const client = new WebSocket(`ws://localhost:${address.port}`);
      
      client.on('open', () => {
        mockClients.push(client);
        resolve(client);
      });
    });
  };

  describe('Element Creation Broadcasting (FR-020)', () => {
    it('should broadcast element creation to all connected clients', async () => {
      // Create two mock clients
      const client1 = await createMockClient();
      const client2 = await createMockClient();

      const messages1: any[] = [];
      const messages2: any[] = [];

      client1.on('message', (data) => {
        messages1.push(JSON.parse(data.toString()));
      });

      client2.on('message', (data) => {
        messages2.push(JSON.parse(data.toString()));
      });

      // Broadcast element creation
      const element: any = {
        id: 'test-1',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: 123,
        version: 1,
        versionNonce: 123,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
      };

      const result = await broadcastManager.broadcastElementCreated(element);

      // Wait for messages to be received
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Verify broadcast was successful
      expect(result.success).toBe(true);
      expect(result.failedClients).toBe(0);
      expect(result.totalClients).toBe(2);

      // Verify both clients received the message
      expect(messages1).toHaveLength(1);
      expect(messages1[0].type).toBe('element_created');
      expect(messages1[0].data.element.id).toBe('test-1');

      expect(messages2).toHaveLength(1);
      expect(messages2[0].type).toBe('element_created');
      expect(messages2[0].data.element.id).toBe('test-1');
    });

    it('should complete broadcast within 100ms (FR-020)', async () => {
      // Create a client
      await createMockClient();

      const element: any = {
        id: 'test-2',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: 123,
        version: 1,
        versionNonce: 123,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
      };

      const startTime = Date.now();
      await broadcastManager.broadcastElementCreated(element);
      const latency = Date.now() - startTime;

      // Verify latency is under 100ms
      expect(latency).toBeLessThan(100);
    });
  });

  describe('Element Update Broadcasting (FR-021)', () => {
    it('should broadcast element updates to all connected clients', async () => {
      const client = await createMockClient();
      const messages: any[] = [];

      client.on('message', (data) => {
        messages.push(JSON.parse(data.toString()));
      });

      const element: any = {
        id: 'test-3',
        type: 'rectangle',
        x: 10,
        y: 10,
        width: 150,
        height: 150,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: 456,
        version: 2,
        versionNonce: 456,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
      };

      const result = await broadcastManager.broadcastElementUpdated(element);

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(result.success).toBe(true);
      expect(messages).toHaveLength(1);
      expect(messages[0].type).toBe('element_updated');
      expect(messages[0].data.element.version).toBe(2);
    });
  });

  describe('Element Deletion Broadcasting (FR-022)', () => {
    it('should broadcast element deletion to all connected clients', async () => {
      const client = await createMockClient();
      const messages: any[] = [];

      client.on('message', (data) => {
        messages.push(JSON.parse(data.toString()));
      });

      const result = await broadcastManager.broadcastElementDeleted('test-4');

      await new Promise((resolve) => setTimeout(resolve, 100));

      expect(result.success).toBe(true);
      expect(messages).toHaveLength(1);
      expect(messages[0].type).toBe('element_deleted');
      expect(messages[0].data.elementId).toBe('test-4');
    });
  });

  describe('Retry Logic (FR-025, FR-026)', () => {
    it('should queue failed operations for retry', async () => {
      // Create a client
      const client = await createMockClient();
      
      // Keep track of call count to fail first attempt, succeed on retry
      let callCount = 0;
      const originalSend = client.send.bind(client);
      
      client.send = jest.fn((data: any, callback?: (err?: Error) => void) => {
        callCount++;
        if (callCount === 1) {
          // First call fails
          if (callback) {
            setImmediate(() => callback(new Error('Simulated send failure')));
          }
        } else {
          // Subsequent calls succeed
          originalSend(data, callback);
        }
      }) as any;

      const element: any = {
        id: 'test-5',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: 123,
        version: 1,
        versionNonce: 123,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
      };

      const result = await broadcastManager.broadcastElementCreated(element);

      // Should have failed clients
      expect(result.failedClients).toBeGreaterThan(0);

      // Should have queued for retry
      expect(broadcastManager.getQueueSize()).toBeGreaterThan(0);
      
      // Restore original send
      client.send = originalSend;
    });

    it('should call failure callback after max retries', async () => {
      // Create manager with failure callback
      const failureCallback = jest.fn();
      const manager = new BroadcastManager(wss, failureCallback);

      // Create a client and mock send to always fail
      const client = await createMockClient();
      
      client.send = jest.fn((data: any, callback?: (err?: Error) => void) => {
        // Always fail
        if (callback) {
          setImmediate(() => callback(new Error('Persistent send failure')));
        }
      }) as any;

      const element: any = {
        id: 'test-6',
        type: 'rectangle',
        x: 0,
        y: 0,
        width: 100,
        height: 100,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: 123,
        version: 1,
        versionNonce: 123,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
      };

      await manager.broadcastElementCreated(element);

      // Wait for all retries to complete (3 retries with exponential backoff)
      // 100ms + 200ms + 400ms = 700ms + buffer
      await new Promise((resolve) => setTimeout(resolve, 1000));
      
      expect(failureCallback).toHaveBeenCalled();
    }, 2000); // Increase test timeout
  });
});
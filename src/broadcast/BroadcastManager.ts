/**
 * Broadcast Manager for WebSocket operations with retry logic
 * Implements FR-025, FR-026: Operation queue with retry logic
 */

import { WebSocketServer, WebSocket } from 'ws';
import { AnyExcalidrawElement } from '../types/excalidraw';

/**
 * Broadcast operation types
 */
export type BroadcastOperation = {
  id: string;
  type: 'element_created' | 'element_updated' | 'element_deleted';
  data: unknown;
  timestamp: string;
  retryCount: number;
  maxRetries: number;
};

/**
 * Broadcast result for tracking success/failure
 */
export type BroadcastResult = {
  success: boolean;
  failedClients: number;
  totalClients: number;
  operation: BroadcastOperation;
};

/**
 * Callback for failed operations after all retries
 */
export type FailureCallback = (operation: BroadcastOperation) => void;

/**
 * Manager for handling WebSocket broadcasts with retry logic
 */
export class BroadcastManager {
  private wss: WebSocketServer;
  private operationQueue: Map<string, BroadcastOperation>;
  private retryTimeouts: Map<string, NodeJS.Timeout>;
  private onFailure?: FailureCallback;
  private readonly MAX_RETRIES = 3;
  private readonly INITIAL_RETRY_DELAY = 100; // ms
  private readonly MAX_BROADCAST_LATENCY = 100; // ms (FR-020, FR-021, FR-022)

  constructor(wss: WebSocketServer, onFailure?: FailureCallback) {
    this.wss = wss;
    this.operationQueue = new Map();
    this.retryTimeouts = new Map();
    this.onFailure = onFailure;
  }

  /**
   * Broadcast element creation to all connected clients (FR-020)
   * @param element - The created element
   * @returns Promise resolving to broadcast result
   */
  async broadcastElementCreated(element: AnyExcalidrawElement): Promise<BroadcastResult> {
    const operation: BroadcastOperation = {
      id: `create_${element.id}_${Date.now()}`,
      type: 'element_created',
      data: { element },
      timestamp: new Date().toISOString(),
      retryCount: 0,
      maxRetries: this.MAX_RETRIES,
    };

    return this.executeBroadcast(operation);
  }

  /**
   * Broadcast element update to all connected clients (FR-021)
   * @param element - The updated element
   * @returns Promise resolving to broadcast result
   */
  async broadcastElementUpdated(element: AnyExcalidrawElement): Promise<BroadcastResult> {
    const operation: BroadcastOperation = {
      id: `update_${element.id}_${Date.now()}`,
      type: 'element_updated',
      data: { element },
      timestamp: new Date().toISOString(),
      retryCount: 0,
      maxRetries: this.MAX_RETRIES,
    };

    return this.executeBroadcast(operation);
  }

  /**
   * Broadcast element deletion to all connected clients (FR-022)
   * @param elementId - The ID of the deleted element
   * @returns Promise resolving to broadcast result
   */
  async broadcastElementDeleted(elementId: string): Promise<BroadcastResult> {
    const operation: BroadcastOperation = {
      id: `delete_${elementId}_${Date.now()}`,
      type: 'element_deleted',
      data: { elementId },
      timestamp: new Date().toISOString(),
      retryCount: 0,
      maxRetries: this.MAX_RETRIES,
    };

    return this.executeBroadcast(operation);
  }

  /**
   * Execute a broadcast operation with latency tracking
   * @param operation - The operation to broadcast
   * @returns Promise resolving to broadcast result
   */
  private async executeBroadcast(operation: BroadcastOperation): Promise<BroadcastResult> {
    const startTime = Date.now();
    const message = JSON.stringify({
      type: operation.type,
      data: operation.data,
      timestamp: operation.timestamp,
    });

    let totalClients = 0;

    // Broadcast to all connected clients
    const broadcastPromises: Promise<{ success: boolean }>[] = [];

    this.wss.clients.forEach((client) => {
      totalClients++;
      
      const promise = new Promise<{ success: boolean }>((resolve, reject) => {
        if (client.readyState !== WebSocket.OPEN) {
          resolve({ success: false });
          return;
        }

        try {
          client.send(message, (error) => {
            if (error) {
              resolve({ success: false });
            } else {
              resolve({ success: true });
            }
          });
        } catch (error) {
          resolve({ success: false });
        }
      });
      
      broadcastPromises.push(promise);
    });

    // Wait for all broadcasts to complete and count failures
    const results = await Promise.allSettled(broadcastPromises);
    const failedClients = results.filter(
      (r) => r.status === 'rejected' || (r.status === 'fulfilled' && !r.value.success)
    ).length;

    const latency = Date.now() - startTime;

    // Log if latency exceeds threshold
    if (latency > this.MAX_BROADCAST_LATENCY) {
      console.warn(
        `Broadcast latency (${latency}ms) exceeded threshold (${this.MAX_BROADCAST_LATENCY}ms) for operation ${operation.id}`
      );
    }

    const result: BroadcastResult = {
      success: failedClients === 0,
      failedClients,
      totalClients,
      operation,
    };

    // If there were failures and we haven't exceeded retry limit, queue for retry (FR-025)
    if (failedClients > 0 && operation.retryCount < operation.maxRetries) {
      this.queueRetry(operation);
    } else if (failedClients > 0 && operation.retryCount >= operation.maxRetries) {
      // All retries exhausted, notify failure (FR-026)
      console.error(
        `Operation ${operation.id} failed after ${operation.retryCount} retries. Failed clients: ${failedClients}/${totalClients}`
      );
      if (this.onFailure) {
        this.onFailure(operation);
      }
    }

    return result;
  }

  /**
   * Queue an operation for retry with exponential backoff (FR-025)
   * @param operation - The operation to retry
   */
  private queueRetry(operation: BroadcastOperation): void {
    // Calculate exponential backoff delay
    const delay = this.INITIAL_RETRY_DELAY * Math.pow(2, operation.retryCount);

    console.log(
      `Queueing retry ${operation.retryCount + 1}/${operation.maxRetries} for operation ${operation.id} with delay ${delay}ms`
    );

    // Store operation in queue
    this.operationQueue.set(operation.id, operation);

    // Schedule retry
    const timeout = setTimeout(() => {
      this.retryOperation(operation.id);
    }, delay);

    this.retryTimeouts.set(operation.id, timeout);
  }

  /**
   * Retry a queued operation
   * @param operationId - The ID of the operation to retry
   */
  private async retryOperation(operationId: string): Promise<void> {
    const operation = this.operationQueue.get(operationId);

    if (!operation) {
      console.warn(`Operation ${operationId} not found in queue`);
      return;
    }

    // Increment retry count
    operation.retryCount++;

    // Remove from queue and timeout map
    this.operationQueue.delete(operationId);
    this.retryTimeouts.delete(operationId);

    // Execute the broadcast again
    await this.executeBroadcast(operation);
  }

  /**
   * Get the current operation queue size
   * @returns Number of operations in queue
   */
  getQueueSize(): number {
    return this.operationQueue.size;
  }

  /**
   * Clear all pending retries
   */
  clearQueue(): void {
    // Clear all timeouts
    this.retryTimeouts.forEach((timeout) => clearTimeout(timeout));
    this.retryTimeouts.clear();
    this.operationQueue.clear();
  }

  /**
   * Get operation status for monitoring
   * @param operationId - The operation ID to check
   * @returns Operation if found, undefined otherwise
   */
  getOperationStatus(operationId: string): BroadcastOperation | undefined {
    return this.operationQueue.get(operationId);
  }
}
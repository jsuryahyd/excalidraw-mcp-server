/**
 * Excalidraw Canvas Component
 * Implements FR-034 to FR-041: Frontend canvas with real-time sync
 */

import { useState, useCallback, useRef } from 'react';
import { Excalidraw, exportToBlob, loadFromBlob } from '@excalidraw/excalidraw';
import { useWebSocket, type ConnectionStatus } from '../hooks/useWebSocket';
import './ExcalidrawCanvas.css';

// Type for Excalidraw API
type ExcalidrawImperativeAPI = any;

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

/**
 * Main Excalidraw canvas component with real-time synchronization
 */
export function ExcalidrawCanvas() {
  const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [retryStatus, setRetryStatus] = useState<string | null>(null);
  const isUpdatingFromServer = useRef(false);

  /**
   * Show temporary notification
   */
  const showNotification = useCallback((message: string, duration = 3000) => {
    setNotification(message);
    setTimeout(() => setNotification(null), duration);
  }, []);

  /**
   * Handle incoming WebSocket messages (FR-035)
   */
  const handleWebSocketMessage = useCallback((message: any) => {
    if (!excalidrawAPI) return;

    isUpdatingFromServer.current = true;

    try {
      switch (message.type) {
        case 'sync': {
          // Full sync from server (FR-023)
          const { elements } = message.data;
          console.log('Received full sync:', elements.length, 'elements');
          excalidrawAPI.updateScene({
            elements: elements || [],
          });
          showNotification('Canvas synchronized');
          break;
        }

        case 'element_created': {
          // New element created (FR-020)
          const { element } = message.data;
          console.log('Element created:', element.id);
          const currentElements = excalidrawAPI.getSceneElements();
          
          // Check if element already exists (avoid duplicates)
          if (!currentElements.find((e: any) => e.id === element.id)) {
            excalidrawAPI.updateScene({
              elements: [...currentElements, element],
            });
          }
          break;
        }

        case 'element_updated': {
          // Element updated (FR-021)
          const { element } = message.data;
          console.log('Element updated:', element.id);
          const currentElements = excalidrawAPI.getSceneElements();
          const updatedElements = currentElements.map((e: any) =>
            e.id === element.id ? element : e
          );
          
          // Check for conflicts (FR-041)
          const existingElement = currentElements.find((e: any) => e.id === element.id);
          if (existingElement && existingElement.version > element.version) {
            showNotification(`Conflict detected for element ${element.id}`, 5000);
          }
          
          excalidrawAPI.updateScene({
            elements: updatedElements,
          });
          break;
        }

        case 'element_deleted': {
          // Element deleted (FR-022)
          const { elementId } = message.data;
          console.log('Element deleted:', elementId);
          const currentElements = excalidrawAPI.getSceneElements();
          const filteredElements = currentElements.filter((e: any) => e.id !== elementId);
          excalidrawAPI.updateScene({
            elements: filteredElements,
          });
          break;
        }

        default:
          console.warn('Unknown message type:', message.type);
      }
    } finally {
      isUpdatingFromServer.current = false;
    }
  }, [excalidrawAPI, showNotification]);

  /**
   * WebSocket connection with auto-reconnect (FR-035, FR-039)
   */
  const { status, requestSync } = useWebSocket({
    url: WS_URL,
    onMessage: handleWebSocketMessage,
    onConnect: () => {
      console.log('Connected to server');
      showNotification('Connected to server');
      // Request full sync on connect
      setTimeout(() => requestSync(), 100);
    },
    onDisconnect: () => {
      console.log('Disconnected from server');
      showNotification('Disconnected from server', 5000);
    },
  });

  /**
   * Export diagram to file (FR-037)
   */
  const handleExport = useCallback(async () => {
    if (!excalidrawAPI) return;

    try {
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();

      const blob = await exportToBlob({
        elements,
        appState,
        files,
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `excalidraw-${Date.now()}.excalidraw`;
      link.click();
      URL.revokeObjectURL(url);

      showNotification('Diagram exported successfully');
    } catch (error) {
      console.error('Export error:', error);
      showNotification('Export failed', 5000);
    }
  }, [excalidrawAPI, showNotification]);

  /**
   * Import diagram from file (FR-037)
   */
  const handleImport = useCallback(() => {
    if (!excalidrawAPI) return;

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.excalidraw';
    
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;

      try {
        const { elements, appState } = await loadFromBlob(file, null, null);
        excalidrawAPI.updateScene({
          elements: elements || [],
          appState: appState || {},
        });
        showNotification('Diagram imported successfully');
      } catch (error) {
        console.error('Import error:', error);
        showNotification('Import failed', 5000);
      }
    };

    input.click();
  }, [excalidrawAPI, showNotification]);

  /**
   * Clear canvas (FR-038)
   */
  const handleClear = useCallback(() => {
    if (!excalidrawAPI) return;

    if (confirm('Are you sure you want to clear the canvas?')) {
      excalidrawAPI.updateScene({
        elements: [],
      });
      showNotification('Canvas cleared');
    }
  }, [excalidrawAPI, showNotification]);

  /**
   * Get status indicator color (FR-036)
   */
  const getStatusColor = (status: ConnectionStatus): string => {
    switch (status) {
      case 'connected':
        return '#10b981'; // green
      case 'reconnecting':
        return '#f59e0b'; // orange
      case 'disconnected':
        return '#ef4444'; // red
    }
  };

  /**
   * Get status text (FR-036)
   */
  const getStatusText = (status: ConnectionStatus): string => {
    switch (status) {
      case 'connected':
        return 'Connected';
      case 'reconnecting':
        return 'Reconnecting...';
      case 'disconnected':
        return 'Disconnected';
    }
  };

  return (
    <div className="excalidraw-container">
      {/* Connection Status Indicator (FR-036) */}
      <div className="status-bar">
        <div className="status-indicator">
          <div
            className="status-dot"
            style={{ backgroundColor: getStatusColor(status) }}
          />
          <span className="status-text">{getStatusText(status)}</span>
        </div>

        {/* Action Buttons (FR-037, FR-038) */}
        <div className="action-buttons">
          <button onClick={handleExport} disabled={!excalidrawAPI}>
            Export
          </button>
          <button onClick={handleImport} disabled={!excalidrawAPI}>
            Import
          </button>
          <button onClick={handleClear} disabled={!excalidrawAPI} className="danger">
            Clear
          </button>
        </div>
      </div>

      {/* Notifications (FR-040, FR-041) */}
      {notification && (
        <div className="notification">
          {notification}
        </div>
      )}

      {retryStatus && (
        <div className="retry-status">
          {retryStatus}
        </div>
      )}

      {/* Excalidraw Canvas (FR-034) */}
      <div className="excalidraw-wrapper">
        <Excalidraw
          excalidrawAPI={(api) => setExcalidrawAPI(api)}
          initialData={{
            elements: [],
            appState: {
              viewBackgroundColor: '#ffffff',
            },
          }}
        />
      </div>
    </div>
  );
}
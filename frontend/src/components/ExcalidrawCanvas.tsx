/**
 * Excalidraw Canvas Component
 * Implements FR-034 to FR-041: Frontend canvas with real-time sync
 * Now supports multiple sessions for concurrent AI agent work
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import { Excalidraw, exportToBlob, loadFromBlob } from '@excalidraw/excalidraw';
import { useWebSocket, type ConnectionStatus } from '../hooks/useWebSocket';
import { useSession } from '../contexts/SessionContext';
import './ExcalidrawCanvas.css';

// Type for Excalidraw API
type ExcalidrawImperativeAPI = any;

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:3000';

/**
 * Main Excalidraw canvas component with real-time synchronization
 * Supports session-based isolation for multiple concurrent diagrams
 */
export function ExcalidrawCanvas() {
  const { activeSessionId, getActiveSession } = useSession();
  const [excalidrawAPI, setExcalidrawAPI] = useState<ExcalidrawImperativeAPI | null>(null);
  const [notification, setNotification] = useState<string | null>(null);
  const [retryStatus, setRetryStatus] = useState<string | null>(null);
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showLoadDialog, setShowLoadDialog] = useState(false);
  const [diagramName, setDiagramName] = useState('');
  const [savedDiagrams, setSavedDiagrams] = useState<any[]>([]);
  const [currentDiagramId, setCurrentDiagramId] = useState<string | null>(null);
  const isUpdatingFromServer = useRef(false);

  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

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
   * WebSocket connection with session-specific room (FR-035, FR-039)
   */
  const sessionUrl = activeSessionId ? `${WS_URL}?session=${activeSessionId}` : WS_URL;
  
  const { status, requestSync, send } = useWebSocket({
    url: sessionUrl,
    onMessage: handleWebSocketMessage,
    onConnect: () => {
      console.log(`Connected to server (Session: ${activeSessionId})`);
      showNotification(`Connected to ${getActiveSession()?.name || 'session'}`);
      // Request full sync on connect
      setTimeout(() => requestSync(), 100);
    },
    onDisconnect: () => {
      console.log('Disconnected from server');
      showNotification('Disconnected from server', 5000);
    },
  });

  /**
   * Clear canvas when switching sessions
   */
  useEffect(() => {
    if (excalidrawAPI && activeSessionId) {
      console.log(`Switching to session: ${activeSessionId}`);
      // Clear the canvas for the new session
      excalidrawAPI.updateScene({
        elements: [],
      });
      // Request sync for the new session
      setTimeout(() => requestSync(), 100);
    }
  }, [activeSessionId, excalidrawAPI, requestSync]);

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
   * Save diagram to backend
   */
  const handleSave = useCallback(async () => {
    if (!excalidrawAPI) return;

    try {
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();

      const response = await fetch(`${API_URL}/api/diagrams/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: currentDiagramId,
          name: diagramName || `Diagram ${Date.now()}`,
          elements,
          appState,
        }),
      });

      if (!response.ok) throw new Error('Save failed');

      const result = await response.json();
      setCurrentDiagramId(result.metadata.id);
      setShowSaveDialog(false);
      setDiagramName('');
      showNotification('Diagram saved successfully');
    } catch (error) {
      console.error('Save error:', error);
      showNotification('Save failed', 5000);
    }
  }, [excalidrawAPI, currentDiagramId, diagramName, API_URL, showNotification]);

  /**
   * Load saved diagrams list
   */
  const loadDiagramsList = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/api/diagrams/list`);
      if (!response.ok) throw new Error('Failed to load diagrams');

      const result = await response.json();
      setSavedDiagrams(result.diagrams || []);
    } catch (error) {
      console.error('Load diagrams list error:', error);
      showNotification('Failed to load diagrams list', 5000);
    }
  }, [API_URL, showNotification]);

  /**
   * Load specific diagram
   */
  const handleLoad = useCallback(async (diagramId: string) => {
    if (!excalidrawAPI) return;

    try {
      const response = await fetch(`${API_URL}/api/diagrams/load/${diagramId}`);
      if (!response.ok) throw new Error('Load failed');

      const result = await response.json();
      const { elements, appState } = result.diagram;

      excalidrawAPI.updateScene({
        elements: elements || [],
        appState: appState || {},
      });

      setCurrentDiagramId(diagramId);
      setShowLoadDialog(false);
      showNotification('Diagram loaded successfully');
    } catch (error) {
      console.error('Load error:', error);
      showNotification('Load failed', 5000);
    }
  }, [excalidrawAPI, API_URL, showNotification]);

  /**
   * Delete diagram
   */
  const handleDelete = useCallback(async (diagramId: string) => {
    if (!confirm('Are you sure you want to delete this diagram?')) return;

    try {
      const response = await fetch(`${API_URL}/api/diagrams/delete/${diagramId}`, {
        method: 'DELETE',
      });

      if (!response.ok) throw new Error('Delete failed');

      showNotification('Diagram deleted successfully');
      loadDiagramsList();
    } catch (error) {
      console.error('Delete error:', error);
      showNotification('Delete failed', 5000);
    }
  }, [API_URL, showNotification, loadDiagramsList]);

  /**
   * Open save dialog
   */
  const openSaveDialog = useCallback(() => {
    setShowSaveDialog(true);
  }, []);

  /**
   * Open load dialog
   */
  const openLoadDialog = useCallback(() => {
    setShowLoadDialog(true);
    loadDiagramsList();
  }, [loadDiagramsList]);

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
          {getActiveSession() && (
            <span className="session-name-badge">
              {getActiveSession()?.name}
            </span>
          )}
        </div>

        {/* Action Buttons (FR-037, FR-038) */}
        <div className="action-buttons">
          <button onClick={openSaveDialog} disabled={!excalidrawAPI} title="Save current session">
            💾 Save Session
          </button>
          <button onClick={openLoadDialog} disabled={!excalidrawAPI} title="Load into current session">
            📂 Load
          </button>
          <button onClick={handleExport} disabled={!excalidrawAPI} title="Export current session">
            📤 Export
          </button>
          <button onClick={handleImport} disabled={!excalidrawAPI} title="Import into current session">
            📥 Import
          </button>
          <button onClick={handleClear} disabled={!excalidrawAPI} className="danger" title="Clear current session">
            🗑️ Clear Session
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

      {/* Save Dialog */}
      {showSaveDialog && (
        <div className="dialog-overlay" onClick={() => setShowSaveDialog(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h2>Save Diagram</h2>
            <input
              type="text"
              placeholder="Enter diagram name"
              value={diagramName}
              onChange={(e) => setDiagramName(e.target.value)}
              autoFocus
            />
            <div className="dialog-buttons">
              <button onClick={handleSave}>Save</button>
              <button onClick={() => setShowSaveDialog(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Load Dialog */}
      {showLoadDialog && (
        <div className="dialog-overlay" onClick={() => setShowLoadDialog(false)}>
          <div className="dialog" onClick={(e) => e.stopPropagation()}>
            <h2>Load Diagram</h2>
            <div className="diagrams-list">
              {savedDiagrams.length === 0 ? (
                <p>No saved diagrams</p>
              ) : (
                savedDiagrams.map((diagram) => (
                  <div key={diagram.id} className="diagram-item">
                    <div className="diagram-info">
                      <strong>{diagram.name}</strong>
                      <span className="diagram-meta">
                        {diagram.elementCount} elements • {new Date(diagram.updatedAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="diagram-actions">
                      <button onClick={() => handleLoad(diagram.id)}>Load</button>
                      <button onClick={() => handleDelete(diagram.id)} className="danger">
                        Delete
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="dialog-buttons">
              <button onClick={() => setShowLoadDialog(false)}>Close</button>
            </div>
          </div>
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
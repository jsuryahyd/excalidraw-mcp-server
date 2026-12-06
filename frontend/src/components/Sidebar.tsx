/**
 * Sidebar component for managing multiple diagram sessions
 */

import { useState } from 'react';
import { useSession } from '../contexts/SessionContext';
import './Sidebar.css';

export function Sidebar() {
  const {
    sessions,
    activeSessionId,
    createSession,
    deleteSession,
    setActiveSession,
    renameSession,
  } = useSession();

  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [isCollapsed, setIsCollapsed] = useState(false);

  /**
   * Handle creating a new session
   */
  const handleCreateSession = () => {
    const newSession = createSession();
    setActiveSession(newSession.id);
  };

  /**
   * Handle deleting a session
   */
  const handleDeleteSession = (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (sessions.length === 1) {
      alert('Cannot delete the last session');
      return;
    }
    if (confirm('Are you sure you want to delete this session?')) {
      deleteSession(sessionId);
    }
  };

  /**
   * Start editing a session name
   */
  const startEditing = (sessionId: string, currentName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(sessionId);
    setEditingName(currentName);
  };

  /**
   * Save the edited session name
   */
  const saveEdit = () => {
    if (editingSessionId && editingName.trim()) {
      renameSession(editingSessionId, editingName.trim());
    }
    setEditingSessionId(null);
    setEditingName('');
  };

  /**
   * Cancel editing
   */
  const cancelEdit = () => {
    setEditingSessionId(null);
    setEditingName('');
  };

  /**
   * Handle key press in edit input
   */
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      saveEdit();
    } else if (e.key === 'Escape') {
      cancelEdit();
    }
  };

  /**
   * Format date for display
   */
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleDateString();
  };

  return (
    <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
      <div className="sidebar-header">
        <h2>Sessions</h2>
        <button
          className="collapse-btn"
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Expand' : 'Collapse'}
        >
          {isCollapsed ? '→' : '←'}
        </button>
      </div>

      {!isCollapsed && (
        <>
          <button className="new-session-btn" onClick={handleCreateSession}>
            + New Session
          </button>

          <div className="sessions-list">
            {sessions.map((session) => (
              <div
                key={session.id}
                className={`session-item ${session.id === activeSessionId ? 'active' : ''}`}
                onClick={() => setActiveSession(session.id)}
              >
                {editingSessionId === session.id ? (
                  <div className="session-edit" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="text"
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      onKeyDown={handleKeyPress}
                      onBlur={saveEdit}
                      autoFocus
                    />
                  </div>
                ) : (
                  <>
                    <div className="session-info">
                      <div className="session-name">{session.name}</div>
                      <div className="session-meta">
                        {formatDate(session.lastModified)}
                      </div>
                    </div>
                    <div className="session-actions">
                      <button
                        className="edit-btn"
                        onClick={(e) => startEditing(session.id, session.name, e)}
                        title="Rename"
                      >
                        ✏️
                      </button>
                      <button
                        className="delete-btn"
                        onClick={(e) => handleDeleteSession(session.id, e)}
                        title="Delete"
                        disabled={sessions.length === 1}
                      >
                        🗑️
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="sidebar-footer">
            <div className="session-count">
              {sessions.length} session{sessions.length !== 1 ? 's' : ''}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
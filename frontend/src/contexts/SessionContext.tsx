/**
 * Session Context for managing multiple diagram sessions
 * Allows multiple AI agents to work on different diagrams simultaneously
 */

import { createContext, useContext, useState, useCallback } from 'react';
import type { ReactNode } from 'react';

export interface Session {
  id: string;
  name: string;
  createdAt: string;
  lastModified: string;
  isActive: boolean;
}

interface SessionContextType {
  sessions: Session[];
  activeSessionId: string | null;
  createSession: (name?: string) => Session;
  deleteSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string) => void;
  renameSession: (sessionId: string, newName: string) => void;
  getActiveSession: () => Session | null;
}

const SessionContext = createContext<SessionContextType | undefined>(undefined);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [sessions, setSessions] = useState<Session[]>(() => {
    // Initialize with a default session
    const defaultSession: Session = {
      id: `session_${Date.now()}`,
      name: 'Session 1',
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString(),
      isActive: true,
    };
    return [defaultSession];
  });

  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    sessions[0]?.id || null
  );

  /**
   * Create a new session
   */
  const createSession = useCallback((name?: string): Session => {
    const sessionNumber = sessions.length + 1;
    const newSession: Session = {
      id: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      name: name || `Session ${sessionNumber}`,
      createdAt: new Date().toISOString(),
      lastModified: new Date().toISOString(),
      isActive: false,
    };

    setSessions((prev) => [...prev, newSession]);
    return newSession;
  }, [sessions.length]);

  /**
   * Delete a session
   */
  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== sessionId);
      
      // If we deleted the active session, switch to the first available
      if (sessionId === activeSessionId && filtered.length > 0) {
        setActiveSessionId(filtered[0].id);
      } else if (filtered.length === 0) {
        // Create a new default session if all were deleted
        const defaultSession: Session = {
          id: `session_${Date.now()}`,
          name: 'Session 1',
          createdAt: new Date().toISOString(),
          lastModified: new Date().toISOString(),
          isActive: true,
        };
        setActiveSessionId(defaultSession.id);
        return [defaultSession];
      }
      
      return filtered;
    });
  }, [activeSessionId]);

  /**
   * Set the active session
   */
  const setActiveSession = useCallback((sessionId: string) => {
    setSessions((prev) =>
      prev.map((s) => ({
        ...s,
        isActive: s.id === sessionId,
        lastModified: s.id === sessionId ? new Date().toISOString() : s.lastModified,
      }))
    );
    setActiveSessionId(sessionId);
  }, []);

  /**
   * Rename a session
   */
  const renameSession = useCallback((sessionId: string, newName: string) => {
    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, name: newName, lastModified: new Date().toISOString() }
          : s
      )
    );
  }, []);

  /**
   * Get the currently active session
   */
  const getActiveSession = useCallback((): Session | null => {
    return sessions.find((s) => s.id === activeSessionId) || null;
  }, [sessions, activeSessionId]);

  return (
    <SessionContext.Provider
      value={{
        sessions,
        activeSessionId,
        createSession,
        deleteSession,
        setActiveSession,
        renameSession,
        getActiveSession,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

/**
 * Hook to use session context
 */
export function useSession() {
  const context = useContext(SessionContext);
  if (!context) {
    throw new Error('useSession must be used within a SessionProvider');
  }
  return context;
}
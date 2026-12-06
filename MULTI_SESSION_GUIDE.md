# Multi-Session Guide

## Overview

The Excalidraw MCP Server now supports **multiple concurrent sessions**, allowing multiple AI agents to work on different diagrams simultaneously without interfering with each other.

## Features

### 1. Session Management
- **Create Multiple Sessions**: Click "+ New Session" to create a new isolated drawing session
- **Switch Between Sessions**: Click on any session in the sidebar to switch to it
- **Rename Sessions**: Click the edit (✏️) button to rename a session
- **Delete Sessions**: Click the delete (🗑️) button to remove a session (minimum 1 session required)

### 2. Session Isolation
- Each session maintains its own:
  - Canvas elements (shapes, text, arrows, etc.)
  - WebSocket connection with session-specific room
  - Drawing state independent of other sessions

### 3. Real-Time Synchronization
- Each session has its own WebSocket room identified by session ID
- Multiple AI agents can connect to different sessions simultaneously
- Changes in one session don't affect other sessions

## Architecture

### Frontend Components

#### SessionContext (`frontend/src/contexts/SessionContext.tsx`)
- Manages session state across the application
- Provides hooks for creating, deleting, and switching sessions
- Tracks active session and session metadata

#### Sidebar (`frontend/src/components/Sidebar.tsx`)
- Displays list of all sessions
- Provides UI for session management (create, rename, delete, switch)
- Shows session metadata (last modified time)
- Collapsible for more canvas space

#### ExcalidrawCanvas (`frontend/src/components/ExcalidrawCanvas.tsx`)
- Updated to use session context
- Connects to session-specific WebSocket rooms
- Clears canvas when switching sessions
- Requests sync for new session on switch

### Backend Updates

#### Server (`src/server.ts`)
- WebSocket server now supports session-based rooms
- Tracks clients by session ID via query parameter
- Isolates broadcasts to specific sessions
- Format: `ws://localhost:3000?session=<session_id>`

## Usage

### For Users

1. **Start the servers**:
   ```bash
   # Terminal 1: Backend
   npm run dev
   
   # Terminal 2: Frontend
   cd frontend
   npm run dev
   ```

2. **Access the application**:
   - Open http://localhost:5173 in your browser
   - You'll see a sidebar on the left with "Session 1" by default

3. **Create new sessions**:
   - Click "+ New Session" button
   - Each new session gets a unique ID and name
   - Switch between sessions by clicking on them

4. **Work with multiple AI agents**:
   - Each AI agent can connect to a different session
   - Use the session ID in MCP tool calls to target specific sessions
   - Example: `createRectangle` with session context

### For AI Agents (MCP Integration)

When using MCP tools, you can specify the session to work with:

```typescript
// Connect to specific session via WebSocket
const sessionId = "session_1234567890_abc";
const ws = new WebSocket(`ws://localhost:3000?session=${sessionId}`);

// All operations in this connection will be isolated to this session
```

## Session Lifecycle

1. **Creation**: 
   - User clicks "+ New Session" or app initializes with default session
   - Unique session ID generated: `session_<timestamp>_<random>`
   - Session added to context and sidebar

2. **Active State**:
   - Only one session is active at a time
   - Active session shown with blue highlight in sidebar
   - Canvas displays elements from active session only

3. **Switching**:
   - Click different session in sidebar
   - Canvas clears and loads new session's elements
   - WebSocket reconnects to new session room

4. **Deletion**:
   - Click delete button (🗑️) on session
   - Confirmation dialog appears
   - If active session deleted, switches to first available session
   - Cannot delete last remaining session

## Technical Details

### Session ID Format
```
session_<timestamp>_<random_string>
Example: session_1699520000000_a1b2c3d4e
```

### WebSocket Connection
```
URL: ws://localhost:3000?session=<session_id>
Protocol: WebSocket with JSON messages
Message Types:
  - sync: Full state synchronization
  - element_created: New element added
  - element_updated: Element modified
  - element_deleted: Element removed
  - sync_request: Request full sync
```

### State Management
- **Frontend**: React Context API for session state
- **Backend**: Map of session IDs to WebSocket client sets
- **Persistence**: Each session can be saved/loaded independently

## Benefits

1. **Concurrent Work**: Multiple AI agents can work simultaneously without conflicts
2. **Isolation**: Changes in one session don't affect others
3. **Organization**: Easy to manage multiple diagrams/projects
4. **Scalability**: Add as many sessions as needed
5. **User Control**: Full control over session lifecycle

## Future Enhancements

Potential improvements for future versions:

1. **Session Persistence**: Save session state to database
2. **Session Sharing**: Share session URLs with other users
3. **Session Templates**: Create sessions from templates
4. **Session History**: Track changes within each session
5. **Session Collaboration**: Multiple users in same session
6. **Session Export**: Export individual sessions
7. **Session Search**: Search across all sessions

## Troubleshooting

### Sessions not switching
- Check browser console for errors
- Verify WebSocket connection status
- Ensure backend server is running

### Elements appearing in wrong session
- Clear browser cache and reload
- Check session ID in WebSocket URL
- Verify backend session isolation logic

### Sidebar not showing
- Check if sidebar is collapsed (click → button)
- Verify SessionProvider wraps App component
- Check browser console for React errors

## API Reference

### SessionContext Methods

```typescript
interface SessionContextType {
  sessions: Session[];
  activeSessionId: string | null;
  createSession: (name?: string) => Session;
  deleteSession: (sessionId: string) => void;
  setActiveSession: (sessionId: string) => void;
  renameSession: (sessionId: string, newName: string) => void;
  getActiveSession: () => Session | null;
}
```

### Session Object

```typescript
interface Session {
  id: string;              // Unique session identifier
  name: string;            // Display name
  createdAt: string;       // ISO timestamp
  lastModified: string;    // ISO timestamp
  isActive: boolean;       // Currently active flag
}
```

## Examples

### Creating a Session Programmatically

```typescript
import { useSession } from './contexts/SessionContext';

function MyComponent() {
  const { createSession, setActiveSession } = useSession();
  
  const handleNewSession = () => {
    const newSession = createSession('My Custom Session');
    setActiveSession(newSession.id);
  };
  
  return <button onClick={handleNewSession}>New Session</button>;
}
```

### Connecting to Specific Session

```typescript
const sessionId = 'session_1699520000000_abc';
const ws = new WebSocket(`ws://localhost:3000?session=${sessionId}`);

ws.onopen = () => {
  console.log(`Connected to session: ${sessionId}`);
  // Request initial sync
  ws.send(JSON.stringify({ type: 'sync_request' }));
};
```

## Conclusion

The multi-session feature enables true concurrent collaboration and organization for the Excalidraw MCP Server. Each session operates independently, allowing multiple AI agents or users to work simultaneously without interference.
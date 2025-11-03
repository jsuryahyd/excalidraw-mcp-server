# Phase 3 Implementation: Persistence & Data Management

## Overview

Phase 3 adds persistent storage capabilities to the Excalidraw MCP Server, allowing diagrams to be saved, loaded, and managed across server restarts. This phase implements SQLite-based metadata storage and JSON file storage for diagram data.

## Implemented Features

### 1. Database Layer (FR-027, FR-028)

**Files Created:**
- [`src/database/Database.ts`](src/database/Database.ts:1) - DatabaseManager class with SQLite integration

**Key Components:**
- **DatabaseManager**: Manages SQLite database operations
  - Schema for diagram metadata (id, name, timestamps, element count, file path)
  - Schema for user style preferences
  - Automatic directory creation
  - WAL mode for better concurrency
  - Transaction support for atomic operations

**Database Schema:**
```sql
-- Diagrams table
CREATE TABLE diagrams (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  elementCount INTEGER NOT NULL DEFAULT 0,
  filePath TEXT NOT NULL UNIQUE
);

-- User preferences table
CREATE TABLE user_preferences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  userId TEXT NOT NULL,
  profileName TEXT NOT NULL,
  strokeColor TEXT NOT NULL DEFAULT '#000000',
  backgroundColor TEXT NOT NULL DEFAULT 'transparent',
  fillStyle TEXT NOT NULL DEFAULT 'solid',
  strokeWidth INTEGER NOT NULL DEFAULT 2,
  strokeStyle TEXT NOT NULL DEFAULT 'solid',
  roughness INTEGER NOT NULL DEFAULT 1,
  opacity INTEGER NOT NULL DEFAULT 100,
  fontFamily TEXT NOT NULL DEFAULT 'Virgil',
  fontSize INTEGER NOT NULL DEFAULT 20,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL,
  UNIQUE(userId, profileName)
);
```

### 2. Persistence Service (FR-027 through FR-033)

**Files Created:**
- [`src/persistence/PersistenceService.ts`](src/persistence/PersistenceService.ts:1) - Service for diagram persistence operations

**Key Features:**
- **saveDiagram** (FR-027, FR-028): Save diagrams to `.excalidraw` JSON files and metadata to database
- **loadDiagram** (FR-029): Load diagrams from storage
- **listDiagrams** (FR-032): List all saved diagrams with metadata
- **deleteDiagram**: Delete diagrams from both file system and database
- **exportDiagram** (FR-030): Export in standard Excalidraw format
- **importDiagram** (FR-031): Import standard Excalidraw files
- **Atomic operations**: Both file and database operations succeed or fail together

**Diagram Storage Format:**
```json
{
  "type": "excalidraw",
  "version": 2,
  "source": "excalidraw-mcp-server",
  "elements": [...],
  "appState": {...},
  "files": {...}
}
```

### 3. MCP Tools for Persistence

**Updated Files:**
- [`src/mcp/tools.ts`](src/mcp/tools.ts:1) - Added persistence-related MCP tools
- [`src/mcp/mcpServer.ts`](src/mcp/mcpServer.ts:1) - Integrated persistence service

**New MCP Tools:**
1. **saveDiagram**: Save current diagram state
   ```typescript
   {
     id?: string,      // Optional, generated if not provided
     name: string      // Required diagram name
   }
   ```

2. **loadDiagram**: Load a saved diagram
   ```typescript
   {
     id: string        // Required diagram ID
   }
   ```

3. **listDiagrams**: List all saved diagrams
   ```typescript
   {}                  // No parameters
   ```

4. **deleteDiagram**: Delete a saved diagram
   ```typescript
   {
     id: string        // Required diagram ID
   }
   ```

5. **exportDiagram**: Export diagram in Excalidraw format
   ```typescript
   {
     id: string        // Required diagram ID
   }
   ```

6. **importDiagram**: Import Excalidraw JSON file
   ```typescript
   {
     name: string,     // Required diagram name
     data: string      // Required Excalidraw JSON data
   }
   ```

### 4. Auto-Save Functionality

**Updated Files:**
- [`src/store/DiagramStore.ts`](src/store/DiagramStore.ts:1) - Added auto-save support
- [`src/index.ts`](src/index.ts:1) - Configured auto-save from environment

**Features:**
- Configurable auto-save interval (default: 30 seconds)
- Dirty flag tracking for changes
- Current diagram tracking
- Automatic cleanup on shutdown

**Configuration:**
```bash
AUTO_SAVE_ENABLED=true
AUTO_SAVE_INTERVAL=30000  # milliseconds
```

### 5. REST API Endpoints

**Updated Files:**
- [`src/server.ts`](src/server.ts:1) - Added REST API endpoints for diagram management

**New Endpoints:**

1. **POST /api/diagrams/save**
   - Save or update a diagram
   - Request body: `{ id?, name, elements, appState? }`
   - Response: `{ success, metadata }`

2. **GET /api/diagrams/load/:id**
   - Load a specific diagram
   - Response: `{ success, diagram }`

3. **GET /api/diagrams/list**
   - List all saved diagrams
   - Response: `{ success, diagrams, count }`

4. **DELETE /api/diagrams/delete/:id**
   - Delete a diagram
   - Response: `{ success, message }`

### 6. Frontend Integration

**Updated Files:**
- [`frontend/src/components/ExcalidrawCanvas.tsx`](frontend/src/components/ExcalidrawCanvas.tsx:1) - Added save/load UI
- [`frontend/src/components/ExcalidrawCanvas.css`](frontend/src/components/ExcalidrawCanvas.css:1) - Added dialog styles

**New UI Features:**
- **Save Button**: Opens dialog to save current diagram
- **Load Button**: Opens dialog to browse and load saved diagrams
- **Save Dialog**: Input field for diagram name
- **Load Dialog**: List of saved diagrams with metadata
  - Shows diagram name, element count, and last updated time
  - Load and Delete buttons for each diagram
- **Responsive Design**: Modal dialogs with overlay
- **Error Handling**: User-friendly error messages

### 7. Configuration

**Files Created:**
- [`.env.example`](.env.example:1) - Example environment configuration

**Configuration Options:**
```bash
# Server Configuration
PORT=3000
HOST=localhost

# Database Configuration (FR-051)
DATA_DIR=./data
DB_PATH=./data/diagrams.db

# Auto-save Configuration
AUTO_SAVE_ENABLED=false
AUTO_SAVE_INTERVAL=30000

# WebSocket Configuration
WS_HEARTBEAT_INTERVAL=30000
WS_MAX_RETRIES=3
WS_RETRY_DELAY=1000
```

### 8. Testing

**Files Created:**
- [`tests/PersistenceService.test.ts`](tests/PersistenceService.test.ts:1) - Comprehensive integration tests

**Test Coverage:**
- ✅ Save diagram to disk and database
- ✅ Update existing diagrams
- ✅ Load saved diagrams
- ✅ List all diagrams
- ✅ Delete diagrams
- ✅ Export in Excalidraw format
- ✅ Import Excalidraw files
- ✅ Validate imported data
- ✅ Atomic operations (rollback on failure)
- ✅ Error handling for non-existent diagrams

**Test Results:**
```
Test Suites: 1 passed, 1 total
Tests:       13 passed, 13 total
```

## Architecture

### Data Flow

```
┌─────────────────┐
│   Frontend UI   │
│  (Save/Load)    │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  REST API       │
│  Endpoints      │
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│  Persistence    │
│  Service        │
└────┬────────┬───┘
     │        │
     ▼        ▼
┌─────────┐ ┌──────────┐
│ SQLite  │ │   JSON   │
│Database │ │  Files   │
└─────────┘ └──────────┘
```

### Directory Structure

```
data/
├── diagrams.db              # SQLite database
└── diagrams/                # Diagram JSON files
    ├── diagram_123.excalidraw
    ├── diagram_456.excalidraw
    └── ...
```

## Functional Requirements Implemented

- ✅ **FR-027**: Save diagram elements to `.excalidraw` JSON files
- ✅ **FR-028**: Store diagram metadata in SQLite database
- ✅ **FR-029**: Load diagrams by ID
- ✅ **FR-030**: Export diagrams in standard Excalidraw format
- ✅ **FR-031**: Import standard Excalidraw JSON files
- ✅ **FR-032**: List all saved diagrams with metadata
- ✅ **FR-033**: Validate imported diagram data
- ✅ **FR-051**: Use environment variables for configuration

## Usage Examples

### Using MCP Tools

```typescript
// Save current diagram
await mcpClient.callTool('saveDiagram', {
  name: 'My Architecture Diagram'
});

// Load a diagram
await mcpClient.callTool('loadDiagram', {
  id: 'diagram_123'
});

// List all diagrams
const result = await mcpClient.callTool('listDiagrams', {});

// Export diagram
const exportData = await mcpClient.callTool('exportDiagram', {
  id: 'diagram_123'
});

// Import diagram
await mcpClient.callTool('importDiagram', {
  name: 'Imported Diagram',
  data: excalidrawJsonString
});
```

### Using REST API

```bash
# Save diagram
curl -X POST http://localhost:3000/api/diagrams/save \
  -H "Content-Type: application/json" \
  -d '{"name":"My Diagram","elements":[...]}'

# Load diagram
curl http://localhost:3000/api/diagrams/load/diagram_123

# List diagrams
curl http://localhost:3000/api/diagrams/list

# Delete diagram
curl -X DELETE http://localhost:3000/api/diagrams/delete/diagram_123
```

### Using Frontend UI

1. **Save Diagram:**
   - Click "Save" button in toolbar
   - Enter diagram name in dialog
   - Click "Save" to persist

2. **Load Diagram:**
   - Click "Load" button in toolbar
   - Browse saved diagrams in dialog
   - Click "Load" on desired diagram

3. **Delete Diagram:**
   - Click "Load" button
   - Click "Delete" on diagram to remove
   - Confirm deletion

## Dependencies Added

```json
{
  "dependencies": {
    "better-sqlite3": "^11.8.1"
  },
  "devDependencies": {
    "@types/better-sqlite3": "^7.6.12"
  }
}
```

## Git Commits

1. **feat: implement Phase 3 persistence layer with SQLite and auto-save**
   - Database schema and manager
   - Persistence service
   - MCP tools integration
   - Auto-save functionality
   - Environment configuration

2. **feat: add frontend save/load UI and backend API endpoints**
   - Save/Load dialogs
   - REST API endpoints
   - Dialog styling
   - Current diagram tracking

3. **test: add comprehensive persistence integration tests**
   - Database operations
   - Save/load/delete workflows
   - Import/export functionality
   - Error scenarios
   - Atomic operations

## Next Steps

Phase 3 is now complete. The system supports:
- ✅ Persistent diagram storage
- ✅ SQLite metadata management
- ✅ Auto-save functionality
- ✅ Import/Export compatibility with Excalidraw
- ✅ Frontend save/load UI
- ✅ REST API for diagram management
- ✅ Comprehensive testing

The server is ready for production use with full persistence capabilities!
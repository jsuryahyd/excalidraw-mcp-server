# Excalidraw MCP Server

A robust Model Context Protocol (MCP) server that enables AI agents to create high-quality Excalidraw diagrams programmatically.

## Features

### Phase 4 (Current) ✅
- ✅ Intelligent positioning system with overlap detection
- ✅ Position suggestion algorithm with direction preferences
- ✅ Element update and delete with optimistic locking
- ✅ User style preferences (save/load/apply)
- ✅ Multiple style profiles per user
- ✅ Bounding box queries for collision detection
- ✅ Configurable minimum spacing
- ✅ Comprehensive positioning tests

**📖 See [PHASE4_IMPLEMENTATION.md](./PHASE4_IMPLEMENTATION.md) for detailed Phase 4 documentation.**

### Phase 3 ✅
- ✅ SQLite database for diagram metadata
- ✅ JSON file storage for diagram data
- ✅ Save/Load/Delete diagram operations
- ✅ Import/Export Excalidraw format
- ✅ Auto-save functionality with configurable interval
- ✅ Frontend save/load UI with dialogs
- ✅ REST API endpoints for diagram management
- ✅ Atomic operations (file + database)
- ✅ Comprehensive integration tests

**📖 See [PHASE3_IMPLEMENTATION.md](./PHASE3_IMPLEMENTATION.md) for detailed Phase 3 documentation.**

### Phase 2 ✅
- ✅ Enhanced WebSocket broadcasting with <100ms latency
- ✅ Operation queue with retry logic and exponential backoff
- ✅ Full Excalidraw frontend canvas with React
- ✅ WebSocket client with auto-reconnect
- ✅ Connection status indicators
- ✅ Manual export/import/clear functionality
- ✅ Conflict detection and notifications
- ✅ Integration tests for broadcasting

**📖 See [PHASE2_IMPLEMENTATION.md](./PHASE2_IMPLEMENTATION.md) for detailed Phase 2 documentation.**

### Phase 1 ✅
- ✅ Core HTTP & WebSocket server
- ✅ MCP SDK integration with stdio transport
- ✅ Basic element creation tools (rectangle, text, ellipse, diamond, arrow, line)
- ✅ In-memory state management with versioning
- ✅ Optimistic locking for concurrent modifications
- ✅ Zod schema validation for all inputs
- ✅ Real-time WebSocket broadcasting
- ✅ Basic integration tests

## Installation

### Quick Start with MCP Clients

To use with Claude Desktop, Cursor, or other MCP clients:

**📖 See [MCP_CLIENT_SETUP.md](./MCP_CLIENT_SETUP.md) for detailed MCP client configuration.**

Quick example for Claude Desktop:

```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "npx",
      "args": ["excalidraw-mcp-server", "--mcp"]
    }
  }
}
```

### Prerequisites
- Node.js >= 18.0.0
- npm >= 9.0.0

### Install Dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd frontend
npm install
cd ..
```

### Build

```bash
# Build backend
npm run build

# Build frontend
cd frontend
npm run build
cd ..
```

## Usage

### Full Stack Development

1. **Start Backend Server** (Terminal 1):
```bash
npm run dev
# Server runs on http://localhost:3000
# WebSocket on ws://localhost:3000
```

2. **Start Frontend Dev Server** (Terminal 2):
```bash
cd frontend
npm run dev
# Frontend runs on http://localhost:5173
```

3. **Open Browser**: Navigate to `http://localhost:5173`

### Production Deployment

**📖 See [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md) for Docker and Kubernetes deployment.**

#### Standard Deployment

```bash
# Build both backend and frontend
npm run build
cd frontend && npm run build && cd ..

# Start production server
npm start
# Serves both API and frontend on http://localhost:3000
```

#### Docker Deployment

```bash
# Using Docker Compose (recommended)
docker-compose up -d

# Or build and run manually
docker build -t excalidraw-mcp-server .
docker run -d -p 3000:3000 -v excalidraw-data:/app/data excalidraw-mcp-server
```

### Running in MCP Mode

For use with MCP clients (Claude Desktop, Cursor, etc.):

```bash
npm run dev -- --mcp
```

This starts the server in stdio mode for MCP protocol communication.

## API Endpoints

### HTTP Endpoints

#### Health Check
```
GET /health
```

Returns server status and element count.

#### Get All Elements
```
GET /api/elements
```

Returns all diagram elements.

#### Get Single Element
```
GET /api/elements/:id
```

Returns a specific element by ID.

#### Clear Canvas
```
DELETE /api/elements
```

Removes all elements from the canvas.

#### Save Diagram
```
POST /api/diagrams/save
```

Save or update a diagram with metadata.

**Request Body:**
```json
{
  "id": "optional-diagram-id",
  "name": "My Diagram",
  "elements": [...],
  "appState": {...}
}
```

#### Load Diagram
```
GET /api/diagrams/load/:id
```

Load a specific diagram by ID.

#### List Diagrams
```
GET /api/diagrams/list
```

Get all saved diagrams with metadata.

#### Delete Diagram
```
DELETE /api/diagrams/delete/:id
```

Delete a saved diagram.

### WebSocket Events

The server broadcasts the following events to all connected clients:

- `sync`: Full state synchronization (sent on connection)
- `element_created`: New element added
- `element_updated`: Element modified
- `element_deleted`: Element removed

## MCP Tools

### createRectangle
Create a rectangle element on the canvas.

**Parameters:**
- `id` (string, required): Unique identifier
- `x` (number, required): X coordinate
- `y` (number, required): Y coordinate
- `width` (number, required): Width
- `height` (number, required): Height
- `strokeColor` (string, optional): Stroke color (hex)
- `backgroundColor` (string, optional): Background color (hex)
- `fillStyle` (string, optional): Fill style (hachure, cross-hatch, solid)
- `strokeWidth` (number, optional): Stroke width
- `strokeStyle` (string, optional): Stroke style (solid, dashed, dotted)

### createText
Create a text element on the canvas.

**Parameters:**
- `id` (string, required): Unique identifier
- `x` (number, required): X coordinate
- `y` (number, required): Y coordinate
- `text` (string, required): Text content
- `fontSize` (number, optional): Font size
- `fontFamily` (number, optional): Font family (1-4)
- `textAlign` (string, optional): Text alignment (left, center, right)

### getAllElements
Get all elements from the canvas.

**Parameters:** None

### saveDiagram
Save the current diagram to persistent storage.

**Parameters:**
- `id` (string, optional): Diagram ID (generated if not provided)
- `name` (string, required): Diagram name

### loadDiagram
Load a saved diagram from persistent storage.

**Parameters:**
- `id` (string, required): Diagram ID to load

### listDiagrams
List all saved diagrams with metadata.

**Parameters:** None

### deleteDiagram
Delete a saved diagram from persistent storage.

**Parameters:**
- `id` (string, required): Diagram ID to delete

### exportDiagram
Export a diagram in standard Excalidraw JSON format.

**Parameters:**
- `id` (string, required): Diagram ID to export

### importDiagram
Import a diagram from standard Excalidraw JSON format.

**Parameters:**
- `name` (string, required): Name for the imported diagram
- `data` (string, required): Excalidraw JSON data

### updateElement
Update an existing element with optimistic locking.

**Parameters:**
- `id` (string, required): Element ID to update
- `expectedVersion` (number, required): Expected version for optimistic locking
- `updates` (object, required): Partial element updates to apply

### deleteElement
Delete an element with optimistic locking.

**Parameters:**
- `id` (string, required): Element ID to delete
- `expectedVersion` (number, required): Expected version for optimistic locking

### getBoundingBoxes
Get bounding boxes for all elements on the canvas.

**Parameters:** None

### suggestPosition
Suggest optimal position for a new element that avoids overlaps.

**Parameters:**
- `width` (number, required): Width of the new element
- `height` (number, required): Height of the new element
- `minSpacing` (number, optional): Minimum spacing between elements (default: 20px)
- `preferredDirection` (string, optional): Preferred direction (right, below, left, above)
- `allowOverlap` (boolean, optional): Allow overlaps if no ideal space found (default: false)

### saveStylePreference
Save user drawing style preferences for consistent diagram styling.

**Parameters:**
- `userId` (string, optional): User ID (default: "default")
- `profileName` (string, required): Profile name (e.g., "professional", "casual")
- `strokeColor` (string, optional): Stroke color (hex)
- `backgroundColor` (string, optional): Background color (hex)
- `fillStyle` (string, optional): Fill style (hachure, cross-hatch, solid)
- `strokeWidth` (number, optional): Stroke width
- `strokeStyle` (string, optional): Stroke style (solid, dashed, dotted)
- `roughness` (number, optional): Roughness (0-2)
- `opacity` (number, optional): Opacity (0-100)
- `fontFamily` (string, optional): Font family
- `fontSize` (number, optional): Font size

### getStylePreferences
Get saved user style preferences.

**Parameters:**
- `userId` (string, optional): User ID (default: "default")
- `profileName` (string, optional): Profile name to retrieve (omit to get all profiles)

### applyStylePreference
Apply a saved style preference to element data.

**Parameters:**
- `userId` (string, optional): User ID (default: "default")
- `profileName` (string, required): Profile name to apply
- `elementData` (object, required): Element data to apply styles to

### deleteStylePreference
Delete a saved style preference.

**Parameters:**
- `userId` (string, optional): User ID (default: "default")
- `profileName` (string, required): Profile name to delete

## Development

### Run Tests
```bash
npm test
```

### Run Tests with Coverage
```bash
npm run test:coverage
```

### Lint Code
```bash
npm run lint
```

### Format Code
```bash
npm run format
```

## Architecture

### Core Components

- **DiagramStore**: In-memory storage with versioning and optimistic locking
- **MCP Server**: Handles MCP protocol communication via stdio
- **HTTP/WebSocket Server**: Provides REST API and real-time updates
- **Zod Schemas**: Input validation for all operations

### Element Versioning

All elements include a `version` field that increments with each update. This enables optimistic locking to prevent concurrent modification conflicts (FR-006, FR-007, FR-008).

### Batch Operations

Multiple elements can be created in a single operation. If any element in the batch is invalid, the entire batch is rejected (FR-005a).

## Configuration

Create a `.env` file based on `.env.example`:

```bash
# Server Configuration
PORT=3000
HOST=localhost

# Database Configuration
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

## Testing

The project includes integration tests for:
- Element creation and storage
- Version management and optimistic locking
- Batch operations with rollback
- Error handling and validation

## License

ISC

## Contributing

This project follows the specification in `specs/001-excalidraw-mcp-server/spec.md`.

## Roadmap

See `specs/001-excalidraw-mcp-server/plan.md` for the complete implementation plan.

### Completed Phases
- ✅ Phase 1: Core Server & MCP Foundation
- ✅ Phase 2: Real-time Synchronization & Frontend
- ✅ Phase 3: Persistence & Data Management
- ✅ Phase 4: Advanced Features & Quality of Life

### Upcoming Phases
- Phase 5: Deployment, testing & documentation
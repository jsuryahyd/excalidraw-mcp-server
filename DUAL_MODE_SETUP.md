# Running MCP Server + Frontend Simultaneously

This guide explains how to run both the MCP server (for AI agents) and the frontend (for visualization) at the same time.

## Architecture

```
┌─────────────────┐         ┌──────────────────┐
│   AI Agent      │         │   Human User     │
│ (Claude/Cursor) │         │   (Browser)      │
└────────┬────────┘         └────────┬─────────┘
         │                           │
         │ MCP Protocol              │ HTTP/WS
         │ (stdio)                   │
         ▼                           ▼
┌─────────────────┐         ┌──────────────────┐
│  MCP Server     │         │  HTTP/WS Server  │
│  (Port: stdio)  │         │  (Port: 3000)    │
└────────┬────────┘         └────────┬─────────┘
         │                           │
         └───────────┬───────────────┘
                     │
                     ▼
         ┌───────────────────────┐
         │  Shared Storage       │
         │  - SQLite Database    │
         │  - JSON Files         │
         │  (excalidraw-data/)   │
         └───────────────────────┘
```

## Setup Instructions

### Step 1: Start HTTP/WebSocket Server

In **Terminal 1**, start the backend server:

```bash
npm run dev
```

This starts the HTTP/WebSocket server on `http://localhost:3000`

### Step 2: Start Frontend Dev Server

In **Terminal 2**, start the frontend:

```bash
cd frontend
npm run dev
```

This starts the frontend on `http://localhost:5173`

### Step 3: Configure MCP Client

The MCP server runs **on-demand** when an AI agent connects to it. Configure your MCP client (Claude Desktop, Cursor, etc.) to use this server.

**For Claude Desktop** (`~/Library/Application Support/Claude/claude_desktop_config.json`):

```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": [
        "/home/surya/development/excalidraw-mcp-server/dist/index.js",
        "--mcp"
      ],
      "env": {
        "DATA_DIR": "/home/surya/development/excalidraw-mcp-server/excalidraw-data"
      }
    }
  }
}
```

**For Cursor** (`.cursor/mcp_settings.json`):

```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": [
        "/home/surya/development/excalidraw-mcp-server/dist/index.js",
        "--mcp"
      ],
      "env": {
        "DATA_DIR": "/home/surya/development/excalidraw-mcp-server/excalidraw-data"
      }
    }
  }
}
```

## Workflow

### 1. AI Agent Creates Diagram

The AI agent (via MCP) creates elements and saves the diagram:

```javascript
// AI creates elements
createRectangle({ id: "rect1", x: 100, y: 100, width: 200, height: 100 })
createText({ id: "text1", x: 150, y: 130, text: "Hello World" })

// AI saves the diagram
saveDiagram({ name: "My AI Diagram" })
```

### 2. Human Views in Browser

1. Open `http://localhost:5173` in your browser
2. Click "Load" button
3. Select "My AI Diagram" from the list
4. The diagram appears on the canvas!

### 3. Human Edits and Saves

1. Make changes in the browser
2. Click "Save" button
3. Changes are persisted to the database

### 4. AI Loads and Continues

The AI can load the updated diagram:

```javascript
// AI loads the diagram
loadDiagram({ id: "diagram_id_here" })

// AI adds more elements
createEllipse({ id: "circle1", x: 400, y: 200, width: 100, height: 100 })

// AI saves again
saveDiagram({ name: "My AI Diagram" })
```

## Key Points

1. **Shared Storage**: Both MCP and HTTP servers use the same `excalidraw-data/` directory
2. **Persistence Required**: Always use `saveDiagram()` to persist changes
3. **Manual Sync**: Refresh the browser or click "Load" to see AI changes
4. **Separate Processes**: MCP server runs when AI connects, HTTP server runs continuously

## Environment Variables

Make sure both servers use the same data directory:

```bash
# .env file
DATA_DIR=./excalidraw-data
DB_PATH=./excalidraw-data/diagrams.db
AUTO_SAVE_ENABLED=true
AUTO_SAVE_INTERVAL=30000
```

## Troubleshooting

### Issue: Changes not appearing

**Solution**: Make sure to save diagrams and reload in the browser.

### Issue: Database locked

**Solution**: SQLite allows multiple readers but only one writer. This is normal and handled automatically.

### Issue: MCP server not starting

**Solution**: Check that the path in MCP config points to the built `dist/index.js` file. Run `npm run build` first.

## Production Deployment

For production, you'd typically:

1. Run HTTP/WebSocket server as a service (PM2, systemd, Docker)
2. Configure MCP clients to connect to the production server
3. Use a reverse proxy (nginx) for HTTPS
4. Set up proper authentication and authorization

See [DOCKER_DEPLOYMENT.md](./DOCKER_DEPLOYMENT.md) for containerized deployment.
# MCP Client Setup Guide

This guide explains how to use the Excalidraw MCP Server with various MCP clients like Claude Desktop, Cursor IDE, and other MCP-compatible applications.

## Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- An MCP-compatible client (Claude Desktop, Cursor, etc.)

## Installation Methods

### Method 1: Using npm link (Recommended for Local Development)

Create a global symlink to use the local version:

```bash
# Navigate to the project directory
cd /path/to/excalidraw-mcp-server

# Install dependencies and build
npm install
npm run build

# Create global symlink
npm link

# Now you can use it globally
excalidraw-mcp-server --mcp
```

To unlink later:
```bash
npm unlink -g excalidraw-mcp-server
```

### Method 2: Direct Path in MCP Config

Use the absolute path to the built server in your MCP client configuration:

```bash
node /absolute/path/to/excalidraw-mcp-server/dist/index.js --mcp
```

### Method 3: Local Development Mode

For development and testing:

```bash
# In the project directory
npm install
npm run build

# Run in MCP mode
npm run dev -- --mcp
```

### Method 4: Using npx (After npm Publication)

**Note: This method will work once the package is published to npm registry.**

```bash
npx excalidraw-mcp-server --mcp
```

### Method 5: Global Installation (After npm Publication)

**Note: This method will work once the package is published to npm registry.**

```bash
npm install -g excalidraw-mcp-server
excalidraw-mcp-server --mcp
```

## MCP Client Configuration

### Claude Desktop

1. **Locate the Claude Desktop config file:**
   - macOS: `~/Library/Application Support/Claude/claude_desktop_config.json`
   - Windows: `%APPDATA%\Claude\claude_desktop_config.json`
   - Linux: `~/.config/Claude/claude_desktop_config.json`

2. **Choose one of the following configuration options:**

#### Option A: Using npm link (Recommended)

First, set up npm link:
```bash
cd /path/to/excalidraw-mcp-server
npm install && npm run build && npm link
```

Then add to `claude_desktop_config.json`:
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "excalidraw-mcp-server",
      "args": ["--mcp"],
      "env": {
        "DATA_DIR": "./excalidraw-data",
        "AUTO_SAVE_ENABLED": "true",
        "AUTO_SAVE_INTERVAL": "30000"
      },
      "stderr": "inherit"
    }
  }
}
```

**Note:** The `"stderr": "inherit"` option ensures error messages are visible in the MCP client logs.

#### Option B: Using Absolute Path

```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "node",
      "args": ["/absolute/path/to/excalidraw-mcp-server/dist/index.js", "--mcp"],
      "env": {
        "DATA_DIR": "./excalidraw-data",
        "AUTO_SAVE_ENABLED": "true",
        "AUTO_SAVE_INTERVAL": "30000"
      },
      "stderr": "inherit"
    }
  }
}
```

Replace `/absolute/path/to/excalidraw-mcp-server` with your actual path, for example:
- macOS/Linux: `/Users/yourname/projects/excalidraw-mcp-server`
- Windows: `C:\\Users\\yourname\\projects\\excalidraw-mcp-server`

#### Option C: Using npm run (Development)

```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "npm",
      "args": ["run", "dev", "--", "--mcp"],
      "cwd": "/absolute/path/to/excalidraw-mcp-server",
      "env": {
        "DATA_DIR": "./excalidraw-data",
        "AUTO_SAVE_ENABLED": "true"
      },
      "stderr": "inherit"
    }
  }
}
```

#### Option D: After npm Publication (Future)

Once published to npm:
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "npx",
      "args": ["excalidraw-mcp-server", "--mcp"],
      "env": {
        "DATA_DIR": "./excalidraw-data",
        "AUTO_SAVE_ENABLED": "true"
      },
      "stderr": "inherit"
    }
  }
}
```

3. **Restart Claude Desktop**

4. **Verify the connection:**
   - Open Claude Desktop
   - Look for the MCP server indicator
   - Try using an Excalidraw tool (e.g., "Create a rectangle")

### Cursor IDE

1. **Open Cursor Settings** (Cmd/Ctrl + ,)

2. **Navigate to MCP Servers section**

3. **Add new MCP server using one of these methods:**

**Using npm link:**
```
Name: Excalidraw
Command: excalidraw-mcp-server --mcp
```

**Using absolute path:**
```
Name: Excalidraw
Command: node /absolute/path/to/excalidraw-mcp-server/dist/index.js --mcp
```

4. **Configure environment variables** (optional):
   ```
   DATA_DIR=./excalidraw-data
   AUTO_SAVE_ENABLED=true
   AUTO_SAVE_INTERVAL=30000
   ```

5. **Restart Cursor**

### Other MCP Clients

For other MCP-compatible clients, use the stdio transport configuration with one of these approaches:

**Using npm link:**
```json
{
  "command": "excalidraw-mcp-server",
  "args": ["--mcp"],
  "transport": "stdio"
}
```

**Using absolute path:**
```json
{
  "command": "node",
  "args": ["/absolute/path/to/excalidraw-mcp-server/dist/index.js", "--mcp"],
  "transport": "stdio"
}
```

## Environment Variables

Configure the server behavior using environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `DATA_DIR` | Directory for storing data files | `./data` |
| `DB_PATH` | Path to SQLite database | `./data/diagrams.db` |
| `AUTO_SAVE_ENABLED` | Enable auto-save functionality | `false` |
| `AUTO_SAVE_INTERVAL` | Auto-save interval in milliseconds | `30000` (30s) |
| `LOG_LEVEL` | Logging level (error, warn, info, debug) | `info` |
| `PORT` | HTTP server port (non-MCP mode) | `3000` |
| `HOST` | HTTP server host (non-MCP mode) | `localhost` |

## Available MCP Tools

Once connected, your AI agent can use these tools:

### Element Creation
- `createRectangle` - Create rectangle elements
- `createEllipse` - Create ellipse elements
- `createDiamond` - Create diamond elements
- `createArrow` - Create arrow elements with bindings
- `createLine` - Create line elements
- `createText` - Create text elements
- `batchCreateElements` - Create multiple elements at once

### Element Management
- `getAllElements` - Get all elements from canvas
- `getElement` - Get specific element by ID
- `updateElement` - Update element with optimistic locking
- `deleteElement` - Delete element with optimistic locking
- `clearCanvas` - Clear all elements

### Intelligent Positioning
- `getBoundingBoxes` - Get bounding boxes for all elements
- `suggestPosition` - Get optimal position for new elements

### Diagram Persistence
- `saveDiagram` - Save diagram to persistent storage
- `loadDiagram` - Load saved diagram
- `listDiagrams` - List all saved diagrams
- `deleteDiagram` - Delete saved diagram
- `exportDiagram` - Export in Excalidraw format
- `importDiagram` - Import Excalidraw format

### Style Preferences
- `saveStylePreference` - Save user style preferences
- `getStylePreferences` - Get saved style preferences
- `applyStylePreference` - Apply style profile to elements
- `deleteStylePreference` - Delete style profile

## Usage Examples

### Example 1: Creating a Simple Diagram

Ask your AI agent:
```
Create a simple flowchart with three rectangles connected by arrows
```

The AI will use:
1. `createRectangle` to create boxes
2. `suggestPosition` to position them nicely
3. `createArrow` to connect them
4. `saveDiagram` to save the result

### Example 2: Using Style Preferences

```
Save a professional style preference with blue colors and solid fills, 
then create a diagram using that style
```

The AI will:
1. `saveStylePreference` with your specifications
2. `applyStylePreference` to element data
3. Create elements with the applied styles

### Example 3: Loading and Modifying

```
Load the diagram named "Architecture" and add a new component to the right
```

The AI will:
1. `listDiagrams` to find the diagram
2. `loadDiagram` to load it
3. `getBoundingBoxes` to understand layout
4. `suggestPosition` to find optimal placement
5. Create new elements at suggested position
6. `saveDiagram` to update

## Troubleshooting

### Viewing Log Files

The MCP server writes detailed logs to help diagnose connection and runtime issues:

**Log file locations:**
- Startup log: `./data/logs/mcp-startup.log` (or `$DATA_DIR/logs/mcp-startup.log`) - **Check this first for startup failures**
- Main log: `./data/logs/mcp-server.log` (or `$DATA_DIR/logs/mcp-server.log`)
- Error log: `./data/logs/mcp-error.log` (or `$DATA_DIR/logs/mcp-error.log`)

**Important:** The `mcp-startup.log` file is created immediately when the server starts, even before the main logger initializes. This is the most reliable place to check for startup failures.

**To view logs in real-time:**
```bash
# View startup log (check this first for failures)
cat ./data/logs/mcp-startup.log

# View main log
tail -f ./data/logs/mcp-server.log

# View error log only
tail -f ./data/logs/mcp-error.log

# View last 100 lines
tail -n 100 ./data/logs/mcp-server.log

# View all startup attempts
cat ./data/logs/mcp-startup.log | grep "Starting"
```

**Log rotation:**
- Logs automatically rotate when they reach 10MB
- Up to 5 historical log files are kept
- Older logs are automatically deleted

**Adjusting log level:**
Set the `LOG_LEVEL` environment variable in your MCP client config:
```json
{
  "mcpServers": {
    "excalidraw": {
      "command": "excalidraw-mcp-server",
      "args": ["--mcp"],
      "env": {
        "LOG_LEVEL": "debug"
      },
      "stderr": "inherit"
    }
  }
}
```

Available log levels: `error`, `warn`, `info`, `debug`

**Note:** Always include `"stderr": "inherit"` in your config to see error messages in your MCP client's logs.

### Server Not Connecting

1. **Check the startup log file first (most important):**
   ```bash
   cat ./data/logs/mcp-startup.log
   ```
   This file is created immediately and will show you exactly where the startup failed.

2. **Check the error log:**
   ```bash
   cat ./data/logs/mcp-error.log
   ```

3. **Check Node.js version:**
   ```bash
   node --version  # Should be >= 18.0.0
   ```

4. **Verify the build:**
   ```bash
   cd /path/to/excalidraw-mcp-server
   npm run build
   ls dist/index.js  # Should exist
   ```

5. **Test the server directly:**
   ```bash
   node dist/index.js --mcp
   # Should start without errors
   # Check logs at ./data/logs/mcp-server.log
   ```

6. **Check MCP client logs:**
   - Claude Desktop: Check console logs
   - Cursor: Check MCP server status in settings

### npm link Issues

If `npm link` doesn't work:

```bash
# Unlink first
npm unlink -g excalidraw-mcp-server

# Clean and rebuild
rm -rf node_modules dist
npm install
npm run build

# Try linking again
npm link
```

### Permission Issues

If you encounter permission errors:

```bash
# On Unix-like systems
chmod +x dist/index.js

# Or use sudo for global operations
sudo npm link
```

### Path Issues on Windows

On Windows, use double backslashes in paths:

```json
{
  "command": "node",
  "args": ["C:\\Users\\YourName\\excalidraw-mcp-server\\dist\\index.js", "--mcp"]
}
```

### Data Directory Issues

Ensure the data directory is writable:

```bash
mkdir -p ./excalidraw-data
chmod 755 ./excalidraw-data
```

### Database Locked Errors

If you see "database is locked" errors in the logs:

1. Check the error log: `cat ./data/logs/mcp-error.log`
2. Close all instances of the server
3. Delete the database file: `rm ./data/diagrams.db`
4. Restart the server (it will recreate the database)

### MCP Server Disconnecting on Startup

If the server disconnects immediately after starting:

1. **Check startup log first (most important):**
   ```bash
   cat ./data/logs/mcp-startup.log
   ```
   This file contains detailed information about:
   - Node.js version and platform
   - Working directory and arguments
   - Environment variables
   - Exact point of failure with stack traces

2. **Check error logs:**
   ```bash
   cat ./data/logs/mcp-error.log
   ```

3. **Look for common issues in the startup log:**
   - Missing dependencies: Run `npm install`
   - Build errors: Run `npm run build`
   - Permission issues: Check file permissions on data directory
   - TypeScript compilation errors
   - Missing `.js` extensions in imports

4. **Enable stderr in MCP client config:**
   Make sure your config includes `"stderr": "inherit"`:
   ```json
   {
     "mcpServers": {
       "excalidraw": {
         "command": "excalidraw-mcp-server",
         "args": ["--mcp"],
         "stderr": "inherit"
       }
     }
   }
   ```

5. **Enable debug logging:**
   Add `"LOG_LEVEL": "debug"` to your MCP client config

6. **Test standalone:**
   ```bash
   # Run with debug logging
   LOG_LEVEL=debug node dist/index.js --mcp
   ```

7. **Check the full startup sequence:**
   ```bash
   # See all startup messages in order
   cat ./data/logs/mcp-startup.log | jq -r '.timestamp + " " + .message'
   ```

## Running with Frontend (Development)

To run the server with the visual frontend:

```bash
# Terminal 1: Start backend
npm run dev

# Terminal 2: Start frontend
cd frontend
npm run dev
```

Then open `http://localhost:5173` in your browser to see the live canvas.

## Production Deployment

For production use without MCP mode:

```bash
# Build everything
npm run build
cd frontend && npm run build && cd ..

# Start production server
npm start
```

The server will serve both the API and frontend on `http://localhost:3000`.

## Docker Deployment

See `DOCKER_DEPLOYMENT.md` for containerized deployment instructions.

## Publishing to npm (For Maintainers)

To publish the package to npm registry:

```bash
# Update version in package.json
npm version patch  # or minor, or major

# Build the project
npm run build

# Publish to npm
npm publish
```

After publication, users can use:
```bash
npx excalidraw-mcp-server --mcp
# or
npm install -g excalidraw-mcp-server
```

## Getting Help

- **Documentation**: See `README.md` and `PHASE4_IMPLEMENTATION.md`
- **Issues**: Check the GitHub issues page
- **Examples**: See `MANUAL_TESTING_GUIDE.md` for usage examples

## Security Notes

- The server runs locally and doesn't expose external ports in MCP mode
- All data is stored locally in the configured `DATA_DIR`
- No authentication is required for local MCP connections
- For production deployments, implement proper authentication

## Performance Tips

1. **Enable auto-save** for better data persistence:
   ```
   AUTO_SAVE_ENABLED=true
   AUTO_SAVE_INTERVAL=30000
   ```

2. **Use batch operations** for creating multiple elements:
   ```
   Use batchCreateElements instead of multiple createRectangle calls
   ```

3. **Clean up old diagrams** periodically:
   ```
   Use deleteDiagram to remove unused diagrams
   ```

## Next Steps

1. Set up the server using one of the installation methods above
2. Configure your MCP client (Claude Desktop, Cursor, etc.)
3. Try creating your first diagram through your MCP client
4. Explore the style preferences feature
5. Test the intelligent positioning system
6. Save and load diagrams
7. Export diagrams to share with others

Happy diagramming! 🎨
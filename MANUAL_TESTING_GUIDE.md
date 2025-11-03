# Manual Testing Guide for Excalidraw MCP Server

This guide will help you manually test the Phase 3 persistence features.

## Prerequisites

Make sure you have completed the installation:
```bash
npm install
cd frontend && npm install && cd ..
```

## Quick Start - Full Stack Testing

### Step 1: Build Everything

```bash
# Build backend
npm run build

# Build frontend
cd frontend
npm run build
cd ..
```

### Step 2: Start the Server

Open a terminal and run:

```bash
npm start
```

You should see output like:
```
Initializing database at: /path/to/excalidraw-mcp-server/data/diagrams.db
Data directory: /path/to/excalidraw-mcp-server/data
Excalidraw MCP Server running on http://localhost:3000
WebSocket server running on ws://localhost:3000
Health check: http://localhost:3000/health
```

### Step 3: Open the Application

Open your browser and navigate to:
```
http://localhost:3000
```

You should see the Excalidraw canvas with a toolbar at the top showing:
- Connection status (green dot = connected)
- Save, Load, Export, Import, Clear buttons

## Testing Persistence Features

### Test 1: Create and Save a Diagram

1. **Draw something on the canvas:**
   - Use the Excalidraw tools to draw rectangles, text, arrows, etc.
   - Create at least 3-4 elements

2. **Save the diagram:**
   - Click the "Save" button in the toolbar
   - A dialog will appear asking for a diagram name
   - Enter a name like "My First Diagram"
   - Click "Save"
   - You should see a notification: "Diagram saved successfully"

3. **Verify the save:**
   - Check that a `data/` directory was created in your project root
   - Inside `data/diagrams/` you should see a `.excalidraw` file
   - The `data/diagrams.db` SQLite database should also exist

### Test 2: Load a Saved Diagram

1. **Clear the canvas:**
   - Click the "Clear" button
   - Confirm the action
   - The canvas should now be empty

2. **Load your saved diagram:**
   - Click the "Load" button
   - A dialog will appear showing all saved diagrams
   - You should see "My First Diagram" with:
     - Element count
     - Last updated timestamp
   - Click the "Load" button next to your diagram
   - Your diagram should reappear on the canvas!

### Test 3: Save Multiple Diagrams

1. **Create a new diagram:**
   - Clear the canvas
   - Draw something different
   - Save it with a different name (e.g., "Architecture Diagram")

2. **Create another diagram:**
   - Clear and draw again
   - Save as "Flow Chart"

3. **View all diagrams:**
   - Click "Load"
   - You should now see all 3 diagrams listed
   - Each showing their element count and timestamp

### Test 4: Delete a Diagram

1. **Open the Load dialog:**
   - Click "Load" button

2. **Delete a diagram:**
   - Find one of your diagrams
   - Click the red "Delete" button
   - Confirm the deletion
   - The diagram should disappear from the list
   - You should see: "Diagram deleted successfully"

### Test 5: Export and Import

1. **Export a diagram:**
   - Load one of your saved diagrams
   - Click "Export" button
   - A `.excalidraw` file will download to your computer
   - This file is compatible with the official Excalidraw app!

2. **Test with official Excalidraw:**
   - Go to https://excalidraw.com
   - Click "Open" and select your exported file
   - Your diagram should load perfectly!

3. **Import back:**
   - In your app, click "Import"
   - Select an `.excalidraw` file (from Excalidraw.com or your export)
   - The diagram should load on your canvas

### Test 6: Real-time Sync (Optional - requires 2 browser windows)

1. **Open two browser windows:**
   - Window 1: http://localhost:3000
   - Window 2: http://localhost:3000

2. **Draw in Window 1:**
   - Create some elements
   - They should appear in Window 2 in real-time!

3. **Save from Window 1:**
   - Click Save and name it "Sync Test"

4. **Load in Window 2:**
   - Click Load
   - You should see "Sync Test" in the list
   - Load it to verify it was saved

## Development Mode Testing

For faster iteration during development:

### Terminal 1 - Backend:
```bash
npm run dev
```

### Terminal 2 - Frontend:
```bash
cd frontend
npm run dev
```

Then open: http://localhost:5173

This gives you hot-reload for both frontend and backend changes.

## Testing the REST API Directly

You can also test the API endpoints directly:

### Save a Diagram:
```bash
curl -X POST http://localhost:3000/api/diagrams/save \
  -H "Content-Type: application/json" \
  -d '{
    "name": "API Test Diagram",
    "elements": [
      {
        "id": "rect1",
        "type": "rectangle",
        "x": 100,
        "y": 100,
        "width": 200,
        "height": 150,
        "angle": 0,
        "strokeColor": "#000000",
        "backgroundColor": "transparent",
        "fillStyle": "solid",
        "strokeWidth": 2,
        "strokeStyle": "solid",
        "roughness": 1,
        "opacity": 100,
        "groupIds": [],
        "frameId": null,
        "locked": false,
        "link": null,
        "version": 1,
        "versionNonce": 123456,
        "isDeleted": false,
        "boundElements": null
      }
    ]
  }'
```

### List All Diagrams:
```bash
curl http://localhost:3000/api/diagrams/list
```

### Load a Diagram:
```bash
curl http://localhost:3000/api/diagrams/load/DIAGRAM_ID
```

### Delete a Diagram:
```bash
curl -X DELETE http://localhost:3000/api/diagrams/delete/DIAGRAM_ID
```

## Testing MCP Tools (Advanced)

If you want to test the MCP tools directly:

```bash
npm run dev -- --mcp
```

Then use an MCP client (like Claude Desktop) to call the tools:
- `saveDiagram`
- `loadDiagram`
- `listDiagrams`
- `deleteDiagram`
- `exportDiagram`
- `importDiagram`

## Troubleshooting

### Port Already in Use
If port 3000 is busy:
```bash
PORT=3001 npm start
```

### Database Locked
If you get "database is locked" errors:
```bash
# Stop the server and remove the database
rm -rf data/
# Restart the server - it will recreate the database
npm start
```

### Frontend Not Loading
Make sure you built the frontend:
```bash
cd frontend
npm run build
cd ..
npm start
```

### WebSocket Not Connecting
Check the browser console for errors. The frontend should show:
- Green dot = Connected
- Orange dot = Reconnecting
- Red dot = Disconnected

## What to Look For

✅ **Success Indicators:**
- Green connection status
- Diagrams save and load correctly
- Element counts match
- Timestamps update
- Exported files work in Excalidraw.com
- Real-time sync works between windows
- Notifications appear for all actions

❌ **Issues to Report:**
- Red connection status that doesn't recover
- Diagrams not appearing in load dialog
- Export files don't work in Excalidraw.com
- Database errors in console
- Missing notifications

## Next Steps

After testing, you can:
1. Create more complex diagrams
2. Test with multiple users (open multiple browser windows)
3. Test server restart (diagrams should persist)
4. Test import/export with official Excalidraw
5. Monitor the `data/` directory to see files being created

Enjoy testing! 🎨
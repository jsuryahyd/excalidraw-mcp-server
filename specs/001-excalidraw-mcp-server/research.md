# Research: Excalidraw MCP Server Architecture

**Feature**: Robust Excalidraw MCP Server  
**Date**: 2025-10-25  
**Status**: Complete

## Executive Summary

This document presents research findings on building a production-ready MCP server for Excalidraw diagram generation by AI agents. The research covers Excalidraw capabilities, MCP protocol best practices, and architectural recommendations for this new project.

## 1. Excalidraw Feature Analysis

### 1.1 Core Element Types

Excalidraw supports the following element types:

| Element Type | Use Case | Key Properties |
|--------------|----------|----------------|
| **rectangle** | Boxes, containers, components | width, height, roundness |
| **ellipse** | Circles, ovals, states | width, height |
| **diamond** | Decision points, gateways | width, height |
| **arrow** | Connections, flows, relationships | points, startBinding, endBinding, arrowheads |
| **line** | Simple connections | points, startBinding, endBinding |
| **text** | Labels, descriptions | text, fontSize, fontFamily, textAlign |
| **freedraw** | Freehand sketches | points, pressures |
| **image** | Visual references, logos | fileId, scale |
| **frame** | Grouping, organization | name, children |

### 1.2 Advanced Properties

**Styling Properties:**
- `strokeColor`: Hex color for borders/lines
- `backgroundColor`: Hex color for fills
- `fillStyle`: solid, hachure, cross-hatch, dots
- `strokeWidth`: Line thickness (1-4)
- `strokeStyle`: solid, dashed, dotted
- `roughness`: Hand-drawn effect (0-2)
- `opacity`: Transparency (0-100)
- `roundness`: Corner rounding for rectangles

**Layout Properties:**
- `x`, `y`: Position coordinates
- `width`, `height`: Dimensions
- `angle`: Rotation in radians
- `groupIds`: Array of group IDs for hierarchical grouping
- `frameId`: Parent frame ID
- `locked`: Prevents editing

**Connection Properties:**
- `boundElements`: Array of elements bound to this element
- `startBinding`: { elementId, focus, gap } for arrow start
- `endBinding`: { elementId, focus, gap } for arrow end
- `points`: Array of [x, y] coordinates for lines/arrows

**Text Properties:**
- `fontSize`: 16, 20, 28, 36 (standard sizes)
- `fontFamily`: 1 (Virgil), 2 (Helvetica), 3 (Cascadia)
- `textAlign`: left, center, right
- `verticalAlign`: top, middle, bottom
- `lineHeight`: Multiplier for line spacing

### 1.3 Excalidraw Best Practices

Based on official documentation and community usage:

1. **Coordinate System**: Origin (0,0) is top-left, positive x right, positive y down
2. **Default Spacing**: Maintain 20-50px between elements for readability
3. **Arrow Bindings**: Use focus value 0-1 to position arrow on element edge
4. **Color Palette**: Use consistent color scheme (e.g., #e3f2fd for info, #ffebee for errors)
5. **Text Sizing**: Use fontSize 16 for body, 20 for headings, 28 for titles
6. **Grouping**: Group related elements for easier manipulation
7. **Frames**: Use frames to organize complex diagrams into sections

## 2. Common MCP Server Challenges

Based on research of similar MCP server implementations and community feedback, here are common challenges to address:

### 2.1 Deployment Challenges

**NPM Package Issues:**
- Tool registration can fail when dependencies aren't properly bundled
- Entry points must be correctly configured for both CLI and programmatic use
- Frontend assets need to be included in the published package
- Solution: Thorough testing with `npm pack` and `npx` before publishing

**Docker Challenges:**
- WebSocket connections can be unstable in containerized environments
- Health checks are essential for container orchestration
- Environment variables must be properly passed through
- Solution: Multi-stage builds, proper networking configuration, comprehensive health checks

### 2.2 Architecture Challenges

**Common Pitfalls:**
- Tight coupling between MCP server and HTTP endpoints
- Storage logic mixed with HTTP handlers
- Single storage implementation (usually in-memory only)
- Scene state management separate from element storage
- Solution: Layered architecture with clear separation of concerns

### 2.3 Feature Gaps

**Typical Missing Features:**
- Diagram persistence (elements lost on restart)
- Export to standard formats
- Collision detection for element positioning
- Layout algorithms for auto-arrangement
- Comprehensive error handling
- Health monitoring endpoints
- Rate limiting for abuse prevention
- Solution: Build these features from the start, not as afterthoughts

### 2.4 Code Quality Issues

**Common Problems:**
- Inconsistent naming conventions
- Missing API documentation
- Incomplete features marked with TODO comments
- Magic numbers without constants
- Generic error messages
- Solution: Strict linting, comprehensive documentation, clear error messages

## 3. Lessons Learned from Similar Projects

### 3.1 Key Success Factors

1. **Start with Clear Architecture**: Define layers and boundaries before coding
2. **Pluggable Storage**: Make it easy to swap storage backends
3. **Comprehensive Testing**: Write tests alongside code, not after
4. **Good Documentation**: API docs and examples from day one
5. **Production Deployment**: Test npm and Docker packaging early

### 3.2 Common Mistakes to Avoid

1. **Skipping Validation**: Always validate inputs with schemas (Zod)
2. **Ignoring Performance**: Consider scalability from the start
3. **Poor Error Messages**: Generic errors frustrate users
4. **No Health Checks**: Essential for production monitoring
5. **Tight Coupling**: Makes testing and maintenance difficult

## 4. MCP Protocol Best Practices

### 3.1 Tool Design Principles

Based on MCP specification and community patterns:

1. **Single Responsibility**: Each tool does one thing well
2. **Idempotent Operations**: Same input produces same output
3. **Comprehensive Schemas**: Use Zod for all input validation
4. **Detailed Responses**: Return complete information about operation results
5. **Error Handling**: Return structured errors, not exceptions
6. **Batch Operations**: Provide batch tools for efficiency
7. **Query Tools**: Allow agents to inspect current state

### 3.2 Recommended Tool Structure

```typescript
{
  name: "tool_name",
  description: "Clear, concise description of what the tool does",
  inputSchema: {
    type: "object",
    properties: {
      // All parameters with types and descriptions
    },
    required: ["essential", "parameters"]
  }
}
```

### 3.3 MCP Server Patterns

**Initialization:**
- Register all tools during server setup
- Provide server metadata (name, version, capabilities)
- Set up transport (stdio for desktop apps, HTTP for web)

**Request Handling:**
- Validate all inputs with schemas
- Log all operations for debugging
- Return structured responses
- Handle errors gracefully

**State Management:**
- Keep minimal state in MCP server
- Delegate to backend services
- Use stateless design where possible

## 5. Proposed Architecture

### 4.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        AI Agent                              │
│                    (Claude, GPT, etc.)                       │
└────────────────────┬────────────────────────────────────────┘
                     │ MCP Protocol (stdio/HTTP)
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                     MCP Server Layer                         │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Tool Registry & Request Handler                      │  │
│  │  - create_element, batch_create, update, delete       │  │
│  │  - query_elements, suggest_position                   │  │
│  │  - save_diagram, load_diagram, export_diagram         │  │
│  └──────────────────┬───────────────────────────────────┘  │
└─────────────────────┼───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                   Service Layer (Core Logic)                 │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Element    │  │   Diagram    │  │  Positioning │     │
│  │   Service    │  │   Service    │  │   Service    │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                  │                  │              │
│         └──────────────────┼──────────────────┘              │
│                            ▼                                 │
│                   ┌──────────────────┐                      │
│                   │  Storage Layer   │                      │
│                   │  (Pluggable)     │                      │
│                   └──────────────────┘                      │
└─────────────────────┬───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                    HTTP/WebSocket Server                     │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  REST API + WebSocket Broadcast                       │  │
│  │  - /api/elements (CRUD)                               │  │
│  │  - /api/diagrams (save/load/export)                   │  │
│  │  - /ws (real-time updates)                            │  │
│  └──────────────────┬───────────────────────────────────┘  │
└─────────────────────┼───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React + Excalidraw)             │
│  - Real-time canvas rendering                                │
│  - WebSocket client for live updates                         │
│  - Export/import functionality                               │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 Module Structure

```
src/
├── mcp/                      # MCP Server Layer
│   ├── server.ts            # MCP server initialization
│   ├── tools/               # Tool implementations
│   │   ├── createElement.ts
│   │   ├── batchCreate.ts
│   │   ├── updateElement.ts
│   │   ├── deleteElement.ts
│   │   ├── queryElements.ts
│   │   ├── suggestPosition.ts
│   │   ├── saveDiagram.ts
│   │   ├── loadDiagram.ts
│   │   └── exportDiagram.ts
│   └── schemas.ts           # Zod validation schemas
│
├── services/                 # Business Logic Layer
│   ├── ElementService.ts    # Element CRUD operations
│   ├── DiagramService.ts    # Diagram management
│   ├── PositioningService.ts # Smart positioning
│   └── ValidationService.ts  # Data validation
│
├── storage/                  # Storage Layer (Pluggable)
│   ├── StorageInterface.ts  # Abstract interface
│   ├── MemoryStorage.ts     # In-memory implementation
│   ├── FileStorage.ts       # File system implementation
│   └── DatabaseStorage.ts   # Database implementation (future)
│
├── http/                     # HTTP/WebSocket Server
│   ├── app.ts               # Express app setup
│   ├── server.ts            # HTTP server + WebSocket
│   ├── routes/              # REST API routes
│   │   ├── elements.ts
│   │   ├── diagrams.ts
│   │   └── health.ts
│   └── websocket/           # WebSocket handlers
│       ├── connection.ts
│       └── broadcast.ts
│
├── types/                    # TypeScript Types
│   ├── excalidraw.ts        # Excalidraw element types
│   ├── diagram.ts           # Diagram types
│   ├── mcp.ts               # MCP protocol types
│   └── api.ts               # API response types
│
├── utils/                    # Utilities
│   ├── logger.ts            # Winston logger
│   ├── config.ts            # Configuration management
│   ├── errors.ts            # Custom error classes
│   └── validators.ts        # Common validators
│
└── index.ts                  # Main entry point

frontend/
├── src/
│   ├── App.tsx              # Main React component
│   ├── components/          # React components
│   │   ├── Canvas.tsx       # Excalidraw canvas
│   │   ├── Toolbar.tsx      # Action buttons
│   │   └── StatusBar.tsx    # Connection status
│   ├── hooks/               # Custom React hooks
│   │   ├── useWebSocket.ts  # WebSocket connection
│   │   └── useElements.ts   # Element state management
│   └── utils/               # Frontend utilities
│       └── excalidraw.ts    # Excalidraw helpers
└── index.html

tests/
├── unit/                     # Unit tests
│   ├── services/
│   ├── storage/
│   └── utils/
├── integration/              # Integration tests
│   ├── mcp/
│   ├── http/
│   └── websocket/
└── e2e/                      # End-to-end tests
    └── scenarios/
```

### 4.3 Key Design Decisions

**1. Layered Architecture**
- **Why**: Clear separation of concerns, easier testing, maintainable
- **Benefit**: Can swap storage, add features without breaking existing code

**2. Service Layer**
- **Why**: Business logic separate from transport (MCP/HTTP)
- **Benefit**: Reusable logic, consistent behavior across interfaces

**3. Pluggable Storage**
- **Why**: Different deployment needs (dev vs prod, scale)
- **Benefit**: Start with memory, upgrade to database without code changes

**4. Separate MCP and HTTP Servers**
- **Why**: Different concerns (AI agent vs browser)
- **Benefit**: Can scale independently, clear responsibilities

**5. TypeScript Strict Mode**
- **Why**: Catch errors at compile time, better IDE support
- **Benefit**: Fewer runtime errors, self-documenting code

## 6. Smart Positioning Algorithm

### 5.1 Problem Statement

AI agents need help positioning elements to avoid overlaps and create readable diagrams.

### 5.2 Proposed Solution

**Spatial Index:**
- Maintain R-tree or grid-based spatial index of element bounding boxes
- Query index to find occupied regions
- Suggest coordinates in free space

**Positioning Strategies:**

1. **Grid Layout**: Place elements on invisible grid (e.g., 150x150px cells)
2. **Flow Layout**: Arrange elements left-to-right, top-to-bottom with wrapping
3. **Hierarchical Layout**: Tree-like arrangement for hierarchical data
4. **Force-Directed**: Physics simulation to spread elements naturally

**API Design:**

```typescript
// Tool: suggest_position
{
  elementType: "rectangle",
  width: 200,
  height: 100,
  preferredRegion: "top-left" | "center" | "near-element-id",
  strategy: "grid" | "flow" | "hierarchical"
}

// Response:
{
  x: 150,
  y: 200,
  reasoning: "Positioned in grid cell (1,2), avoiding overlap with element-123"
}
```

### 5.3 Implementation Approach

**Phase 1**: Simple collision detection
- Check if proposed coordinates overlap existing elements
- Return error if overlap detected

**Phase 2**: Suggest alternative positions
- If overlap, find nearest free space
- Return suggested coordinates

**Phase 3**: Smart layout algorithms
- Implement grid, flow, hierarchical layouts
- Allow AI agent to specify layout strategy

## 7. Deployment Strategy

### 6.1 NPM Package

**Structure:**
```
package.json
├── bin: { "excalidraw-mcp": "./dist/cli.js" }
├── main: "./dist/index.js"
├── types: "./dist/index.d.ts"
└── files: ["dist/", "README.md", "LICENSE"]
```

**Installation:**
```bash
# Global installation
npm install -g excalidraw-mcp-server

# Run directly
npx excalidraw-mcp-server

# Programmatic usage
import { createMCPServer } from 'excalidraw-mcp-server';
```

**Fix for Current Issues:**
- Ensure all dependencies are in `dependencies`, not `devDependencies`
- Include compiled frontend in package
- Test with `npm pack` before publishing
- Add `prepublishOnly` script to build everything

### 6.2 Docker Deployment

**Multi-stage Dockerfile:**
```dockerfile
# Stage 1: Build frontend
FROM node:18-alpine AS frontend-builder
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: Build backend
FROM node:18-alpine AS backend-builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src/ ./src/
COPY tsconfig.json ./
RUN npm run build

# Stage 3: Production image
FROM node:18-alpine
WORKDIR /app
COPY --from=backend-builder /app/dist ./dist
COPY --from=frontend-builder /app/frontend/dist ./dist/frontend
COPY package*.json ./
RUN npm ci --production
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => process.exit(r.statusCode === 200 ? 0 : 1))"
CMD ["node", "dist/index.js"]
```

**Docker Compose:**
```yaml
version: '3.8'
services:
  excalidraw-mcp:
    image: excalidraw-mcp-server:latest
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - STORAGE_TYPE=file
      - STORAGE_PATH=/data
    volumes:
      - ./data:/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 3s
      retries: 3
```

### 6.3 Configuration Management

**Environment Variables:**
```bash
# Server
PORT=3000
HOST=localhost
NODE_ENV=development|production

# Storage
STORAGE_TYPE=memory|file|database
STORAGE_PATH=/path/to/data
DATABASE_URL=postgresql://...

# Features
ENABLE_SMART_POSITIONING=true
MIN_ELEMENT_SPACING=20
MAX_DIAGRAM_ELEMENTS=5000

# Logging
LOG_LEVEL=debug|info|warn|error
LOG_FORMAT=json|pretty

# Security
RATE_LIMIT_WINDOW=60000
RATE_LIMIT_MAX=100
CORS_ORIGIN=*
```

**Configuration File (optional):**
```json
{
  "server": {
    "port": 3000,
    "host": "localhost"
  },
  "storage": {
    "type": "file",
    "path": "./data"
  },
  "features": {
    "smartPositioning": true,
    "minSpacing": 20
  }
}
```

## 8. Testing Strategy

### 7.1 Test Pyramid

```
        /\
       /  \  E2E Tests (10%)
      /────\  - Full user scenarios
     /      \ - Browser automation
    /────────\ Integration Tests (30%)
   /          \ - API + WebSocket
  /────────────\ - Service layer
 /              \ Unit Tests (60%)
/────────────────\ - Pure functions
                   - Business logic
```

### 7.2 Test Coverage Goals

- **Overall**: 80% minimum
- **Services**: 90% (critical business logic)
- **MCP Tools**: 85% (AI agent interface)
- **HTTP Routes**: 75% (integration tested)
- **Utils**: 95% (pure functions, easy to test)

### 7.3 Test Types

**Unit Tests:**
- Element validation
- Positioning algorithms
- Data transformations
- Error handling

**Integration Tests:**
- MCP tool execution
- HTTP API endpoints
- WebSocket broadcasting
- Storage operations

**E2E Tests:**
- AI agent creates diagram
- Browser displays diagram
- Real-time synchronization
- Export/import workflow

## 9. Performance Considerations

### 8.1 Bottlenecks

1. **WebSocket Broadcasting**: O(n) for n clients
2. **Spatial Queries**: O(n) for n elements without indexing
3. **JSON Serialization**: Large diagrams slow to serialize
4. **Memory Usage**: All elements in memory

### 8.2 Optimization Strategies

**WebSocket:**
- Use binary protocol (MessagePack) instead of JSON
- Implement room-based broadcasting (only relevant clients)
- Batch updates (send every 100ms instead of immediately)

**Spatial Queries:**
- Implement R-tree for O(log n) queries
- Cache bounding boxes
- Use spatial hashing for collision detection

**Memory:**
- Implement LRU cache for diagrams
- Lazy load elements (pagination)
- Compress stored data

**Serialization:**
- Use streaming JSON for large diagrams
- Implement incremental updates (delta sync)
- Cache serialized responses

### 8.3 Scalability

**Horizontal Scaling:**
- Use Redis for shared state
- Implement sticky sessions for WebSocket
- Load balance HTTP requests

**Vertical Scaling:**
- Optimize memory usage
- Use worker threads for heavy operations
- Implement connection pooling

## 10. Security Considerations

### 9.1 Threats

1. **DoS**: Malicious AI agent creates millions of elements
2. **XSS**: Injected scripts in text elements
3. **Data Leakage**: Unauthorized access to diagrams
4. **Resource Exhaustion**: Large diagrams crash server

### 9.2 Mitigations

**Rate Limiting:**
- Limit requests per minute per client
- Limit elements per diagram
- Limit diagram size (MB)

**Input Validation:**
- Sanitize all text content
- Validate coordinates (reasonable bounds)
- Limit string lengths
- Reject malformed data

**Resource Limits:**
- Max 5000 elements per diagram
- Max 10MB per diagram
- Max 100 concurrent WebSocket connections
- Timeout long-running operations

**Access Control (Future):**
- API keys for MCP access
- Diagram ownership
- Read/write permissions

## 11. Monitoring & Observability

### 10.1 Metrics

**Server Metrics:**
- Request rate (req/sec)
- Error rate (%)
- Response time (p50, p95, p99)
- WebSocket connections (active)
- Memory usage (MB)
- CPU usage (%)

**Business Metrics:**
- Diagrams created (count)
- Elements created (count)
- Average diagram size (elements)
- Export requests (count)
- Active users (count)

### 10.2 Logging

**Log Levels:**
- **DEBUG**: Detailed execution flow
- **INFO**: Normal operations (element created, diagram saved)
- **WARN**: Recoverable errors (invalid input, rate limit)
- **ERROR**: Unrecoverable errors (storage failure, crash)

**Structured Logging:**
```json
{
  "timestamp": "2025-10-25T15:00:00Z",
  "level": "info",
  "message": "Element created",
  "context": {
    "elementId": "abc123",
    "elementType": "rectangle",
    "diagramId": "xyz789",
    "source": "mcp"
  }
}
```

### 10.3 Health Checks

**Endpoints:**
- `/health`: Basic liveness check
- `/health/ready`: Readiness check (storage accessible)
- `/health/metrics`: Prometheus-compatible metrics

**Checks:**
- Server responding
- Storage accessible
- WebSocket server running
- Memory usage under threshold

## 12. Implementation Recommendations

### 12.1 MVP Priorities

1. **Solid Foundation**: Layered architecture with clear separation
2. **Core Features**: Element CRUD, real-time sync, basic positioning
3. **Persistence**: File-based storage from the start
4. **Export**: Standard .excalidraw format support
5. **Testing**: 80% coverage minimum
6. **Deployment**: Working npm and Docker packages

### 12.2 Post-MVP Enhancements (v1.1)

1. **Advanced Positioning**: Grid, flow, and hierarchical layouts
2. **Performance**: Spatial indexing for large diagrams
3. **Monitoring**: Comprehensive metrics and logging
4. **Documentation**: Tutorials, examples, video guides
5. **Developer Tools**: CLI improvements, debugging aids

### 12.3 Long-term Vision (v2.0+)

1. **Collaborative Editing**: Real-time multi-user
2. **Diagram Templates**: Pre-built patterns
3. **AI Suggestions**: Server suggests improvements
4. **Advanced Export**: PNG, SVG, PDF
5. **Diagram Analytics**: Usage tracking, insights

## 13. Conclusion

This research provides a solid foundation for building a production-ready Excalidraw MCP server. The proposed architecture incorporates best practices from the MCP community and addresses common challenges identified in similar projects. Key design principles include:

- **Layered architecture** for maintainability and testability
- **Pluggable storage** for deployment flexibility
- **Smart positioning** for high-quality AI-generated diagrams
- **Comprehensive testing** for reliability and confidence
- **Production-ready deployment** for easy adoption

The modular design allows incremental implementation, starting with core MVP features and adding enhancements over time. This architecture supports the project's goal of becoming a widely-adopted open source tool for AI-generated diagrams.

---

**Next Steps:**
1. Review and approve this research document
2. Create detailed implementation plan
3. Set up project structure and tooling
4. Begin implementation with MVP features
5. Iterate based on user feedback
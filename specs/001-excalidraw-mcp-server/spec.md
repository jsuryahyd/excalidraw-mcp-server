# Feature Specification: Robust Excalidraw MCP Server

**Feature Branch**: `001-excalidraw-mcp-server`  
**Created**: 2025-10-25  
**Status**: Draft  
**Input**: User description: "We are going to build a robust mcp server that enables users to make their AI agent draw excalidraw diagrams. The AI agent would understand codebases, do deep researches, and simply send excalidraw commands to mcp server that would draw them to a excalidraw document. We can run a frontend along with our mcp server, that would display these excalidraw files in real time. The diagrams should be of high quality, using full feature set of excalidraw."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - AI Agent Creates High-Quality Diagrams (Priority: P1) 🎯 MVP

An AI agent (like Claude, GPT, or Gemini) analyzes a codebase or research topic and creates comprehensive visual diagrams using the full Excalidraw feature set, with diagrams appearing in real-time on a web canvas.

**Why this priority**: This is the core value proposition - enabling AI agents to create visual representations that help users understand complex information.

**Independent Test**: AI agent can create a complete architecture diagram with shapes, arrows, text, colors, and proper spacing without any manual intervention.

**Acceptance Scenarios**:

1. **Given** an AI agent has analyzed a software architecture, **When** it sends diagram commands to the MCP server, **Then** a complete architecture diagram with properly connected components appears on the web canvas in real-time
2. **Given** an AI agent needs to create a flowchart, **When** it uses arrow bindings to connect process steps, **Then** the arrows remain connected to shapes when elements are moved
3. **Given** an AI agent creates multiple diagram elements, **When** it specifies colors, stroke widths, and styles, **Then** the diagram renders with professional visual quality
4. **Given** an AI agent creates a complex diagram, **When** it uses grouping for related elements, **Then** grouped elements can be moved together as a unit

### User Story 2 - Real-Time Collaborative Viewing (Priority: P1) 🎯 MVP

Multiple users can view the same diagram canvas simultaneously, seeing updates in real-time as the AI agent creates or modifies elements.

**Why this priority**: Essential for team collaboration and live demonstrations of AI-generated diagrams.

**Independent Test**: Two browser windows open to the same canvas show identical diagrams with synchronized updates.

**Acceptance Scenarios**:

1. **Given** multiple users are viewing the same canvas, **When** an AI agent creates a new element, **Then** all users see the element appear simultaneously
2. **Given** a user is viewing a canvas, **When** they refresh their browser, **Then** they see the current state of all diagram elements
3. **Given** an AI agent is actively creating a diagram, **When** a new user joins the canvas, **Then** they immediately see all existing elements

### User Story 3 - Intelligent Element Positioning (Priority: P2)

The MCP server helps AI agents avoid element overlaps and maintains proper spacing for readable diagrams.

**Why this priority**: Improves diagram quality by preventing visual clutter and overlapping elements.

**Independent Test**: AI agent can request optimal positioning for new elements, and the server suggests coordinates that avoid existing elements.

**Acceptance Scenarios**:

1. **Given** a canvas has existing elements, **When** an AI agent requests to add a new element, **Then** the server suggests coordinates that maintain minimum spacing from existing elements
2. **Given** an AI agent creates multiple connected elements, **When** it uses auto-layout hints, **Then** elements are positioned in a logical flow pattern
3. **Given** a canvas is becoming crowded, **When** an AI agent queries available space, **Then** the server returns optimal regions for new elements

### User Story 4 - Diagram Persistence and Export (Priority: P2)

Diagrams can be saved, loaded, and exported in standard Excalidraw format for sharing and archival.

**Why this priority**: Enables users to preserve and share AI-generated diagrams beyond the live session.

**Independent Test**: A diagram created by an AI agent can be exported as a `.excalidraw` file and imported into the official Excalidraw app.

**Acceptance Scenarios**:

1. **Given** an AI agent has created a complete diagram, **When** a user requests to save it, **Then** the diagram is saved with a unique identifier and can be loaded later
2. **Given** a saved diagram exists, **When** a user requests to export it, **Then** they receive a standard `.excalidraw` JSON file
3. **Given** a user has an exported diagram file, **When** they import it into official Excalidraw, **Then** all elements render correctly with proper styling

### User Story 5 - User Style Preferences (Priority: P2)

AI agents can save and retrieve user drawing style preferences to create diagrams that match the user's preferred visual style consistently.

**Why this priority**: Enables personalized diagram creation where AI agents automatically apply user's preferred colors, fonts, and styling without manual specification each time.

**Independent Test**: AI agent saves user preferences, then creates multiple diagrams using those preferences without explicitly specifying styles.

**Acceptance Scenarios**:

1. **Given** a user has specific style preferences, **When** an AI agent saves these preferences via MCP tool, **Then** the preferences are persisted and can be retrieved later
2. **Given** saved user preferences exist, **When** an AI agent creates diagram elements, **Then** elements automatically use the saved style preferences (colors, fonts, stroke styles)
3. **Given** a user has multiple preference profiles (e.g., "professional", "casual"), **When** an AI agent specifies a profile name, **Then** elements are created using that profile's styles
4. **Given** no user preferences exist, **When** an AI agent creates elements, **Then** system applies sensible default styling

### User Story 6 - Advanced Excalidraw Features (Priority: P3)

AI agents can use advanced Excalidraw features including custom fonts, images, frames, and freehand drawing.

**Why this priority**: Enables creation of more sophisticated and visually rich diagrams.

**Independent Test**: AI agent can create a diagram using frames to organize sections, embed images, and use custom text styling.

**Acceptance Scenarios**:

1. **Given** an AI agent needs to organize a complex diagram, **When** it creates frames for different sections, **Then** elements can be grouped within frames
2. **Given** an AI agent wants to include visual references, **When** it embeds images via URLs, **Then** images appear inline within the diagram
3. **Given** an AI agent needs emphasis, **When** it uses different font families and sizes, **Then** text renders with the specified typography

### Edge Cases

- What happens when an AI agent tries to create elements at the exact same coordinates?
- **Resolved**: Extremely large diagrams (1000+ elements) → Viewport-based lazy loading with 500px buffer zone, dynamically load/unload elements as user navigates
- **Resolved**: WebSocket connection drops during diagram creation → Operations queued in memory with retry logic (max 3 retries, exponential backoff)
- **Resolved**: How does the system handle invalid element data from an AI agent? → Reject the entire batch operation with a detailed error message specifying the invalid element(s).
- **Resolved**: Multiple AI agents modify same diagram element simultaneously → Conflict detection with version checking, second writer receives error with current state and must retry
- How does the system handle elements positioned outside the visible canvas area?
- What happens if an AI agent tries to bind an arrow to a non-existent element?
- What happens if the JSON file becomes corrupted or unreadable?
- How does the system handle disk space exhaustion when saving diagrams?
- What happens if an AI agent retries after conflict but element was deleted in the meantime?
- **Resolved**: Rate limiting strategy → Per-client: 100 operations/minute per MCP client connection using sliding window algorithm
- What happens when a client exceeds rate limit during batch operations?
- How does lazy loading handle elements that span multiple viewport regions?
- What happens when user zooms out to view entire large diagram at once?

## Clarifications

### Session 2025-11-02

- Q: How should the server respond to invalid data from an AI agent? → A: Reject the entire batch operation with a detailed error message specifying the invalid element(s).

### Session 2025-10-26
- Q: How should the server identify a "client" for rate-limiting in an anonymous system? → A: Use a temporary session ID generated on first connection (limit resets on reconnect).

- Q: What is the server's behavior for intelligent positioning on a crowded canvas? → A: Return coordinates with minimum overlap and a warning. The tool should also accept an `allowOverlap` parameter if the AI agent intentionally desires an overlap.
- Q: What storage backend should be used for diagram persistence in the MVP? → A: JSON files for storing complete diagrams, SQLite for metadata. The server should also maintain internal state regarding positioning to help AI agents with locations and other features to improve diagram quality.
- Q: How should the server manage environment-based configuration variables? → A: Use a `.env` file for local development and system environment variables for production.
- Q: How should the system handle WebSocket connection failures during diagram creation? Should it queue operations for retry, drop them, or notify the AI agent? → A: Queue operations in memory with retry logic (max 3 retries, exponential backoff) to ensure reliability without data loss for temporary network issues.
- Q: What should happen when multiple AI agents try to modify the same diagram element simultaneously? Should the system use last-write-wins, conflict detection with rejection, or element-level locking? → A: Conflict detection with rejection (second writer gets error, must retry).
- Q: What rate limiting strategy should be applied to prevent abuse of the MCP server? Should it be per-client, per-diagram, or per-operation-type? → A: Per-client rate limiting: 100 operations/minute per MCP client connection to prevent single client from overwhelming server while allowing legitimate high-frequency diagram creation.
- Q: How should the system handle extremely large diagrams (1000+ elements)? Should it implement pagination, lazy loading, or impose a hard limit? → A: Lazy loading with viewport-based rendering: Only load/render elements visible in current viewport plus buffer zone for best performance while maintaining full functionality.
- Q: What drawing preferences should be stored for users? Should it include element styles (colors, stroke width, fill), default element types, or layout preferences? → A: Complete style preferences including colors (stroke, background, fill), stroke width, stroke style, fill style, roughness, opacity, font family, font size for comprehensive styling control and consistent diagram appearance.

## Requirements *(mandatory)*

### Functional Requirements

#### Core MCP Server Capabilities
- **FR-001**: System MUST implement the Model Context Protocol (MCP) specification for tool registration and execution
- **FR-002**: System MUST provide MCP tools for creating all Excalidraw element types (rectangle, ellipse, diamond, arrow, line, text, freedraw, image, frame)
- **FR-003**: System MUST support batch creation of multiple elements in a single MCP tool call
- **FR-004**: System MUST validate all element data before creation to prevent invalid diagrams
- **FR-005**: System MUST return detailed error messages when element creation fails, specifying which elements were invalid.
- **FR-006**: System MUST track element version numbers for conflict detection
- **FR-007**: System MUST reject update/delete operations if element version has changed since read (optimistic locking)
- **FR-005a**: System MUST reject an entire batch operation if any single element within it is invalid.
- **FR-008**: System MUST return conflict error with current element state when version mismatch detected

#### Advanced Element Properties
- **FR-009**: System MUST support all Excalidraw element properties including: strokeColor, backgroundColor, strokeWidth, strokeStyle, fillStyle, roughness, opacity, roundness
- **FR-010**: System MUST support arrow bindings (startBinding, endBinding) to connect arrows to other elements
- **FR-011**: System MUST support element grouping via groupIds for treating multiple elements as a unit
- **FR-012**: System MUST support element locking to prevent modification
- **FR-013**: System MUST support custom points arrays for lines, arrows, and freedraw elements
- **FR-014**: System MUST support text properties including fontSize, fontFamily, textAlign, verticalAlign, lineHeight
- **FR-015**: System MUST support frames for organizing diagram sections

#### Intelligent Positioning
- **FR-016**: System MUST provide a tool to query existing element positions and dimensions
- **FR-017**: System MUST provide a tool to suggest optimal coordinates for new elements that avoid overlaps, which returns the position with minimum overlap and a warning if no ideal space is found.
- **FR-017a**: The intelligent positioning tool MUST accept an `allowOverlap` boolean parameter to let the AI agent explicitly permit overlaps.
- **FR-018**: System MUST calculate bounding boxes for all elements to detect potential overlaps
- **FR-019**: System MUST support configurable minimum spacing between elements (default: 20px)

#### Real-Time Synchronization
- **FR-020**: System MUST broadcast element creation events to all connected WebSocket clients within 100ms
- **FR-021**: System MUST broadcast element update events to all connected WebSocket clients within 100ms
- **FR-022**: System MUST broadcast element deletion events to all connected WebSocket clients within 100ms
- **FR-023**: System MUST send complete element state to newly connected clients
- **FR-024**: System MUST implement WebSocket heartbeat/ping-pong to detect disconnected clients
- **FR-025**: System MUST queue failed WebSocket operations in memory with retry logic (max 3 retries, exponential backoff starting at 100ms)
- **FR-026**: System MUST notify AI agent via error response if operation fails after all retries exhausted

#### Diagram Persistence
- **FR-027**: System MUST persist complete diagrams as JSON files with unique identifiers
- **FR-028**: System MUST store diagram metadata (id, name, createdAt, updatedAt, element count, file path) in SQLite database
- **FR-029**: System MUST support loading diagrams by identifier (reads metadata from SQLite, loads JSON from file)
- **FR-030**: System MUST export diagrams in standard Excalidraw JSON format
- **FR-031**: System MUST import standard Excalidraw JSON files
- **FR-032**: System MUST support listing all saved diagrams with metadata from SQLite
- **FR-033**: System MUST maintain in-memory state of element positions, bounding boxes, and version numbers for intelligent positioning and conflict detection

#### User Preferences
- **FR-060**: System MUST provide MCP tools to save user drawing style preferences
- **FR-061**: System MUST store user preferences including: strokeColor, backgroundColor, fillStyle, strokeWidth, strokeStyle, roughness, opacity, fontFamily, fontSize
- **FR-062**: System MUST provide MCP tools to retrieve stored user preferences
- **FR-063**: System MUST allow AI agents to apply user preferences when creating elements
- **FR-064**: System MUST support multiple preference profiles per user (e.g., "professional", "casual", "dark-mode")
- **FR-065**: System MUST persist user preferences in SQLite database
- **FR-066**: System MUST provide default preference values when no user preferences exist

#### Frontend Canvas
- **FR-034**: System MUST serve a web-based canvas using the official Excalidraw React component
- **FR-035**: Frontend MUST connect to WebSocket server for real-time updates
- **FR-036**: Frontend MUST display connection status (connected/disconnected/reconnecting)
- **FR-037**: Frontend MUST support manual diagram export and import
- **FR-038**: Frontend MUST provide a clear canvas function
- **FR-039**: Frontend MUST auto-reconnect on WebSocket disconnection with exponential backoff (starting at 1s, max 30s)
- **FR-040**: Frontend MUST display retry status when operations are being retried
- **FR-041**: Frontend MUST display conflict notifications when concurrent modification detected
- **FR-042**: Frontend MUST implement viewport-based lazy loading for diagrams with 1000+ elements
- **FR-043**: Frontend MUST load elements within current viewport plus 500px buffer zone on all sides
- **FR-044**: Frontend MUST dynamically load additional elements as user pans/zooms the canvas
- **FR-045**: Frontend MUST unload off-screen elements beyond buffer zone to conserve memory
- **FR-046**: Frontend MUST display element count and loading status for large diagrams

#### Deployment & Installation
- **FR-047**: System MUST be installable via npm as a global package
- **FR-048**: System MUST be runnable via npx without installation
- **FR-049**: System MUST provide an official Docker image
- **FR-050**: System MUST provide Docker Compose configuration for easy deployment
- **FR-051**: System MUST support environment-based configuration using a `.env` file for local development and system environment variables for production (for port, host, SQLite database path, diagram storage directory, etc.).
- **FR-052**: System MUST provide health check endpoints for monitoring

#### Quality & Reliability
- **FR-053**: System MUST have minimum 80% code coverage with automated tests
- **FR-054**: System MUST validate all MCP tool inputs using Zod schemas
- **FR-055**: System MUST log all operations with appropriate log levels (debug, info, warn, error)
- **FR-056**: System MUST log rate limit violations with client identifier for monitoring
- **FR-057**: System MUST handle errors gracefully without crashing
- **FR-058**: System MUST provide detailed API documentation for all MCP tools
- **FR-059**: System MUST include conflict scenarios, rate limiting, and large diagram handling in automated test suite

### Non-Functional Requirements

#### Performance
- **NFR-001**: System MUST handle at least 100 concurrent WebSocket connections
- **NFR-002**: System MUST support diagrams with up to 10,000 elements using viewport-based lazy loading
- **NFR-003**: Element creation latency MUST be under 50ms (excluding network time)
- **NFR-004**: WebSocket message broadcast MUST complete within 100ms for 100 clients
- **NFR-005**: Frontend MUST render initial viewport (with lazy loading) in under 2 seconds for diagrams with 5000+ elements
- **NFR-006**: Frontend MUST maintain 60 FPS during pan/zoom operations on diagrams with 1000+ visible elements

#### Scalability
- **NFR-007**: System MUST support horizontal scaling via shared state (Redis or similar) for future enhancement
- **NFR-008**: System MUST use SQLite for MVP with architecture supporting future pluggable storage backends
- **NFR-009**: Lazy loading implementation MUST scale to diagrams with 50,000+ elements without architectural changes

#### Maintainability
- **NFR-007**: All code MUST be written in TypeScript with strict mode enabled
- **NFR-008**: All public APIs MUST have JSDoc comments
- **NFR-009**: Code MUST follow consistent formatting (Prettier) and linting (ESLint) rules
- **NFR-010**: Architecture MUST follow modular design with clear separation of concerns

#### Security
- **NFR-011**: System MUST validate and sanitize all input data
- **NFR-012**: System MUST implement per-client rate limiting identified by a temporary session ID: 100 operations per minute per session.
- **NFR-013**: System MUST return HTTP 429 (Too Many Requests) when rate limit exceeded with retry-after header
- **NFR-014**: System MUST track rate limits using sliding window algorithm for accurate enforcement
- **NFR-015**: System MUST support CORS configuration for production deployments
- **NFR-016**: System MUST not expose sensitive information in error messages

### Key Entities

- **ExcalidrawElement**: Core diagram element
  - Attributes: id, type, x, y, width, height, angle, strokeColor, backgroundColor, fillStyle, strokeWidth, strokeStyle, roughness, opacity, groupIds, frameId, locked, link, boundElements, points, startBinding, endBinding, text, fontSize, fontFamily, textAlign, verticalAlign, version (for conflict detection)
  
- **Diagram**: Collection of elements with metadata
  - Attributes: id, name, createdAt, updatedAt, elements, appState (theme, viewport, etc.)
  - Storage: Complete diagram stored as JSON file, metadata in SQLite (id, name, createdAt, updatedAt, elementCount, filePath)

- **PositionState**: In-memory state for intelligent positioning
  - Attributes: elementBoundingBoxes (Map<elementId, {x, y, width, height}>), occupiedRegions, availableSpace

- **WebSocketClient**: Connected browser client
  - Attributes: id, connectionTime, lastPing, subscribed diagrams

- **MCPToolRequest**: Request from AI agent
  - Attributes: toolName, arguments, requestId, timestamp

- **ElementBinding**: Connection between arrow and target element
  - Attributes: elementId, focus, gap, fixedPoint

- **OperationQueue**: In-memory queue for failed WebSocket operations
  - Attributes: operation (create/update/delete), elementData, retryCount, nextRetryTime, diagramId

- **RateLimitState**: Per-client rate limiting state
  - Attributes: clientId, operationTimestamps (sliding window), currentCount, windowStartTime

- **ViewportState**: Frontend viewport state for lazy loading
  - Attributes: x, y, width, height, zoom, bufferZone (500px), visibleElementIds, loadedElementIds

- **UserPreferences**: User's drawing style preferences
  - Attributes: userId (optional), profileName, strokeColor, backgroundColor, fillStyle, strokeWidth, strokeStyle, roughness, opacity, fontFamily, fontSize, createdAt, updatedAt
  - Storage: SQLite table for persistence

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: AI agents can create complete architecture diagrams with 20+ elements in under 5 seconds
- **SC-002**: Diagrams render identically in the MCP server frontend and official Excalidraw app
- **SC-003**: System maintains 99.9% uptime during continuous operation for 24 hours
- **SC-004**: WebSocket synchronization latency is under 100ms for 95% of operations
- **SC-005**: Zero element overlaps when using intelligent positioning features
- **SC-006**: Installation via npm or Docker completes in under 2 minutes
- **SC-007**: 90% of users successfully create their first diagram within 5 minutes of installation
- **SC-008**: System handles 1000 element creations per minute without errors

## Technical Constraints

- **TC-001**: Must use official `@excalidraw/excalidraw` npm package for frontend
- **TC-002**: Must implement MCP protocol using `@modelcontextprotocol/sdk`
- **TC-003**: Must use WebSocket for real-time communication (not polling)
- **TC-004**: Must support Node.js 18+ and npm 9+
- **TC-005**: Must be compatible with Claude Desktop, Cursor IDE, and other MCP clients

## Dependencies & Assumptions

### Dependencies
- Official Excalidraw React component and types
- MCP SDK for protocol implementation
- WebSocket library (ws) for real-time communication
- Express.js for HTTP server
- Zod for schema validation
- TypeScript for type safety
- SQLite (better-sqlite3 or similar) for metadata and user preferences storage
- Node.js fs/promises for JSON file operations

### Assumptions
- AI agents have access to Excalidraw documentation to understand element properties
- Users have modern browsers with WebSocket support
- Network latency between AI agent and MCP server is reasonable (<500ms)
- Diagrams are primarily created by AI agents, not manual editing
- Users understand basic Excalidraw concepts (elements, canvas, export)

## Out of Scope

The following are explicitly NOT included in this specification:

- **User authentication and authorization**: All diagrams are public/accessible to anyone with the URL
- **Collaborative editing**: Multiple users can view but not simultaneously edit
- **Version history**: No undo/redo or diagram versioning
- **Real-time cursor tracking**: No showing where other users are looking
- **Custom element types**: Only standard Excalidraw elements supported
- **Server-side rendering**: Diagrams are rendered client-side only
- **Mobile app**: Web-based interface only
- **Diagram templates**: No pre-built templates or libraries
- **AI agent authentication**: No API keys or authentication for MCP access

## Future Enhancements

Potential improvements for future versions:

1. **Diagram Templates**: Pre-built templates for common diagram types (UML, flowcharts, network diagrams)
2. **Smart Layout Algorithms**: Automatic arrangement of elements using graph layout algorithms
3. **Diagram Diff**: Visual comparison between diagram versions
4. **Collaborative Editing**: Real-time multi-user editing with conflict resolution
5. **Diagram Analytics**: Track which diagrams are most viewed/useful
6. **Custom Element Libraries**: User-defined reusable component libraries
7. **Export Formats**: PNG, SVG, PDF export in addition to JSON
8. **Diagram Search**: Full-text search across all diagrams
9. **AI Suggestions**: Server suggests improvements to diagram layout/styling
10. **Diagram Embedding**: Embed diagrams in other applications via iframe/API

---

## Review & Acceptance Checklist

### Content Quality
- [x] No implementation details (languages, frameworks, APIs) - *Note: Some technical constraints specified as they're requirements*
- [x] Focused on user value and business needs
- [x] Written for stakeholders who understand the technical domain
- [x] All mandatory sections completed

### Requirement Completeness
- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous  
- [x] Success criteria are measurable
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

---

## Execution Status

- [x] User description parsed
- [x] Key concepts extracted
- [x] Ambiguities marked (none remaining)
- [x] User scenarios defined
- [x] Requirements generated
- [x] Entities identified
- [x] Review checklist passed

---
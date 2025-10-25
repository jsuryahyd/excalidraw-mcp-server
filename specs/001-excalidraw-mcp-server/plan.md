# Implementation Plan: Robust Excalidraw MCP Server

**Branch**: `001-excalidraw-mcp-server` | **Date**: 2025-10-25 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/001-excalidraw-mcp-server/spec.md`

## Summary

Build a production-ready MCP server that enables AI agents to create high-quality Excalidraw diagrams with real-time web visualization. The system will feature intelligent element positioning, comprehensive Excalidraw support, diagram persistence, and multiple deployment options (npm, Docker). This addresses critical issues in the existing implementation while adding essential features for open source adoption.

## Technical Context

**Language/Version**: TypeScript 5.8+, Node.js 18+  
**Primary Dependencies**: 
- `@modelcontextprotocol/sdk` (MCP protocol)
- `@excalidraw/excalidraw` (frontend canvas)
- `express` (HTTP server)
- `ws` (WebSocket)
- `zod` (validation)
- `winston` (logging)

**Storage**: Pluggable (in-memory, file system, future: database)  
**Testing**: Vitest for unit/integration, Playwright for E2E  
**Target Platform**: Linux/macOS/Windows servers, Docker containers  
**Project Type**: Single project with frontend + backend  
**Performance Goals**: 
- <50ms element creation latency
- <100ms WebSocket broadcast for 100 clients
- Support 5000 elements per diagram
- 99.9% uptime

**Constraints**: 
- Must use official Excalidraw package
- Must implement MCP protocol correctly
- Must support Claude Desktop, Cursor IDE
- Must be installable via npm and Docker

**Scale/Scope**: 
- 100+ concurrent WebSocket connections
- 1000+ diagrams stored
- 10,000+ elements across all diagrams

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

Based on `.specify/memory/constitution.md`:

### ✅ I. Open Source Excellence
- [x] Code will be self-documenting with clear naming
- [x] Modular architecture with single responsibilities
- [x] ADRs will document key decisions
- [x] Semantic versioning with migration guides

### ✅ II. Deployment Flexibility
- [x] npm/npx installation supported
- [x] Docker containerization planned
- [x] Docker Compose configuration included
- [x] Source installation documented

### ✅ III. Code Quality Standards
- [x] 80% minimum code coverage target
- [x] ESLint + Prettier configured
- [x] Strict TypeScript mode enabled
- [x] JSDoc for all public APIs
- [x] CI/CD pipeline planned

### ✅ IV. Modular Architecture
- [x] Clear separation: MCP / Services / Storage / HTTP
- [x] No circular dependencies
- [x] Framework-agnostic services
- [x] Pluggable storage layer

### ✅ V. Developer Experience
- [x] One-command setup planned
- [x] Hot-reload development
- [x] VS Code debug configs
- [x] Comprehensive documentation
- [x] Working examples

**Result**: ✅ All constitution principles satisfied

## Project Structure

### Documentation (this feature)

```
specs/001-excalidraw-mcp-server/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Architecture research
├── data-model.md        # Data structures (to be created)
├── quickstart.md        # Getting started guide (to be created)
├── contracts/           # API contracts (to be created)
│   ├── mcp-tools.md
│   ├── http-api.md
│   └── websocket.md
└── tasks.md             # Implementation tasks (to be created)
```

### Source Code (repository root)

```
excalidraw-mcp-server/
├── src/
│   ├── mcp/                      # MCP Server Layer
│   │   ├── server.ts            # MCP server initialization
│   │   ├── tools/               # Tool implementations
│   │   │   ├── createElement.ts
│   │   │   ├── batchCreate.ts
│   │   │   ├── updateElement.ts
│   │   │   ├── deleteElement.ts
│   │   │   ├── queryElements.ts
│   │   │   ├── suggestPosition.ts
│   │   │   ├── saveDiagram.ts
│   │   │   ├── loadDiagram.ts
│   │   │   └── exportDiagram.ts
│   │   └── schemas.ts           # Zod validation schemas
│   │
│   ├── services/                 # Business Logic Layer
│   │   ├── ElementService.ts    # Element CRUD operations
│   │   ├── DiagramService.ts    # Diagram management
│   │   ├── PositioningService.ts # Smart positioning
│   │   └── ValidationService.ts  # Data validation
│   │
│   ├── storage/                  # Storage Layer (Pluggable)
│   │   ├── StorageInterface.ts  # Abstract interface
│   │   ├── MemoryStorage.ts     # In-memory implementation
│   │   └── FileStorage.ts       # File system implementation
│   │
│   ├── http/                     # HTTP/WebSocket Server
│   │   ├── app.ts               # Express app setup
│   │   ├── server.ts            # HTTP server + WebSocket
│   │   ├── routes/              # REST API routes
│   │   │   ├── elements.ts
│   │   │   ├── diagrams.ts
│   │   │   └── health.ts
│   │   └── websocket/           # WebSocket handlers
│   │       ├── connection.ts
│   │       └── broadcast.ts
│   │
│   ├── types/                    # TypeScript Types
│   │   ├── excalidraw.ts        # Excalidraw element types
│   │   ├── diagram.ts           # Diagram types
│   │   ├── mcp.ts               # MCP protocol types
│   │   └── api.ts               # API response types
│   │
│   ├── utils/                    # Utilities
│   │   ├── logger.ts            # Winston logger
│   │   ├── config.ts            # Configuration management
│   │   ├── errors.ts            # Custom error classes
│   │   └── validators.ts        # Common validators
│   │
│   ├── cli.ts                    # CLI entry point
│   └── index.ts                  # Main entry point
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx              # Main React component
│   │   ├── components/          # React components
│   │   │   ├── Canvas.tsx       # Excalidraw canvas
│   │   │   ├── Toolbar.tsx      # Action buttons
│   │   │   └── StatusBar.tsx    # Connection status
│   │   ├── hooks/               # Custom React hooks
│   │   │   ├── useWebSocket.ts  # WebSocket connection
│   │   │   └── useElements.ts   # Element state management
│   │   ├── utils/               # Frontend utilities
│   │   │   └── excalidraw.ts    # Excalidraw helpers
│   │   └── main.tsx             # Entry point
│   ├── index.html
│   └── vite.config.ts
│
├── tests/
│   ├── unit/                     # Unit tests
│   │   ├── services/
│   │   ├── storage/
│   │   └── utils/
│   ├── integration/              # Integration tests
│   │   ├── mcp/
│   │   ├── http/
│   │   └── websocket/
│   ├── e2e/                      # End-to-end tests
│   │   └── scenarios/
│   └── setup.ts                  # Test configuration
│
├── docs/                         # Documentation
│   ├── api/                      # API documentation
│   ├── guides/                   # User guides
│   └── architecture/             # Architecture docs
│
├── .github/
│   └── workflows/                # CI/CD pipelines
│       ├── test.yml
│       ├── build.yml
│       └── publish.yml
│
├── docker/
│   ├── Dockerfile
│   └── docker-compose.yml
│
├── .vscode/
│   ├── launch.json              # Debug configurations
│   └── settings.json            # Workspace settings
│
├── package.json
├── tsconfig.json
├── .eslintrc.json
├── .prettierrc
├── vitest.config.ts
├── README.md
├── CONTRIBUTING.md
├── CODE_OF_CONDUCT.md
├── LICENSE
└── .gitignore
```

**Structure Decision**: Single project structure chosen because:
1. Backend and frontend are tightly coupled (real-time sync)
2. Shared TypeScript types between layers
3. Simpler deployment (single Docker image)
4. Easier development workflow

## Complexity Tracking

*Fill ONLY if Constitution Check has violations that must be justified*

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| N/A | All constitution checks passed | N/A |

## Phase Breakdown

### Phase 0: Research & Planning ✅ COMPLETE

**Objective**: Understand requirements, analyze existing implementation, design architecture

**Deliverables**:
- [x] Feature specification (spec.md)
- [x] Research document (research.md)
- [x] Implementation plan (plan.md)
- [ ] Data model document (data-model.md)
- [ ] API contracts (contracts/)
- [ ] Quickstart guide (quickstart.md)

**Duration**: 2-3 days

### Phase 1: Project Setup & Foundation

**Objective**: Set up project structure, tooling, and core infrastructure

**Key Tasks**:
1. Initialize project with TypeScript, ESLint, Prettier
2. Set up testing framework (Vitest)
3. Configure build system (tsup or tsc)
4. Create project structure (directories, base files)
5. Set up logging infrastructure (Winston)
6. Create configuration management system
7. Define TypeScript types for all entities
8. Set up CI/CD pipeline (GitHub Actions)

**Deliverables**:
- Working build system
- Test infrastructure
- Logging system
- Type definitions
- CI/CD pipeline

**Duration**: 3-4 days

**Success Criteria**:
- `npm run build` produces clean output
- `npm test` runs successfully (even with no tests)
- `npm run lint` passes
- CI pipeline runs on push

### Phase 2: Storage Layer

**Objective**: Implement pluggable storage system

**Key Tasks**:
1. Define StorageInterface with all required methods
2. Implement MemoryStorage (in-memory Map)
3. Implement FileStorage (JSON files)
4. Create storage factory for selecting implementation
5. Add storage tests (unit + integration)
6. Document storage interface

**Deliverables**:
- StorageInterface.ts
- MemoryStorage.ts
- FileStorage.ts
- Storage tests (90% coverage)

**Duration**: 2-3 days

**Success Criteria**:
- Can store and retrieve elements
- Can store and retrieve diagrams
- File storage persists across restarts
- All tests pass

### Phase 3: Service Layer

**Objective**: Implement business logic services

**Key Tasks**:
1. ElementService: CRUD operations for elements
2. DiagramService: Diagram management (save, load, export)
3. PositioningService: Collision detection and suggestions
4. ValidationService: Data validation and sanitization
5. Add comprehensive service tests
6. Document service APIs

**Deliverables**:
- ElementService.ts (90% coverage)
- DiagramService.ts (90% coverage)
- PositioningService.ts (85% coverage)
- ValidationService.ts (95% coverage)

**Duration**: 4-5 days

**Success Criteria**:
- All CRUD operations work correctly
- Collision detection identifies overlaps
- Position suggestions avoid existing elements
- All validation rules enforced
- Services are framework-agnostic

### Phase 4: HTTP/WebSocket Server

**Objective**: Build REST API and real-time WebSocket server

**Key Tasks**:
1. Set up Express app with middleware
2. Implement REST API routes (elements, diagrams, health)
3. Set up WebSocket server
4. Implement connection handling and broadcasting
5. Add request validation middleware
6. Add error handling middleware
7. Add rate limiting
8. Add CORS configuration
9. Add HTTP/WebSocket tests

**Deliverables**:
- Express app with all routes
- WebSocket server with broadcasting
- API tests (75% coverage)
- WebSocket tests (75% coverage)

**Duration**: 4-5 days

**Success Criteria**:
- All REST endpoints work correctly
- WebSocket broadcasts to all clients
- Health check endpoint responds
- Rate limiting prevents abuse
- Error responses are consistent

### Phase 5: MCP Server

**Objective**: Implement MCP protocol server with all tools

**Key Tasks**:
1. Set up MCP server with stdio transport
2. Implement createElement tool
3. Implement batchCreate tool
4. Implement updateElement tool
5. Implement deleteElement tool
6. Implement queryElements tool
7. Implement suggestPosition tool
8. Implement saveDiagram tool
9. Implement loadDiagram tool
10. Implement exportDiagram tool
11. Add MCP tool tests
12. Document all MCP tools

**Deliverables**:
- MCP server with 9 tools
- Tool tests (85% coverage)
- Tool documentation

**Duration**: 5-6 days

**Success Criteria**:
- All tools register correctly
- Tools work with Claude Desktop
- Tools work with Cursor IDE
- All inputs validated
- Detailed error messages
- Tools can be tested independently

### Phase 6: Frontend

**Objective**: Build React frontend with Excalidraw canvas

**Key Tasks**:
1. Set up Vite + React + TypeScript
2. Integrate Excalidraw component
3. Implement WebSocket client
4. Create Canvas component
5. Create Toolbar component (export, import, clear)
6. Create StatusBar component (connection status)
7. Implement element state management
8. Add auto-reconnection logic
9. Add frontend tests
10. Style and polish UI

**Deliverables**:
- React app with Excalidraw
- WebSocket integration
- Export/import functionality
- Connection status display
- Frontend tests

**Duration**: 4-5 days

**Success Criteria**:
- Canvas displays elements correctly
- Real-time updates work
- Export produces valid .excalidraw files
- Import loads files correctly
- Connection status accurate
- Auto-reconnect works

### Phase 7: CLI & Packaging

**Objective**: Create CLI tool and prepare for npm publishing

**Key Tasks**:
1. Create CLI entry point (cli.ts)
2. Add command-line argument parsing
3. Add interactive setup wizard
4. Configure package.json for npm
5. Test npm pack locally
6. Test npx execution
7. Create installation documentation
8. Test on clean systems

**Deliverables**:
- CLI tool
- npm package configuration
- Installation docs

**Duration**: 2-3 days

**Success Criteria**:
- `npm install -g` works
- `npx excalidraw-mcp-server` works
- CLI provides helpful messages
- Package size is reasonable (<10MB)

### Phase 8: Docker Deployment

**Objective**: Create Docker image and compose configuration

**Key Tasks**:
1. Create multi-stage Dockerfile
2. Optimize image size
3. Add health checks
4. Create docker-compose.yml
5. Test Docker build
6. Test Docker run
7. Test Docker Compose
8. Document Docker deployment
9. Publish to Docker Hub

**Deliverables**:
- Dockerfile
- docker-compose.yml
- Docker documentation
- Published Docker image

**Duration**: 2-3 days

**Success Criteria**:
- Image builds successfully
- Image size <200MB
- Health checks work
- Docker Compose starts all services
- WebSocket works in Docker
- Volumes persist data

### Phase 9: Documentation

**Objective**: Create comprehensive documentation

**Key Tasks**:
1. Write README.md
2. Write CONTRIBUTING.md
3. Write CODE_OF_CONDUCT.md
4. Create API documentation
5. Create user guides
6. Create architecture documentation
7. Create troubleshooting guide
8. Add code examples
9. Create video tutorial (optional)

**Deliverables**:
- Complete documentation set
- Code examples
- Troubleshooting guide

**Duration**: 3-4 days

**Success Criteria**:
- README explains project clearly
- Installation instructions work
- API docs cover all endpoints
- Examples are runnable
- Troubleshooting covers common issues

### Phase 10: Testing & Polish

**Objective**: Achieve 80% coverage and polish for release

**Key Tasks**:
1. Add missing unit tests
2. Add missing integration tests
3. Add E2E tests
4. Fix all linting issues
5. Fix all type errors
6. Optimize performance
7. Add missing error handling
8. Review and improve error messages
9. Security audit
10. Performance testing

**Deliverables**:
- 80%+ test coverage
- Zero linting errors
- Zero type errors
- Performance benchmarks
- Security audit report

**Duration**: 4-5 days

**Success Criteria**:
- Test coverage ≥80%
- All tests pass
- No linting errors
- No type errors
- Performance meets goals
- No critical security issues

## Timeline & Milestones

### Milestone 1: Foundation (Weeks 1-2)
- Phase 0: Research ✅
- Phase 1: Project Setup
- Phase 2: Storage Layer

**Deliverable**: Working storage system with tests

### Milestone 2: Core Services (Weeks 3-4)
- Phase 3: Service Layer
- Phase 4: HTTP/WebSocket Server

**Deliverable**: REST API + WebSocket working

### Milestone 3: MCP Integration (Weeks 5-6)
- Phase 5: MCP Server
- Phase 6: Frontend

**Deliverable**: AI agents can create diagrams

### Milestone 4: Deployment (Week 7)
- Phase 7: CLI & Packaging
- Phase 8: Docker Deployment

**Deliverable**: Installable via npm and Docker

### Milestone 5: Release (Week 8)
- Phase 9: Documentation
- Phase 10: Testing & Polish

**Deliverable**: v1.0.0 release ready

**Total Duration**: 8 weeks (40 working days)

## Risk Assessment

### High Risk

| Risk | Impact | Mitigation |
|------|--------|------------|
| MCP tools don't register in npm package | High | Test with `npm pack` early, verify with Claude Desktop |
| WebSocket unstable in Docker | High | Test Docker networking early, use host network mode if needed |
| Performance issues with large diagrams | Medium | Implement pagination, lazy loading, optimize early |

### Medium Risk

| Risk | Impact | Mitigation |
|------|--------|------------|
| Excalidraw API changes | Medium | Pin to specific version, monitor releases |
| Storage layer complexity | Medium | Start with simple implementations, iterate |
| Test coverage difficult to achieve | Medium | Write tests alongside code, not after |

### Low Risk

| Risk | Impact | Mitigation |
|------|--------|------------|
| Documentation takes longer than expected | Low | Start documentation early, iterate |
| CI/CD pipeline issues | Low | Use standard GitHub Actions, test locally |

## Dependencies & Blockers

### External Dependencies
- Excalidraw package stability
- MCP SDK updates
- Node.js/npm ecosystem

### Internal Dependencies
- Storage layer must be complete before services
- Services must be complete before HTTP/MCP servers
- HTTP server must be complete before frontend
- All core features must be complete before packaging

### Potential Blockers
- Excalidraw breaking changes
- MCP protocol changes
- Performance issues requiring architecture changes

## Success Metrics

### Technical Metrics
- ✅ 80%+ test coverage
- ✅ <50ms element creation latency
- ✅ <100ms WebSocket broadcast
- ✅ Support 5000 elements per diagram
- ✅ Zero critical security vulnerabilities

### User Metrics
- ✅ Installation completes in <2 minutes
- ✅ First diagram created in <5 minutes
- ✅ 99.9% uptime over 24 hours
- ✅ Works with Claude Desktop, Cursor IDE

### Project Metrics
- ✅ All constitution principles satisfied
- ✅ Complete documentation
- ✅ Published to npm
- ✅ Published to Docker Hub
- ✅ GitHub repo with CI/CD

## Next Steps

1. **Review & Approve**: Stakeholders review this plan
2. **Create Data Model**: Document all data structures
3. **Create API Contracts**: Define all interfaces
4. **Create Quickstart**: Write getting started guide
5. **Create Tasks**: Break down into specific tasks
6. **Begin Implementation**: Start with Phase 1

---

**Plan Status**: ✅ Ready for Review  
**Last Updated**: 2025-10-25  
**Next Review**: After Phase 1 completion
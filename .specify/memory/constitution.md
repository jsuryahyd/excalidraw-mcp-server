<!--
Sync Impact Report:
- Version change: [INITIAL] → 1.0.0
- New constitution created for Excalidraw MCP Server
- Principles established:
  1. Open Source Excellence - Maintainability and community adoption focus
  2. Deployment Flexibility - Multiple installation methods (npm, Docker)
  3. Code Quality Standards - Comprehensive testing and documentation
  4. Modular Architecture - Clean separation of concerns
  5. Developer Experience - Easy setup and contribution workflow
- Templates status:
  ✅ plan-template.md - Aligned with constitution principles
  ✅ spec-template.md - Aligned with user story approach
  ✅ tasks-template.md - Aligned with testing and quality standards
- Follow-up TODOs: None - all placeholders filled
-->

# Excalidraw MCP Server Constitution

## Core Principles

### I. Open Source Excellence

**Maintainability is paramount.** This project MUST be designed for long-term community adoption and contribution.

- Code MUST be self-documenting with clear naming conventions
- Every module MUST have a single, well-defined responsibility
- Complex logic MUST be accompanied by inline comments explaining the "why"
- Architecture decisions MUST be documented in ADR (Architecture Decision Records) format
- Breaking changes MUST follow semantic versioning with migration guides

**Rationale**: High maintainability enables community contributions, reduces technical debt, and ensures the project can evolve sustainably over time.

### II. Deployment Flexibility

**Multiple deployment options are NON-NEGOTIABLE.** Users MUST be able to install and run the server through their preferred method.

Required deployment methods:
- **npm/npx**: Direct installation via `npm install -g excalidraw-mcp-server` or `npx excalidraw-mcp-server`
- **Docker**: Containerized deployment with official Docker images on Docker Hub
- **Docker Compose**: Pre-configured multi-service setup for development and production
- **Source**: Direct clone and build from repository

Each deployment method MUST:
- Be documented with quickstart guides
- Include configuration examples
- Support environment-based configuration
- Provide health check endpoints
- Include troubleshooting guides

**Rationale**: Deployment flexibility lowers adoption barriers and accommodates diverse user environments and preferences.

### III. Code Quality Standards (NON-NEGOTIABLE)

**Quality gates MUST be enforced before any code merge.**

Mandatory requirements:
- **Testing**: Minimum 80% code coverage with unit, integration, and contract tests
- **Linting**: ESLint with strict TypeScript rules, zero warnings policy
- **Type Safety**: Strict TypeScript mode enabled, no `any` types without justification
- **Formatting**: Prettier with consistent configuration across all files
- **Documentation**: JSDoc comments for all public APIs and exported functions
- **CI/CD**: Automated testing, linting, and build verification on all PRs

Test hierarchy:
1. **Unit tests**: Fast, isolated, test single functions/classes
2. **Integration tests**: Test component interactions and data flow
3. **Contract tests**: Verify MCP protocol compliance and API contracts
4. **E2E tests**: Validate complete user workflows (optional but recommended)

**Rationale**: Consistent quality standards ensure reliability, reduce bugs, and make the codebase approachable for new contributors.

### IV. Modular Architecture

**Clean separation of concerns MUST be maintained throughout the codebase.**

Required structure:
- **Core**: MCP protocol implementation and server lifecycle
- **Handlers**: Request handlers for each MCP tool/resource
- **Services**: Business logic and Excalidraw operations
- **Utils**: Shared utilities and helpers
- **Types**: TypeScript type definitions and interfaces
- **Config**: Configuration management and validation

Architectural rules:
- Handlers MUST NOT contain business logic (delegate to services)
- Services MUST be framework-agnostic and testable in isolation
- Dependencies MUST flow inward (core ← services ← handlers)
- Circular dependencies are FORBIDDEN
- Each module MUST have a clear public API

**Rationale**: Modular architecture improves testability, enables parallel development, and makes the codebase easier to understand and modify.

### V. Developer Experience

**Contributing to the project MUST be straightforward and well-documented.**

Required developer tooling:
- **Setup**: One-command setup script (`npm run setup`)
- **Development**: Hot-reload development server
- **Testing**: Watch mode for tests during development
- **Debugging**: VS Code debug configurations included
- **Scripts**: npm scripts for all common tasks (build, test, lint, format)

Documentation requirements:
- **README.md**: Project overview, quick start, and key features
- **CONTRIBUTING.md**: Contribution guidelines and development workflow
- **CODE_OF_CONDUCT.md**: Community standards and expectations
- **docs/**: Detailed guides for architecture, API, and deployment
- **examples/**: Working examples for common use cases

**Rationale**: Excellent developer experience attracts contributors, reduces onboarding time, and maintains project momentum.

## Deployment Standards

### Package Distribution

**npm package MUST be production-ready and follow best practices:**

- Package name: `excalidraw-mcp-server` (or `@excalidraw/mcp-server` if scoped)
- Semantic versioning strictly enforced
- Minimal dependencies (audit and justify each dependency)
- Tree-shakeable exports where possible
- Include both CommonJS and ESM builds
- Provide TypeScript type definitions
- Include LICENSE file (MIT recommended for open source)
- Comprehensive package.json metadata (keywords, repository, bugs, homepage)

### Docker Standards

**Docker images MUST be optimized and secure:**

- Multi-stage builds to minimize image size
- Non-root user for running the application
- Health check endpoint configured
- Environment variable configuration
- Volume mounts for persistent data
- Security scanning in CI pipeline
- Official images published to Docker Hub
- Version tags: `latest`, `1.x`, `1.x.y`
- Platform support: linux/amd64, linux/arm64

### Configuration Management

**Configuration MUST be flexible and environment-aware:**

- Support for `.env` files (with `.env.example` template)
- Environment variable overrides
- Configuration validation on startup
- Sensible defaults for all optional settings
- Clear error messages for missing required configuration
- Support for configuration files (JSON, YAML)

## Security & Compliance

### Security Requirements

- No hardcoded secrets or credentials
- Input validation on all external data
- Rate limiting on API endpoints
- CORS configuration for web deployments
- Regular dependency security audits
- Vulnerability disclosure policy documented

### Licensing

- All code MUST be licensed under MIT (or compatible open source license)
- Third-party dependencies MUST have compatible licenses
- License headers in source files (optional but recommended)
- NOTICE file for attribution requirements

## Governance

### Amendment Process

1. Propose amendment via GitHub issue with `constitution` label
2. Discuss with maintainers and community (minimum 7 days)
3. Document rationale and impact analysis
4. Update constitution with version bump
5. Update all dependent templates and documentation
6. Announce changes in release notes

### Version Bumping Rules

- **MAJOR**: Backward-incompatible principle changes or removals
- **MINOR**: New principles added or significant expansions
- **PATCH**: Clarifications, wording improvements, typo fixes

### Compliance

- All pull requests MUST verify constitution compliance
- Maintainers MUST enforce principles during code review
- Complexity violations MUST be justified in plan.md
- Regular audits (quarterly) to ensure ongoing compliance

### Conflict Resolution

When principles conflict:
1. Open Source Excellence takes precedence (maintainability first)
2. Code Quality Standards cannot be compromised
3. Deployment Flexibility should be balanced with maintenance burden
4. Document trade-offs and decisions in ADRs

**Version**: 1.0.0 | **Ratified**: 2025-10-25 | **Last Amended**: 2025-10-25

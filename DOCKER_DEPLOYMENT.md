# Docker Deployment Guide

This guide explains how to deploy the Excalidraw MCP Server using Docker and Docker Compose.

## Quick Start

```bash
# Build and start the server
docker-compose up -d

# View logs
docker-compose logs -f

# Stop the server
docker-compose down
```

The server will be available at:
- Frontend: `http://localhost:3000`
- WebSocket: `ws://localhost:3000`
- Health Check: `http://localhost:3000/health`

## Dockerfile

Create a `Dockerfile` in the project root:

```dockerfile
# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY tsconfig.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY src ./src

# Build TypeScript
RUN npm run build

# Build frontend
COPY frontend ./frontend
WORKDIR /app/frontend
RUN npm ci && npm run build

# Production stage
FROM node:18-alpine

WORKDIR /app

# Copy package files and install production dependencies only
COPY package*.json ./
RUN npm ci --only=production

# Copy built files from builder
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/frontend/dist ./frontend/dist

# Create data directory
RUN mkdir -p /app/data && chmod 755 /app/data

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV DATA_DIR=/app/data
ENV DB_PATH=/app/data/diagrams.db

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start server
CMD ["node", "dist/index.js"]
```

## Docker Compose

Create a `docker-compose.yml` file:

```yaml
version: '3.8'

services:
  excalidraw-mcp-server:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: excalidraw-mcp-server
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
      - HOST=0.0.0.0
      - DATA_DIR=/app/data
      - DB_PATH=/app/data/diagrams.db
      - AUTO_SAVE_ENABLED=true
      - AUTO_SAVE_INTERVAL=30000
    volumes:
      # Persist data directory
      - excalidraw-data:/app/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"]
      interval: 30s
      timeout: 3s
      retries: 3
      start_period: 5s

volumes:
  excalidraw-data:
    driver: local
```

## Building the Docker Image

### Build locally

```bash
docker build -t excalidraw-mcp-server:latest .
```

### Build with specific version

```bash
docker build -t excalidraw-mcp-server:1.0.0 .
```

### Build with custom arguments

```bash
docker build \
  --build-arg NODE_VERSION=18 \
  -t excalidraw-mcp-server:latest \
  .
```

## Running the Container

### Basic run

```bash
docker run -d \
  --name excalidraw-mcp-server \
  -p 3000:3000 \
  -v excalidraw-data:/app/data \
  excalidraw-mcp-server:latest
```

### Run with custom environment variables

```bash
docker run -d \
  --name excalidraw-mcp-server \
  -p 3000:3000 \
  -e AUTO_SAVE_ENABLED=true \
  -e AUTO_SAVE_INTERVAL=60000 \
  -v excalidraw-data:/app/data \
  excalidraw-mcp-server:latest
```

### Run with host network (for MCP mode)

```bash
docker run -d \
  --name excalidraw-mcp-server \
  --network host \
  -v excalidraw-data:/app/data \
  excalidraw-mcp-server:latest
```

## Docker Compose Commands

### Start services

```bash
# Start in foreground
docker-compose up

# Start in background
docker-compose up -d

# Start with rebuild
docker-compose up --build
```

### Stop services

```bash
# Stop services
docker-compose stop

# Stop and remove containers
docker-compose down

# Stop and remove containers + volumes
docker-compose down -v
```

### View logs

```bash
# View all logs
docker-compose logs

# Follow logs
docker-compose logs -f

# View last 100 lines
docker-compose logs --tail=100
```

### Scale services

```bash
# Run multiple instances (requires load balancer)
docker-compose up -d --scale excalidraw-mcp-server=3
```

## Environment Variables

Configure the container using environment variables:

```yaml
environment:
  # Server Configuration
  - NODE_ENV=production
  - PORT=3000
  - HOST=0.0.0.0
  
  # Database Configuration
  - DATA_DIR=/app/data
  - DB_PATH=/app/data/diagrams.db
  
  # Auto-save Configuration
  - AUTO_SAVE_ENABLED=true
  - AUTO_SAVE_INTERVAL=30000
  
  # WebSocket Configuration
  - WS_HEARTBEAT_INTERVAL=30000
  - WS_MAX_RETRIES=3
  - WS_RETRY_DELAY=1000
```

## Volume Management

### List volumes

```bash
docker volume ls
```

### Inspect volume

```bash
docker volume inspect excalidraw-data
```

### Backup data

```bash
# Create backup
docker run --rm \
  -v excalidraw-data:/data \
  -v $(pwd):/backup \
  alpine tar czf /backup/excalidraw-backup-$(date +%Y%m%d).tar.gz -C /data .
```

### Restore data

```bash
# Restore from backup
docker run --rm \
  -v excalidraw-data:/data \
  -v $(pwd):/backup \
  alpine tar xzf /backup/excalidraw-backup-20250103.tar.gz -C /data
```

### Clean up volumes

```bash
# Remove unused volumes
docker volume prune

# Remove specific volume
docker volume rm excalidraw-data
```

## Production Deployment

### Using Docker Swarm

```yaml
version: '3.8'

services:
  excalidraw-mcp-server:
    image: excalidraw-mcp-server:latest
    deploy:
      replicas: 3
      update_config:
        parallelism: 1
        delay: 10s
      restart_policy:
        condition: on-failure
        delay: 5s
        max_attempts: 3
    ports:
      - "3000:3000"
    volumes:
      - excalidraw-data:/app/data
    networks:
      - excalidraw-network

volumes:
  excalidraw-data:

networks:
  excalidraw-network:
    driver: overlay
```

Deploy:

```bash
docker stack deploy -c docker-compose.yml excalidraw
```

### Using Kubernetes

Create `k8s-deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: excalidraw-mcp-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: excalidraw-mcp-server
  template:
    metadata:
      labels:
        app: excalidraw-mcp-server
    spec:
      containers:
      - name: excalidraw-mcp-server
        image: excalidraw-mcp-server:latest
        ports:
        - containerPort: 3000
        env:
        - name: NODE_ENV
          value: "production"
        - name: AUTO_SAVE_ENABLED
          value: "true"
        volumeMounts:
        - name: data
          mountPath: /app/data
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 30
        readinessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 5
          periodSeconds: 10
      volumes:
      - name: data
        persistentVolumeClaim:
          claimName: excalidraw-data-pvc
---
apiVersion: v1
kind: Service
metadata:
  name: excalidraw-mcp-server
spec:
  selector:
    app: excalidraw-mcp-server
  ports:
  - protocol: TCP
    port: 80
    targetPort: 3000
  type: LoadBalancer
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: excalidraw-data-pvc
spec:
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 10Gi
```

Deploy:

```bash
kubectl apply -f k8s-deployment.yaml
```

## Monitoring

### Container stats

```bash
docker stats excalidraw-mcp-server
```

### Health check

```bash
curl http://localhost:3000/health
```

### View container logs

```bash
docker logs -f excalidraw-mcp-server
```

## Troubleshooting

### Container won't start

```bash
# Check logs
docker logs excalidraw-mcp-server

# Inspect container
docker inspect excalidraw-mcp-server

# Check if port is in use
lsof -i :3000
```

### Permission issues

```bash
# Fix data directory permissions
docker exec excalidraw-mcp-server chmod -R 755 /app/data
```

### Database locked

```bash
# Stop container
docker-compose down

# Remove database file
docker run --rm -v excalidraw-data:/data alpine rm /data/diagrams.db

# Restart
docker-compose up -d
```

### Out of disk space

```bash
# Clean up Docker
docker system prune -a

# Remove old images
docker image prune -a

# Check disk usage
docker system df
```

## Security Best Practices

1. **Use non-root user:**
   ```dockerfile
   RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001
   USER nodejs
   ```

2. **Scan for vulnerabilities:**
   ```bash
   docker scan excalidraw-mcp-server:latest
   ```

3. **Use secrets for sensitive data:**
   ```yaml
   secrets:
     db_password:
       external: true
   ```

4. **Limit resources:**
   ```yaml
   deploy:
     resources:
       limits:
         cpus: '1'
         memory: 512M
       reservations:
         cpus: '0.5'
         memory: 256M
   ```

## Performance Tuning

### Optimize image size

```dockerfile
# Use multi-stage builds
# Remove dev dependencies
# Use .dockerignore file
```

### Configure Node.js

```yaml
environment:
  - NODE_OPTIONS=--max-old-space-size=512
```

### Enable caching

```yaml
volumes:
  - npm-cache:/root/.npm
```

## CI/CD Integration

### GitHub Actions

```yaml
name: Build and Push Docker Image

on:
  push:
    branches: [ main ]
    tags: [ 'v*' ]

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Build Docker image
        run: docker build -t excalidraw-mcp-server:${{ github.sha }} .
      
      - name: Push to registry
        run: |
          echo ${{ secrets.DOCKER_PASSWORD }} | docker login -u ${{ secrets.DOCKER_USERNAME }} --password-stdin
          docker push excalidraw-mcp-server:${{ github.sha }}
```

## Next Steps

1. Customize the Dockerfile for your needs
2. Set up monitoring and logging
3. Configure backups
4. Implement CI/CD pipeline
5. Set up SSL/TLS for production

For more information, see the main [README.md](./README.md) and [MCP_CLIENT_SETUP.md](./MCP_CLIENT_SETUP.md).
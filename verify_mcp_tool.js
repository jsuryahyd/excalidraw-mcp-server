const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const http = require('http');

// Helper to list diagrams via HTTP to get an ID
function listDiagrams() {
    return new Promise((resolve, reject) => {
        http.get('http://127.0.0.1:3000/api/diagrams/list', (res) => {
            let data = '';
            res.on('data', (chunk) => data += chunk);
            res.on('end', () => {
                try {
                    const result = JSON.parse(data);
                    if (result.success && result.diagrams.length > 0) {
                        resolve(result.diagrams[0].id);
                    } else {
                        reject('No diagrams found');
                    }
                } catch (e) {
                    reject(e);
                }
            });
        }).on('error', reject);
    });
}

async function main() {
    try {
        const diagramId = await listDiagrams();
        console.log(`Found diagram ID: ${diagramId}`);

        // Start MCP server in stdio mode
        const serverProcess = spawn('node', ['dist/index.js', '--mcp'], {
            cwd: process.cwd(),
            env: process.env,
        });

        const transport = new StdioClientTransport({
            command: 'node',
            args: ['dist/index.js', '--mcp'],
        });

        const client = new Client(
            {
                name: 'test-client',
                version: '1.0.0',
            },
            {
                capabilities: {},
            }
        );

        await client.connect(transport);
        console.log('Connected to MCP server');

        // List tools
        const tools = await client.listTools();
        const exportTool = tools.tools.find(t => t.name === 'exportDiagramImage');

        if (!exportTool) {
            throw new Error('exportDiagramImage tool not found');
        }
        console.log('Found exportDiagramImage tool');

        // Call export tool (SVG)
        console.log('Calling exportDiagramImage (SVG)...');
        const svgResult = await client.callTool({
            name: 'exportDiagramImage',
            arguments: {
                id: diagramId,
                format: 'svg',
            },
        });

        if (svgResult.content[0].type !== 'text' || !svgResult.content[0].text.includes('<svg')) {
            throw new Error('Invalid SVG result');
        }
        console.log('SVG export successful');

        // Call export tool (PNG)
        console.log('Calling exportDiagramImage (PNG)...');
        const pngResult = await client.callTool({
            name: 'exportDiagramImage',
            arguments: {
                id: diagramId,
                format: 'png',
            },
        });

        if (pngResult.content[0].type !== 'image' || pngResult.content[0].mimeType !== 'image/png') {
            throw new Error('Invalid PNG result');
        }
        console.log('PNG export successful');

        await client.close();
        console.log('Verification complete!');
        process.exit(0);

    } catch (error) {
        console.error('Verification failed:', error);
        process.exit(1);
    }
}

main();

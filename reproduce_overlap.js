const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StdioClientTransport } = require('@modelcontextprotocol/sdk/client/stdio.js');
const { spawn } = require('child_process');

async function main() {
    try {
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

        // 1. Clear Canvas
        console.log('Clearing canvas...');
        await client.callTool({
            name: 'clearCanvas',
            arguments: {},
        });

        // 2. Create first rectangle
        console.log('Creating first rectangle at (100, 100)...');
        await client.callTool({
            name: 'createRectangle',
            arguments: {
                id: 'rect1',
                x: 100,
                y: 100,
                width: 100,
                height: 100,
            },
        });

        // 3. Create overlapping rectangle
        console.log('Creating overlapping rectangle at (150, 150)...');
        const result = await client.callTool({
            name: 'createRectangle',
            arguments: {
                id: 'rect2',
                x: 150,
                y: 150,
                width: 100,
                height: 100,
            },
        });

        console.log('Result:', JSON.stringify(result, null, 2));

        // Check for warning
        const resultText = result.content[0].text;
        if (resultText.includes('Warning') || resultText.includes('overlap')) {
            console.log('SUCCESS: Warning detected!');
        } else {
            console.log('FAILURE: No warning detected for overlap.');
        }

        await client.close();
        process.exit(0);

    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

main();

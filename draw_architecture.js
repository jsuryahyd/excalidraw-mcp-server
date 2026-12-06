
const http = require('http');

// Helper to create a rectangle
function createRectangle(id, x, y, width, height, label) {
    const rectId = id;
    const textId = id + '-text';

    const rect = {
        id: rectId,
        type: 'rectangle',
        x: x,
        y: y,
        width: width,
        height: height,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: '#ffffff',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: { type: 3 },
        seed: Math.floor(Math.random() * 100000),
        version: 1,
        versionNonce: 0,
        isDeleted: false,
        boundElements: [{ id: textId, type: 'text' }],
        updated: Date.now(),
        link: null,
        locked: false,
    };

    const text = {
        id: textId,
        type: 'text',
        x: x + 10,
        y: y + height / 2 - 10,
        width: width - 20,
        height: 20,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: null,
        seed: Math.floor(Math.random() * 100000),
        version: 1,
        versionNonce: 0,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
        text: label,
        fontSize: 16,
        fontFamily: 1,
        textAlign: 'center',
        verticalAlign: 'middle',
        containerId: rectId,
        originalText: label,
    };

    return [rect, text];
}

// Helper to create an arrow
function createArrow(id, startX, startY, endX, endY, label) {
    const arrowId = id;
    const textId = label ? id + '-text' : null;

    const arrow = {
        id: arrowId,
        type: 'arrow',
        x: startX,
        y: startY,
        width: endX - startX,
        height: endY - startY,
        angle: 0,
        strokeColor: '#000000',
        backgroundColor: 'transparent',
        fillStyle: 'hachure',
        strokeWidth: 1,
        strokeStyle: 'solid',
        roughness: 1,
        opacity: 100,
        groupIds: [],
        frameId: null,
        roundness: { type: 2 },
        seed: Math.floor(Math.random() * 100000),
        version: 1,
        versionNonce: 0,
        isDeleted: false,
        boundElements: null,
        updated: Date.now(),
        link: null,
        locked: false,
        points: [[0, 0], [endX - startX, endY - startY]],
        lastCommittedPoint: null,
        startBinding: null,
        endBinding: null,
        startArrowhead: null,
        endArrowhead: 'arrow',
    };

    const elements = [arrow];

    if (label) {
        const text = {
            id: textId,
            type: 'text',
            x: (startX + endX) / 2 - 20,
            y: (startY + endY) / 2 - 10,
            width: 40,
            height: 20,
            angle: 0,
            strokeColor: '#000000',
            backgroundColor: '#ffffff', // background for readability
            fillStyle: 'solid',
            strokeWidth: 1,
            strokeStyle: 'solid',
            roughness: 1,
            opacity: 100,
            groupIds: [],
            frameId: null,
            roundness: null,
            seed: Math.floor(Math.random() * 100000),
            version: 1,
            versionNonce: 0,
            isDeleted: false,
            boundElements: null,
            updated: Date.now(),
            link: null,
            locked: false,
            text: label,
            fontSize: 14,
            fontFamily: 1,
            textAlign: 'center',
            verticalAlign: 'middle',
            containerId: null,
            originalText: label,
        };
        elements.push(text);
    }

    return elements;
}

// Create Architecture Diagram Elements
const elements = [];

// Frontend
elements.push(...createRectangle('frontend', 100, 100, 200, 100, 'Frontend\n(React + Excalidraw)'));

// Backend
elements.push(...createRectangle('backend', 400, 100, 200, 100, 'Backend\n(Node.js + Express)'));

// MCP Server
elements.push(...createRectangle('mcp', 400, 300, 200, 100, 'MCP Server\n(Stdio)'));

// Storage
elements.push(...createRectangle('storage', 700, 100, 150, 100, 'Storage\n(SQLite + Files)'));

// Connections
elements.push(...createArrow('conn1', 300, 150, 400, 150, 'HTTP / WS'));
elements.push(...createArrow('conn2', 600, 150, 700, 150, 'Read/Write'));
elements.push(...createArrow('conn3', 500, 200, 500, 300, 'Internal'));

// Payload
const payload = JSON.stringify({
    name: 'Architecture Diagram',
    elements: elements,
    appState: { viewBackgroundColor: '#ffffff' }
});

// Send Request
console.log('Sending request to 127.0.0.1:3000...');
const options = {
    hostname: '127.0.0.1',
    port: 3000,
    path: '/api/diagrams/save',
    method: 'POST',
    headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
    }
};

const req = http.request(options, (res) => {
    console.log(`StatusCode: ${res.statusCode}`);

    let data = '';
    res.on('data', (d) => {
        data += d;
    });

    res.on('end', () => {
        console.log('Response:', data);
    });
});

req.on('error', (error) => {
    console.error('Error:', error);
});

req.write(payload);
req.end();
console.log('Request sent.');

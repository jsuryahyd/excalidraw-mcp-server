const http = require('http');
const fs = require('fs');
const path = require('path');

// 1. List diagrams to get an ID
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

// 2. Export diagram in specified format
function exportDiagram(id, format, outputPath) {
    return new Promise((resolve, reject) => {
        console.log(`Exporting ${id} to ${format}...`);
        http.get(`http://127.0.0.1:3000/api/diagrams/${id}/export?format=${format}`, (res) => {
            if (res.statusCode !== 200) {
                reject(`Failed to export: ${res.statusCode}`);
                return;
            }

            const file = fs.createWriteStream(outputPath);
            res.pipe(file);
            file.on('finish', () => {
                file.close();
                console.log(`Saved to ${outputPath}`);
                resolve();
            });
        }).on('error', reject);
    });
}

async function main() {
    try {
        const id = await listDiagrams();
        console.log(`Found diagram ID: ${id}`);

        const outputDir = path.join(__dirname, 'exports');
        if (!fs.existsSync(outputDir)) {
            fs.mkdirSync(outputDir);
        }

        await exportDiagram(id, 'svg', path.join(outputDir, 'diagram.svg'));
        await exportDiagram(id, 'png', path.join(outputDir, 'diagram.png'));
        await exportDiagram(id, 'webp', path.join(outputDir, 'diagram.webp'));

        console.log('Verification complete!');
    } catch (error) {
        console.error('Verification failed:', error);
        process.exit(1);
    }
}

main();

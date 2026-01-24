import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');
const logFile = path.join(rootDir, 'debug-output-2.txt');

// Load .env explicitly
dotenv.config({ path: path.join(rootDir, '.env') });

const logStream = fs.createWriteStream(logFile, { flags: 'a' });

function log(msg) {
    console.log(msg);
    logStream.write(msg + '\n');
}

const pass = process.env.DB_PASSWORD || '';
log(`DB_PASSWORD length: ${pass.length}`);
log(`DB_PASSWORD chars: ${pass.split('').map(c => c.charCodeAt(0)).join(', ')}`);
log(`DB_PASSWORD value: ${pass}`);

async function testConnection() {
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });
        log('✅ Connection Successful!');
        await connection.end();
    } catch (error) {
        log(`❌ Connection Failed: ${error.message}`);
    } finally {
        logStream.end();
    }
}

testConnection();

import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '../.env') });

const logFile = path.join(__dirname, '../debug_log.txt');
function log(msg) {
    console.log(msg);
    fs.appendFileSync(logFile, msg + '\n');
}

async function testConnection() {
    if (fs.existsSync(logFile)) fs.unlinkSync(logFile);

    const connectionConfig = {
        host: process.env.DB_HOST,
        port: parseInt(process.env.DB_PORT || '3306', 10),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
    };

    log('--- Database Connection Diagnostic ---');
    log('Timestamp: ' + new Date().toISOString());
    log('Host: ' + connectionConfig.host);
    log('User: ' + connectionConfig.user);
    log('Port: ' + connectionConfig.port);
    log('Password length: ' + (connectionConfig.password ? connectionConfig.password.length : 0));

    const tests = [
        { name: 'Standard Connection (No SSL)', config: { ...connectionConfig } },
        { name: 'Connection with SSL (No validation)', config: { ...connectionConfig, ssl: { rejectUnauthorized: false } } },
    ];

    for (const test of tests) {
        log(`\nTesting: ${test.name}...`);
        try {
            const connection = await mysql.createConnection(test.config);
            log(`✅ Success: ${test.name}`);
            await connection.end();
        } catch (error) {
            log(`❌ Failed: ${test.name}`);
            log('Error Code: ' + error.code);
            log('Error Message: ' + error.message);
        }
    }
}

testConnection().catch(err => {
    log('CRITICAL ERROR: ' + err.message);
    process.exit(1);
});

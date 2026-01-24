import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load .env explicitly
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.join(__dirname, '..');

dotenv.config({ path: path.join(rootDir, '.env') });

console.log('--- Debugging DB Config ---');
console.log('DB_HOST:', process.env.DB_HOST);
console.log('DB_USER:', process.env.DB_USER);
const pass = process.env.DB_PASSWORD || '';
console.log('DB_PASSWORD length:', pass.length);
console.log('DB_PASSWORD (first 2 chars):', pass.substring(0, 2));
console.log('DB_PASSWORD (last 2 chars):', pass.substring(pass.length - 2));
console.log('---------------------------');

async function testConnection() {
    try {
        console.log('Attempting to connect to database...');
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST,
            user: process.env.DB_USER,
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME,
            port: process.env.DB_PORT || 3306
        });
        console.log('✅ Connection Successful!');
        await connection.end();
    } catch (error) {
        console.error('❌ Connection Failed:', error.message);
        if (error.code === 'ER_ACCESS_DENIED_ERROR') {
            console.log('\nPossible Causes:');
            console.log('1. Password incorrect (check exact characters).');
            console.log('2. User IP not whitelisted on DB server.');
            console.log('3. Username incorrect.');
        }
    }
}

testConnection();

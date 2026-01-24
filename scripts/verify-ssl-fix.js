import { connectDB, getDB } from '../src/db/mysql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const logFile = path.join(__dirname, '../debug_lib_log.txt');

function log(msg) {
    console.log(msg);
    fs.appendFileSync(logFile, msg + '\n');
}

async function verifyFix() {
    if (fs.existsSync(logFile)) fs.unlinkSync(logFile);
    log('--- Library-Based Connection Verification ---');
    log('Timestamp: ' + new Date().toISOString());

    try {
        log('\nTesting connectDB()...');
        const pool = await connectDB();
        log('✅ connectDB() successful');

        log('\nTesting getDB("superadmin")...');
        const superadminPool = await getDB('superadmin');
        log('✅ getDB("superadmin") successful');

        log('\nTesting getDB("nonexistent")...');
        try {
            await getDB('nonexistent');
            log('✅ getDB("nonexistent") successful (or handled)');
        } catch (e) {
            log('ℹ️ getDB("nonexistent") caught expected error: ' + e.message);
        }

        log('\n--- VERIFICATION SUCCESSFUL ---');
    } catch (error) {
        log('\n❌ VERIFICATION FAILED');
        log('Error Code: ' + error.code);
        log('Error Message: ' + error.message);
        process.exit(1);
    }
}

verifyFix().catch(err => {
    log('CRITICAL ERROR: ' + err.message);
    process.exit(1);
});

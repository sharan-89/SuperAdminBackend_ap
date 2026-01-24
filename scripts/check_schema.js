import { getCandidatesCollection } from '../src/db/index.js';
import { connectDB } from '../src/db/index.js';

async function checkSchema() {
    try {
        const pool = await connectDB();
        const [rows] = await pool.query("SHOW COLUMNS FROM candidates LIKE 'is_deleted'");
        console.log('Column check result:', rows);

        if (rows.length === 0) {
            console.log('Adding is_deleted column...');
            await pool.query("ALTER TABLE candidates ADD COLUMN is_deleted TINYINT(1) DEFAULT 0");
            console.log('Column added.');
        } else {
            console.log('Column already exists.');
        }
    } catch (e) {
        console.error('Error:', e);
    }
    process.exit(0);
}

checkSchema();


import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'superadmin'
};

async function inspectSchema() {
    let connection;
    try {
        connection = await mysql.createConnection(config);
        console.log('🔌 Connected to database:', config.database);

        const columnsToCheck = ['type', 'user_id', 'entity_id', 'status', 'outcome'];
        console.log('\n🔍 Checking verifications constraints for:', columnsToCheck.join(', '));

        for (const col of columnsToCheck) {
            const [rows] = await connection.execute(`SHOW COLUMNS FROM verifications LIKE '${col}'`);
            if (rows.length > 0) {
                console.log(`Column '${col}': Nullable=${rows[0].Null}, Default=${rows[0].Default}`);
            } else {
                console.log(`Column '${col}' does not exist.`);
            }
        }

    } catch (error) {
        console.error('❌ Error inspecting schema:', error);
    } finally {
        if (connection) await connection.end();
    }
}

inspectSchema();

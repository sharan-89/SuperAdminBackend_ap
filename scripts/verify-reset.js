
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import fs from 'fs';
dotenv.config();

async function verify() {
    let output = '--- Database Verification ---\n';
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME || 'superadmin'
        });

        const [tables] = await connection.execute('SHOW TABLES');
        output += 'Current Tables: ' + JSON.stringify(tables, null, 2) + '\n';

        for (const tableRow of tables) {
            const tableName = Object.values(tableRow)[0];
            const [schema] = await connection.execute(`DESCRIBE ${tableName}`);
            output += `\nSchema for ${tableName}:\n` + JSON.stringify(schema, null, 2) + '\n';
        }

        await connection.end();
    } catch (error) {
        output += 'Verification Error: ' + error.message + '\n';
    }
    fs.writeFileSync('verification_report.txt', output);
    console.log('Report written to verification_report.txt');
}

verify();

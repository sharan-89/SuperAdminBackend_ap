import mysql from 'mysql2/promise';
import fs from 'fs';

async function testLocal() {
    const logFile = 'local-db-test.log';
    const log = (msg) => {
        console.log(msg);
        fs.appendFileSync(logFile, msg + '\n');
    };

    log(`--- Test Run at ${new Date().toISOString()} ---`);
    log('Testing localhost, user: root, password: [HIDDEN]');

    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Srav@2005',
        });
        log('✅ Sanity Check: Local Connection Successful!');

        const [rows] = await connection.execute('SHOW DATABASES');
        log('Databases available: ' + rows.map(r => r.Database).join(', '));

        await connection.end();
    } catch (error) {
        log('❌ Connection Failed: ' + error.message);
        log('Code: ' + error.code);
    }
}

testLocal();

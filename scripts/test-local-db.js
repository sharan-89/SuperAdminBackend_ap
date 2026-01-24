import mysql from 'mysql2/promise';

async function testLocal() {
    console.log('Testing local MySQL connection (localhost, user: root)...');
    try {
        const connection = await mysql.createConnection({
            host: 'localhost',
            user: 'root',
            password: 'Srav@2005',
        });
        console.log('✅ Local Connection Successful!');
        await connection.end();
    } catch (error) {
        console.error('❌ Local Connection Failed:', error.message);
    }
}

testLocal();

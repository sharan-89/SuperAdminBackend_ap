
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
dotenv.config();

async function resetDatabase() {
    console.log('Connecting with:', {
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        database: process.env.DB_NAME || 'superadmin'
    });

    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD, // Dotenv handles quotes if they wrap the value
        database: process.env.DB_NAME || 'superadmin'
    });

    console.log('🔄 Connected to database. Dropping outdated tables...');

    const tablesToDrop = [
        'verification_criminal',
        'verification_emergency_contacts',
        'verification_experience',
        'verification_education',
        'verification_personal_details',
        'verification_identification_details',
        'verifications',
        'candidatelogin',
        'candidates'
    ];

    // Disable foreign key checks to allow dropping tables with dependencies
    await connection.execute('SET FOREIGN_KEY_CHECKS = 0');

    for (const table of tablesToDrop) {
        try {
            await connection.execute(`DROP TABLE IF EXISTS ${table}`);
            console.log(`✅ Dropped table: ${table}`);
        } catch (error) {
            console.error(`❌ Error dropping table ${table}:`, error.message);
        }
    }

    await connection.execute('SET FOREIGN_KEY_CHECKS = 1');

    console.log('\n✨ Database reset complete!');
    console.log('🚀 Restart your server (npm start) to recreate the tables with the correct schema.');

    await connection.end();
}

resetDatabase().catch(err => {
    console.error('💥 Failed to reset database:', err.message);
    console.error(err.stack);
    process.exit(1);
});

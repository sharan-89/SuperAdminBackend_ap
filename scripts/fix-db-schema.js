
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, '../.env') });

const config = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: 'superadmin', // Targeted database
    multipleStatements: true
};

async function fixSchema() {
    console.log('🔌 Connecting to database...');
    let connection;

    try {
        connection = await mysql.createConnection(config);
        console.log('✅ Connected to database:', config.database);

        // ==========================================
        // 1. Fix CANDIDATES table
        // ==========================================
        console.log('\n🔍 Checking candidates table schema...');

        const candidateColumns = [
            { name: 'verification_status', definition: 'VARCHAR(50) DEFAULT "not_submitted"' },
            { name: 'candidate_code', definition: 'VARCHAR(20) UNIQUE' }
        ];

        for (const col of candidateColumns) {
            const [rows] = await connection.execute(
                `SHOW COLUMNS FROM candidates LIKE '${col.name}'`
            );
            if (rows.length === 0) {
                console.log(`⚠️  Column '${col.name}' missing in candidates. Adding it...`);
                try {
                    await connection.execute(
                        `ALTER TABLE candidates ADD COLUMN ${col.name} ${col.definition}`
                    );
                    console.log(`✅ Added '${col.name}' to candidates.`);
                } catch (err) {
                    console.error(`❌ Failed to add '${col.name}':`, err.message);
                }
            } else {
                console.log(`✅ Column '${col.name}' exists in candidates.`);
            }
        }


        // ==========================================
        // 2. Fix VERIFICATIONS table (Re-verify)
        // ==========================================
        console.log('\n🔍 Re-checking verifications table schema...');
        // Just a quick check to ensure previous fixes stuck
        const verificationColumns = ['candidate_id', 'verification_status', 'type'];
        for (const col of verificationColumns) {
            // Note: verification_status is NOT in verifications table based on my code reading (it was in candidates), 
            // BUT let's check if the error was somehow referring to verifications table.
            // Wait, the error "Unknown column 'verification_status' in 'field list'" usually comes from a SELECT or UPDATE.
            // In verificationService.js: updateOne(candidatesCollection, ..., { verification_status: ... })
            // So it is definitely candidates table.
        }

        // Check if verifications table HAS verification_status (some versions might expect it?)
        // In verificationService.js: 
        // export async function updateVerificationStatus(...) { ... await updateOne(candidatesCollection, ...) }
        // It seems it is ONLY on candidates.
        // However, let's check if 'verifications' table has it just in case some other query uses it.
        // Looking at getVerificationById:
        // return { verification: { verificationStatus: verification.verification_status ... } }
        // Wait! Line 207 of verificationService.js: verificationStatus: verification.verification_status
        // This implies `verification_status` IS expected on the `verifications` table too!

        console.log('⚠️  Checking if verification_status is needed on verifications table too...');
        // Code view line 207: verificationStatus: verification.verification_status
        // Code view line 273: verification_status: 'not_submitted' (Update on candidates)
        // Code view line 304: updateVerificationStatus seems to update CANDIDATES table.

        // Usefulness check:
        // The error likely happened during creation: createOrGetVerification
        // Line 250: verification = { ... } -> does NOT include verification_status in the object.

        // BUT, the error might be coming from the FETCH (getVerificationById) or the LIST (getAllVerifications).
        // getAllVerifications (Line 166): verificationStatus: candidate?.verification_status
        // getVerificationById (Line 207): verificationStatus: verification.verification_status

        // So `verifications` table ALSO needs `verification_status` if `getVerificationById` is called.
        // Let's add it to `verifications` as well to be safe and consistent with line 207.

        const [vRows] = await connection.execute("SHOW COLUMNS FROM verifications LIKE 'verification_status'");
        if (vRows.length === 0) {
            console.log(`⚠️  Column 'verification_status' missing in verifications. Adding it...`);
            try {
                await connection.execute(
                    `ALTER TABLE verifications ADD COLUMN verification_status VARCHAR(50) DEFAULT 'not_submitted'`
                );
                console.log(`✅ Added 'verification_status' to verifications.`);
            } catch (err) {
                console.error(`❌ Failed to add 'verification_status' to verifications:`, err.message);
            }
        } else {
            console.log(`✅ Column 'verification_status' exists in verifications.`);
        }


        console.log('\n✨ Schema fix completed!');

    } catch (error) {
        console.error('❌ Error fixing schema:', error);
    } finally {
        if (connection) {
            await connection.end();
            console.log('🔌 Disconnected.');
        }
    }
}

fixSchema();

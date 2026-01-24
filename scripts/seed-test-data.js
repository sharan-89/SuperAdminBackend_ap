
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
dotenv.config();

async function addTestCandidate() {
    console.log('--- Adding Perfect Test Candidate ---');
    try {
        const connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD,
            database: process.env.DB_NAME || 'superadmin'
        });

        const candidateId = uuidv4();
        const candidateCode = 'CAN_PERFECT_001';

        // Insert test candidate
        await connection.execute(
            'INSERT INTO candidates (id, candidate_code, name, email, phone_number, status) VALUES (?, ?, ?, ?, ?, ?)',
            [candidateId, candidateCode, 'John Doe', 'john.doe@example.com', '9876543210', 'active']
        );
        console.log(`✅ Created candidate: ${candidateId} (${candidateCode})`);

        // Create verification record
        const verificationId = uuidv4();
        const verificationCode = 'VER_PERFECT_001';
        await connection.execute(
            'INSERT INTO verifications (id, verification_code, candidate_id, verification_status) VALUES (?, ?, ?, ?)',
            [verificationId, verificationCode, candidateId, 'pending']
        );
        console.log(`✅ Created verification: ${verificationId} (${verificationCode})`);

        // Add identification details
        const idDetailsId = uuidv4();
        await connection.execute(
            `INSERT INTO verification_identification_details 
       (id, verification_id, candidate_id, identification_type, document_number, full_name, date_of_birth, father_name, address, is_verified) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [idDetailsId, verificationId, candidateId, 'pan', 'ABCDE1234F', 'John Doe PAN', '1990-01-01', 'Richard Doe', '123 Main St, City, Country', 0]
        );
        console.log(`✅ Created identification details: ${idDetailsId}`);

        console.log('\n🚀 Perfect test data seeded!');
        console.log(`GET http://localhost:5000/verifications/${verificationId}/identification`);

        await connection.end();
    } catch (error) {
        console.error('Error seeding test data:', error.message);
    }
}

addTestCandidate();

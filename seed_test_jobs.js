/**
 * Seed script to create 20 Internal and 20 External jobs
 * Run with: node seed_test_jobs.js
 */
import dotenv from 'dotenv';
dotenv.config();

import { connectDB, closeDB, getUsersCollection } from './src/db/index.js';
import { createJob } from './src/services/jobService.js';

// Pre-define user settings
const TENANT_ID = 'superadmin';
const SUPERADMIN_EMAIL = process.env.SUPERADMIN_EMAIL || 'superadmin@admin.com';

async function seedTestJobs() {
    try {
        console.log('Connecting to database...');
        await connectDB();

        // 1. Get a valid User ID (needed for created_by field)
        const usersCollection = await getUsersCollection();
        const superAdmin = await usersCollection.findOne({ email: SUPERADMIN_EMAIL });

        if (!superAdmin) {
            console.error('❌ Superadmin user not found! Please run seedSuperAdmin.js first.');
            process.exit(1);
        }

        const userId = superAdmin._id.toString();
        console.log(`Using User ID: ${userId}`);

        // 2. Generate Internal Jobs (20)
        console.log('\nCreating 20 Internal Jobs...');
        for (let i = 1; i <= 20; i++) {
            const jobData = {
                title: `Internal Developer Role ${i}`,
                company: `Tech Corp ${String.fromCharCode(65 + (i % 5))}`, // A, B, C, D, E
                category: 'Engineering',
                jobType: 'Full-time',
                workMode: i % 2 === 0 ? 'Remote' : 'On-site',
                location: i % 3 === 0 ? 'Bangalore' : 'Hyderabad',
                experienceMin: 2,
                experienceMax: 5,
                openings: 5,
                ctcMin: 1000000 + (i * 100000),
                ctcMax: 2000000 + (i * 100000),
                description: `This is an internal test job description for role ${i}.`,
                skills: 'React, Node.js, SQL',
                education: 'B.Tech',
                benefits: 'Health Insurance',
                tags: 'Urgent',
                priority: 'High',
                deadline: '2026-12-31',
                applyMethod: 'Internal',
                jobStatus: 'Active',
                showToCandidates: true,
                visibleFields: { ctc: true, company: true }
            };

            await createJob(TENANT_ID, jobData, userId);
            process.stdout.write('.'); // Progress indicator
        }
        console.log(' Done!');

        // 3. Generate External Jobs (20)
        console.log('\nCreating 20 External Jobs...');
        for (let i = 1; i <= 20; i++) {
            const jobData = {
                title: `External Consultant Role ${i}`,
                company: `Global Client ${String.fromCharCode(88 + (i % 3))}`, // X, Y, Z
                category: 'Consulting',
                jobType: 'Contract',
                workMode: 'Hybrid',
                location: i % 2 === 0 ? 'Mumbai' : 'Delhi',
                experienceMin: 5,
                experienceMax: 10,
                openings: 1,
                ctcMin: 2500000,
                ctcMax: 4000000,
                description: `This is an external test job description for role ${i}. Candidates redirected.`,
                skills: 'Strategy, Management, Analytics',
                priority: 'Medium',
                deadline: '2026-11-30',
                applyMethod: 'External',
                applicationLink: `https://example.com/apply/job-${i}`,
                jobStatus: 'Active',
                showToCandidates: true
            };

            await createJob(TENANT_ID, jobData, userId);
            process.stdout.write('.'); // Progress indicator
        }
        console.log(' Done!');

        console.log('\n✅ Successfully created 40 Test Jobs (20 Internal, 20 External)');

    } catch (error) {
        console.error('\n❌ Error seeding jobs:', error);
    } finally {
        await closeDB();
    }
}

seedTestJobs()
    .then(() => {
        process.exit(0);
    })
    .catch((error) => {
        console.error('Script failed:', error);
        process.exit(1);
    });

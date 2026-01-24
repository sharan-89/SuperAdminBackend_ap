import { getDB, find } from './src/db/mysql.js';

async function debug() {
    console.log('Starting debug script...');
    try {
        console.log('Connecting to superadmin DB...');
        const db = await getDB('superadmin');
        console.log('Connected. Fetching users...');
        const usersCollection = { pool: db, table: 'users' };
        const users = await find(usersCollection, {});
        console.log(`Found ${users.length} users in superadmin database:`);
        users.forEach(u => {
            console.log(`- ID: ${u.id}, Email: ${u.email}, Username: ${u.username}, Status: ${u.status}`);
        });

        console.log('\nFetching organizations...');
        const organizationsCollection = { pool: db, table: 'organizations' };
        const orgs = await find(organizationsCollection, {});
        console.log(`Found ${orgs.length} organizations in superadmin database:`);
        orgs.forEach(o => {
            console.log(`- ID: ${o.id}, OrgId: ${o.organizationId}, TenantId: ${o.tenantId}, Name: ${o.name}`);
        });

        console.log('\nDone.');
        process.exit(0);
    } catch (error) {
        console.error('Error debugging DB:', error);
        process.exit(1);
    }
}

debug();

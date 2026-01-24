import { getUsersCollection } from '../src/db/index.js';
import { findOne } from '../src/db/mysql.js';
import fs from 'fs';

async function check() {
    try {
        const col = await getUsersCollection('superadmin');
        const user = await findOne(col, { email: 'superadmin@exe.in' });

        console.log('=== SuperAdmin User Details ===');
        console.log('Email:', user?.email);
        console.log('ID:', user?.id);
        console.log('user_type:', user?.user_type);
        console.log('Username:', user?.username);
        console.log('Full user object:', JSON.stringify(user, null, 2));

        fs.writeFileSync('debug_user_type.json', JSON.stringify(user, null, 2));
        console.log('\n✅ User details saved to debug_user_type.json');
    } catch (e) {
        console.error('❌ Error:', e.message);
        fs.writeFileSync('debug_user_type_error.log', e.stack);
    }
    process.exit(0);
}

check();

import { getUsersCollection, findOne } from './src/db/mysql.js';
import fs from 'fs';

async function check() {
    try {
        const col = await getUsersCollection('superadmin');
        const user = await findOne(col, { email: 'superadmin@exe.in' });
        fs.writeFileSync('debug_user_final.json', JSON.stringify({
            user,
            userType: user?.user_type || user?.userType,
            availableKeys: user ? Object.keys(user) : []
        }, null, 2));
        console.log('Debug info written to debug_user_final.json');
    } catch (e) {
        fs.writeFileSync('debug_error.log', e.stack);
        console.error('Debug script failed', e);
    }
    process.exit(0);
}
check();

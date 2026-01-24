import { getUsersCollection, findOne } from './src/db/mysql.js';
import fs from 'fs';

async function check() {
    try {
        const col = await getUsersCollection('superadmin');
        const user = await findOne(col, { email: 'superadmin@exe.in' });
        fs.writeFileSync('debug_role_check.json', JSON.stringify(user, null, 2));
    } catch (e) {
        fs.writeFileSync('debug_role_check_error.log', e.stack);
    }
    process.exit(0);
}
check();

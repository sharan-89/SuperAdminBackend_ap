import { getUsersCollection, getRolesCollection, getUserRolesCollection, findOne, find } from './src/db/mysql.js';
import fs from 'fs';

async function checkSuperadminSetup() {
    try {
        // 1. Check user
        const usersCol = await getUsersCollection('superadmin');
        const user = await findOne(usersCol, { email: 'superadmin@exe.in' });

        // 2. Check roles
        const rolesCol = await getRolesCollection('superadmin');
        const allRoles = await find(rolesCol, {});

        // 3. Check user_roles
        const userRolesCol = await getUserRolesCollection('superadmin');
        const userRoles = user ? await find(userRolesCol, { user_id: user.id }) : [];

        const result = {
            user: user ? {
                id: user.id,
                email: user.email,
                user_type: user.user_type,
                status: user.status
            } : null,
            roles: allRoles.map(r => ({
                id: r.id,
                name: r.name,
                status: r.status
            })),
            userRoles: userRoles.map(ur => ({
                user_id: ur.user_id,
                role_id: ur.role_id
            }))
        };

        fs.writeFileSync('superadmin_check.json', JSON.stringify(result, null, 2));
        console.log('Check complete. See superadmin_check.json');
    } catch (e) {
        fs.writeFileSync('superadmin_check_error.txt', e.stack);
        console.error('Error:', e.message);
    }
    process.exit(0);
}

checkSuperadminSetup();

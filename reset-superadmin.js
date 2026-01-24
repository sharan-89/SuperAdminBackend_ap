import { getUsersCollection, findOne, updateOne } from './src/db/mysql.js';
import bcrypt from 'bcrypt';

async function resetSuperAdmin() {
    try {
        console.log('Resetting superadmin password...');
        const usersCollection = await getUsersCollection('superadmin');
        const email = 'superadmin@exe.in';
        const newPassword = 'Admin@123';

        const user = await findOne(usersCollection, { email });
        if (!user) {
            console.log(`User ${email} not found!`);
            process.exit(1);
        }

        const passwordHash = await bcrypt.hash(newPassword, 10);
        await updateOne(usersCollection, { id: user.id }, { password_hash: passwordHash, status: 'active' });

        console.log(`✅ Password reset successfully for ${email}`);
        process.exit(0);
    } catch (error) {
        console.error('Error resetting password:', error);
        process.exit(1);
    }
}

resetSuperAdmin();

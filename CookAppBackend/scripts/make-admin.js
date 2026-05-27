/**
 * Script tạo/set admin user.
 * Chạy: node scripts/make-admin.js <email> <mat_khau_manh>
 * 
 * Nếu email chưa tồn tại -> tạo mới với mật khẩu được truyền khi chạy script.
 * Nếu email đã tồn tại → set role = 'admin'
 */
require('dotenv').config();
const bcrypt = require('bcryptjs');
const { User, sequelize } = require('../models');

async function main() {
    const email = process.argv[2];
    const initialPassword = process.argv[3] || process.env.ADMIN_INITIAL_PASSWORD;
    if (!email) {
        throw new Error('Cần truyền email quản trị: node scripts/make-admin.js <email> <mat_khau_manh>');
    }
    
    await sequelize.sync({ alter: true });

    let user = await User.findOne({ where: { email } });
    
    if (user) {
        user.role = 'admin';
        await user.save();
        console.log(`✅ User "${email}" đã được set thành Admin!`);
    } else {
        if (!initialPassword || initialPassword.length < 8) {
            throw new Error('Tài khoản admin mới cần mật khẩu tối thiểu 8 ký tự.');
        }
        const hashedPassword = await bcrypt.hash(initialPassword, 10);
        user = await User.create({
            email,
            password: hashedPassword,
            fullName: 'CookApp Admin',
            role: 'admin'
        });
        console.log(`✅ Đã tạo admin mới: ${email}`);
    }

    console.log(`   ID: ${user.id}, Role: ${user.role}`);
    process.exit(0);
}

main().catch(e => { console.error('❌', e.message); process.exit(1); });

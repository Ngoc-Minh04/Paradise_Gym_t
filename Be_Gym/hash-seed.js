import bcrypt from 'bcryptjs';
import db from './src/config/db.js';

const hashPassword = async (password) => {
    return await bcrypt.hash(password, 12);
};

const updateSeedPasswords = async () => {
    console.log('🔄 Đang cập nhật mật khẩu cho dữ liệu mẫu...');
    const password = '123456';
    const hash = await hashPassword(password);

    try {
        const users = db.prepare('SELECT id FROM tai_khoan').all();
        
        const stmt = db.prepare('UPDATE tai_khoan SET mat_khau_hash = ? WHERE id = ?');
        
        for (const user of users) {
            stmt.run(hash, user.id);
        }

        console.log('✅ Đã cập nhật mật khẩu cho tất cả tài khoản mẫu thành "123456"');
    } catch (error) {
        console.error('❌ Lỗi cập nhật mật khẩu:', error);
    } finally {
        process.exit(0);
    }
};

updateSeedPasswords();

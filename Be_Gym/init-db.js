import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, 'database', 'paradise_gym.db');
const sqlPath = path.join(__dirname, '..', 'paradise_gym_v2.sql');

async function initDB() {
    console.log('🚀 Đang khởi tạo Database...');

    // Xóa DB cũ nếu tồn tại (để reset sạch sẽ)
    if (fs.existsSync(dbPath)) {
        console.log('⚠️ Đang xóa Database cũ...');
        fs.unlinkSync(dbPath);
    }

    const db = new Database(dbPath, { verbose: console.log });

    try {
        const sql = fs.readFileSync(sqlPath, 'utf8');
        
        // better-sqlite3 exec có thể chạy nhiều câu lệnh cùng lúc
        db.exec(sql);

        console.log('✅ Khởi tạo Database thành công!');
    } catch (error) {
        console.error('❌ Lỗi khởi tạo Database:', error);
    } finally {
        db.close();
    }
}

initDB();

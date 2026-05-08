import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = process.env.DB_PATH || path.join(__dirname, '../../database/paradise_gym.db');

const db = new Database(dbPath, {
    // verbose: process.env.NODE_ENV === 'development' ? console.log : null
});

// Bật chế độ WAL để tối ưu việc ghi đồng thời
db.pragma('journal_mode = WAL');

console.log(`📂 Kết nối Database thành công: ${dbPath}`);

export default db;

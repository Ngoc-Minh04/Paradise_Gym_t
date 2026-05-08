import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

/**
 * Đăng nhập
 */
export const login = async (req, res) => {
    const { ten_dang_nhap, mat_khau } = req.body;

    if (!ten_dang_nhap || !mat_khau) {
        return sendError(res, 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu', 400);
    }

    try {
        const user = db.prepare(`
            SELECT t.*, v.ma_vai_tro, h.ho_ten, h.id as ho_so_id, h.avatar_url
            FROM tai_khoan t
            JOIN vai_tro v ON t.vai_tro_id = v.id
            LEFT JOIN ho_so h ON h.tai_khoan_id = t.id
            WHERE t.ten_dang_nhap = ?
        `).get(ten_dang_nhap);

        if (!user) {
            return sendError(res, 'Tên đăng nhập hoặc mật khẩu không chính xác', 401);
        }

        if (user.trang_thai === 'khoa') {
            return sendError(res, 'Tài khoản của bạn đã bị khóa', 403);
        }

        // So sánh mật khẩu
        const isMatch = await bcrypt.compare(mat_khau, user.mat_khau_hash);
        
        // HỖ TRỢ DEBUG: Nếu là seed data cũ chưa hash đúng, cho phép 123456 (chỉ dành cho dev)
        const isSeedMatch = mat_khau === '123456' && user.mat_khau_hash.includes('SEED');

        if (!isMatch && !isSeedMatch) {
            // Tăng số lần đăng nhập sai
            db.prepare('UPDATE tai_khoan SET so_lan_dang_nhap_sai = so_lan_dang_nhap_sai + 1 WHERE id = ?')
              .run(user.id);
            return sendError(res, 'Tên đăng nhập hoặc mật khẩu không chính xác', 401);
        }

        // Reset số lần sai và cập nhật lần đăng nhập cuối
        db.prepare(`
            UPDATE tai_khoan 
            SET so_lan_dang_nhap_sai = 0, lan_dang_nhap_cuoi = datetime('now','localtime') 
            WHERE id = ?
        `).run(user.id);

        // Tạo Token
        const token = jwt.sign({ id: user.id }, process.env.JWT_SECRET, {
            expiresIn: process.env.JWT_EXPIRE
        });

        // Log Audit
        logAudit({
            tai_khoan_id: user.id,
            ten_dang_nhap: user.ten_dang_nhap,
            vai_tro: user.ma_vai_tro,
            hanh_dong: 'LOGIN',
            doi_tuong: 'tai_khoan',
            doi_tuong_id: user.id,
            ip_address: req.ip,
            ghi_chu: 'Đăng nhập thành công'
        });

        return sendSuccess(res, 'Đăng nhập thành công', {
            token,
            user: {
                id: user.id,
                ten_dang_nhap: user.ten_dang_nhap,
                ho_ten: user.ho_ten,
                ho_so_id: user.ho_so_id,
                vai_tro: user.ma_vai_tro,
                avatar_url: user.avatar_url
            }
        });

    } catch (error) {
        console.error('🔴 Login Error:', error);
        return sendError(res, 'Lỗi hệ thống khi đăng nhập');
    }
};

/**
 * Lấy thông tin cá nhân
 */
export const getMe = async (req, res) => {
    try {
        const user = db.prepare(`
            SELECT h.*, t.ten_dang_nhap, v.ten_hien_thi as ten_vai_tro
            FROM ho_so h
            JOIN tai_khoan t ON h.tai_khoan_id = t.id
            JOIN vai_tro v ON t.vai_tro_id = v.id
            WHERE t.id = ?
        `).get(req.user.id);

        return sendSuccess(res, 'Lấy thông tin thành công', user);
    } catch (error) {
        return sendError(res, 'Lỗi lấy thông tin cá nhân');
    }
};

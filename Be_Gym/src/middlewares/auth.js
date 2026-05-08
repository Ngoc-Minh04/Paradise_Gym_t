import jwt from 'jsonwebtoken';
import { sendError } from '../utils/response.js';
import db from '../config/db.js';

/**
 * Middleware xác thực Token JWT
 */
export const protect = (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
        return sendError(res, 'Bạn không có quyền truy cập, vui lòng đăng nhập', 401);
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Lấy thông tin tài khoản và vai trò từ DB
        const user = db.prepare(`
            SELECT t.id, t.ten_dang_nhap, t.vai_tro_id, v.ma_vai_tro, v.quyen_json, h.id as ho_so_id, h.ho_ten
            FROM tai_khoan t
            JOIN vai_tro v ON t.vai_tro_id = v.id
            LEFT JOIN ho_so h ON h.tai_khoan_id = t.id
            WHERE t.id = ? AND t.trang_thai = 'hoat_dong'
        `).get(decoded.id);

        if (!user) {
            return sendError(res, 'Tài khoản không tồn tại hoặc đã bị khóa', 401);
        }

        // Gắn thông tin user vào request
        req.user = {
            id: user.id,
            ten_dang_nhap: user.ten_dang_nhap,
            vai_tro: user.ma_vai_tro,
            ho_so_id: user.ho_so_id,
            ho_ten: user.ho_ten,
            permissions: JSON.parse(user.quyen_json || '{}')
        };

        next();
    } catch (error) {
        return sendError(res, 'Token không hợp lệ hoặc đã hết hạn', 401);
    }
};

/**
 * Middleware phân quyền dựa trên permissions
 * @param {string} module - Tên module (ho_so, goi_tap, ...)
 * @param {string} action - Hành động (read, create, update, delete, read_own, ...)
 */
export const authorize = (module, action) => {
    return (req, res, next) => {
        const { permissions, vai_tro } = req.user;

        // Admin có mọi quyền
        if (vai_tro === 'admin') return next();

        const modulePermissions = permissions[module] || [];

        if (modulePermissions.includes(action)) {
            return next();
        }

        // Kiểm tra quyền read_own cho các vai trò hạn chế
        if (action === 'read' && modulePermissions.includes('read_own')) {
            return next();
        }

        return sendError(res, 'Bạn không có quyền thực hiện hành động này', 403);
    };
};

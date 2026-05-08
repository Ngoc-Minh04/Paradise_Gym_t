import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Ghi nhận lượt vào/ra (Check-in/out)
 */
export const checkInOut = (req, res) => {
    const { ho_so_id, loai, phuong_thuc, ghi_chu } = req.body;

    if (!loai) return sendError(res, 'Thiếu loại (vao/ra)', 400);

    try {
        const result = db.prepare(`
            INSERT INTO luot_vao_ra (ho_so_id, loai, phuong_thuc, ghi_chu)
            VALUES (?, ?, ?, ?)
        `).run(ho_so_id || null, loai, phuong_thuc || 'the_tu', ghi_chu || '');

        return sendSuccess(res, `Ghi nhận lượt ${loai} thành công`, { id: result.lastInsertRowid });
    } catch (error) {
        return sendError(res, 'Lỗi khi ghi nhận lượt vào/ra');
    }
};

/**
 * Lấy lịch sử vào ra
 */
export const getCheckInHistory = (req, res) => {
    const { ho_so_id, date } = req.query;
    try {
        let query = `
            SELECT l.*, h.ho_ten, h.ma_ho_so
            FROM luot_vao_ra l
            LEFT JOIN ho_so h ON l.ho_so_id = h.id
            WHERE 1=1
        `;
        const params = [];

        if (ho_so_id) { query += ' AND l.ho_so_id = ?'; params.push(ho_so_id); }
        if (date) { query += ' AND date(l.thoi_diem) = ?'; params.push(date); }

        query += ' ORDER BY l.thoi_diem DESC LIMIT 100';

        const history = db.prepare(query).all(...params);
        return sendSuccess(res, 'Lấy lịch sử vào ra thành công', history);
    } catch (error) {
        return sendError(res, 'Lỗi lấy lịch sử vào ra');
    }
};

/**
 * Xem chấm công (Dành cho PT/Nhân viên)
 */
export const getAttendance = (req, res) => {
    const { start_month } = req.query; // Định dạng YYYY-MM
    const { ho_so_id, vai_tro } = req.user;

    try {
        let query = 'SELECT * FROM cham_cong WHERE 1=1';
        const params = [];

        if (vai_tro !== 'admin') {
            query += ' AND ho_so_id = ?';
            params.push(ho_so_id);
        }

        if (start_month) {
            query += " AND strftime('%Y-%m', ngay) = ?";
            params.push(start_month);
        }

        const data = db.prepare(query).all(...params);
        return sendSuccess(res, 'Lấy dữ liệu chấm công thành công', data);
    } catch (error) {
        return sendError(res, 'Lỗi lấy dữ liệu chấm công');
    }
};

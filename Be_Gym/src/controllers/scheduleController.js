import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

/**
 * Lấy lịch tập (Toàn phòng / PT / Hội viên)
 */
export const getSchedules = (req, res) => {
    const { start_date, end_date, pt_id, hoi_vien_id } = req.query;
    const { vai_tro, ho_so_id } = req.user;

    try {
        let query = 'SELECT * FROM v_lich_tap_hom_nay WHERE 1=1';
        // Nếu không xem hôm nay, dùng bảng gốc lich_tap hoặc join tương tự view
        if (start_date || end_date || pt_id || hoi_vien_id) {
            query = `
                SELECT lt.*, hv.ho_ten as ten_hoi_vien, pt.ho_ten as ten_pt
                FROM lich_tap lt
                JOIN ho_so hv ON lt.hoi_vien_id = hv.id
                JOIN ho_so pt ON lt.pt_id = pt.id
                WHERE 1=1
            `;
        }

        const params = [];

        if (start_date) { query += ' AND lt.ngay_tap >= ?'; params.push(start_date); }
        if (end_date) { query += ' AND lt.ngay_tap <= ?'; params.push(end_date); }

        // RBAC: PT chỉ xem lịch của mình, HV chỉ xem lịch của mình
        if (vai_tro === 'pt') {
            query += ' AND lt.pt_id = ?';
            params.push(ho_so_id);
        } else if (vai_tro === 'hoi_vien') {
            query += ' AND lt.hoi_vien_id = ?';
            params.push(ho_so_id);
        } else {
            // Admin/Lễ tân có thể lọc theo pt_id/hoi_vien_id truyền vào
            if (pt_id) { query += ' AND lt.pt_id = ?'; params.push(pt_id); }
            if (hoi_vien_id) { query += ' AND lt.hoi_vien_id = ?'; params.push(hoi_vien_id); }
        }

        const schedules = db.prepare(query).all(...params);
        return sendSuccess(res, 'Lấy lịch tập thành công', schedules);
    } catch (error) {
        return sendError(res, 'Lỗi lấy lịch tập');
    }
};

/**
 * Đăng ký buổi tập mới
 */
export const createSchedule = (req, res) => {
    const { dang_ky_pt_id, pt_id, hoi_vien_id, ngay_tap, gio_bat_dau, gio_ket_thuc, loai_buoi } = req.body;

    try {
        const result = db.prepare(`
            INSERT INTO lich_tap (dang_ky_pt_id, pt_id, hoi_vien_id, ngay_tap, gio_bat_dau, gio_ket_thuc, loai_buoi, nguoi_tao_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(dang_ky_pt_id, pt_id, hoi_vien_id, ngay_tap, gio_bat_dau, gio_ket_thuc, loai_buoi || 'ca_nhan', req.user.id);

        return sendSuccess(res, 'Đăng ký buổi tập thành công', { id: result.lastInsertRowid }, 201);
    } catch (error) {
        return sendError(res, error.message || 'Lỗi khi đăng ký buổi tập');
    }
};

/**
 * Xác nhận đã tập (Chỉ Admin/Lễ tân)
 */
export const confirmSchedule = (req, res) => {
    const { id } = req.params;

    try {
        // Trigger trong DB (trg_xac_nhan_buoi_tap) sẽ tự tăng so_buoi_da_tap
        db.prepare(`
            UPDATE lich_tap 
            SET trang_thai = 'da_tap', confirmed_by_id = ?, ngay_xac_nhan = datetime('now','localtime')
            WHERE id = ? AND trang_thai = 'cho_tap'
        `).run(req.user.id, id);

        return sendSuccess(res, 'Đã xác nhận buổi tập thành công');
    } catch (error) {
        return sendError(res, 'Lỗi khi xác nhận buổi tập');
    }
};

/**
 * Hủy buổi tập
 */
export const cancelSchedule = (req, res) => {
    const { id } = req.params;
    const { ly_do_huy } = req.body;

    try {
        db.prepare(`
            UPDATE lich_tap 
            SET trang_thai = 'da_huy', ly_do_huy = ?, nguoi_huy_id = ?, ngay_huy = datetime('now','localtime')
            WHERE id = ?
        `).run(ly_do_huy, req.user.id, id);

        return sendSuccess(res, 'Đã hủy buổi tập');
    } catch (error) {
        return sendError(res, 'Lỗi khi hủy buổi tập');
    }
};

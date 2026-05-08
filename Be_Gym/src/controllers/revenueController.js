import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';

/**
 * Lấy doanh thu 30 ngày gần nhất (Sử dụng View v_doanh_thu_30_ngay)
 */
export const getRevenueStats = (req, res) => {
    try {
        const stats = db.prepare('SELECT * FROM v_doanh_thu_30_ngay').all();
        return sendSuccess(res, 'Lấy thống kê doanh thu thành công', stats);
    } catch (error) {
        return sendError(res, 'Lỗi lấy thống kê doanh thu');
    }
};

/**
 * Lấy tổng quan Dashboard (Doanh thu hôm nay, Số lượng khách, ...)
 */
export const getDashboardSummary = (req, res) => {
    try {
        // Doanh thu hôm nay
        const todayRevenue = db.prepare(`
            SELECT * FROM doanh_thu WHERE ngay = date('now','localtime')
        `).get() || { tong_tien: 0, tong_don: 0 };

        // Số khách đang ở phòng tập (Vào mà chưa ra trong hôm nay)
        const activeMembers = db.prepare(`
            SELECT COUNT(DISTINCT ho_so_id) as count
            FROM luot_vao_ra
            WHERE date(thoi_diem) = date('now','localtime')
            AND loai = 'vao'
            AND ho_so_id NOT IN (
                SELECT ho_so_id FROM luot_vao_ra 
                WHERE date(thoi_diem) = date('now','localtime') AND loai = 'ra'
            )
        `).get();

        // Thống kê mật độ khách hôm nay (View v_mat_do_khach_theo_gio)
        const density = db.prepare('SELECT * FROM v_mat_do_khach_theo_gio').all();

        return sendSuccess(res, 'Lấy dữ liệu Dashboard thành công', {
            today: todayRevenue,
            active_members: activeMembers.count,
            density
        });
    } catch (error) {
        console.error('🔴 Dashboard Error:', error);
        return sendError(res, 'Lỗi lấy dữ liệu Dashboard');
    }
};

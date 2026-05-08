import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

/**
 * Lấy danh sách hội viên (Sử dụng View để có trạng thái màu sắc)
 */
export const getMembers = (req, res) => {
    try {
        const members = db.prepare('SELECT * FROM v_trang_thai_hoi_vien').all();
        return sendSuccess(res, 'Lấy danh sách hội viên thành công', members);
    } catch (error) {
        return sendError(res, 'Lỗi lấy danh sách hội viên');
    }
};

/**
 * Lấy chi tiết hồ sơ
 */
export const getMemberById = (req, res) => {
    const { id } = req.params;
    try {
        const member = db.prepare('SELECT * FROM ho_so WHERE id = ? AND is_deleted = 0').get(id);
        if (!member) return sendError(res, 'Không tìm thấy hồ sơ', 404);

        // Lấy lịch sử gói tập
        const packages = db.prepare(`
            SELECT d.*, g.ten_goi 
            FROM dang_ky_goi_tap d
            JOIN goi_tap g ON d.goi_tap_id = g.id
            WHERE d.ho_so_id = ?
            ORDER BY d.tu_ngay DESC
        `).all(id);

        return sendSuccess(res, 'Lấy chi tiết thành công', { ...member, history: packages });
    } catch (error) {
        return sendError(res, 'Lỗi lấy chi tiết hồ sơ');
    }
};

/**
 * Thêm mới hồ sơ (Hội viên/PT/Nhân viên)
 */
export const createMember = (req, res) => {
    const { ma_ho_so, ho_ten, loai_ho_so, gioi_tinh, ngay_sinh, so_dien_thoai, email } = req.body;

    if (!ma_ho_so || !ho_ten || !loai_ho_so) {
        return sendError(res, 'Thiếu thông tin bắt buộc (mã, họ tên, loại)', 400);
    }

    try {
        const result = db.prepare(`
            INSERT INTO ho_so (ma_ho_so, ho_ten, loai_ho_so, gioi_tinh, ngay_sinh, so_dien_thoai, email, nguoi_tao_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(ma_ho_so, ho_ten, loai_ho_so, gioi_tinh, ngay_sinh, so_dien_thoai, email, req.user.id);

        logAudit({
            tai_khoan_id: req.user.id,
            ten_dang_nhap: req.user.ten_dang_nhap,
            vai_tro: req.user.vai_tro,
            hanh_dong: 'CREATE',
            doi_tuong: 'ho_so',
            doi_tuong_id: result.lastInsertRowid,
            gia_tri_moi: req.body,
            ip_address: req.ip,
            ghi_chu: `Tạo mới hồ sơ ${loai_ho_so}: ${ho_ten}`
        });

        return sendSuccess(res, 'Tạo hồ sơ thành công', { id: result.lastInsertRowid }, 201);
    } catch (error) {
        if (error.message.includes('UNIQUE constraint failed')) {
            return sendError(res, 'Mã hồ sơ đã tồn tại', 400);
        }
        return sendError(res, 'Lỗi khi tạo hồ sơ');
    }
};

/**
 * Cập nhật hồ sơ
 */
export const updateMember = (req, res) => {
    const { id } = req.params;
    const { ho_ten, gioi_tinh, ngay_sinh, so_dien_thoai, email, ghi_chu } = req.body;

    try {
        const oldData = db.prepare('SELECT * FROM ho_so WHERE id = ?').get(id);
        if (!oldData) return sendError(res, 'Không tìm thấy hồ sơ', 404);

        db.prepare(`
            UPDATE ho_so 
            SET ho_ten = ?, gioi_tinh = ?, ngay_sinh = ?, so_dien_thoai = ?, email = ?, ghi_chu = ?, nguoi_cap_nhat_id = ?
            WHERE id = ?
        `).run(ho_ten, gioi_tinh, ngay_sinh, so_dien_thoai, email, ghi_chu, req.user.id, id);

        logAudit({
            tai_khoan_id: req.user.id,
            ten_dang_nhap: req.user.ten_dang_nhap,
            vai_tro: req.user.vai_tro,
            hanh_dong: 'UPDATE',
            doi_tuong: 'ho_so',
            doi_tuong_id: id,
            gia_tri_cu: oldData,
            gia_tri_moi: req.body,
            ip_address: req.ip,
            ghi_chu: `Cập nhật hồ sơ ID: ${id}`
        });

        return sendSuccess(res, 'Cập nhật hồ sơ thành công');
    } catch (error) {
        return sendError(res, 'Lỗi khi cập nhật hồ sơ');
    }
};

/**
 * Xóa hồ sơ (Soft Delete theo rule)
 */
export const deleteMember = (req, res) => {
    const { id } = req.params;
    const { ly_do_xoa } = req.body;

    try {
        // Trigger trong DB sẽ ngăn DELETE thật, nhưng ta vẫn nên dùng UPDATE để đúng nghiệp vụ Soft Delete
        db.prepare(`
            UPDATE ho_so 
            SET is_deleted = 1, ngay_xoa = datetime('now','localtime'), nguoi_xoa_id = ?, ly_do_xoa = ?
            WHERE id = ?
        `).run(req.user.id, ly_do_xoa || 'Xóa bởi Admin/Lễ tân', id);

        logAudit({
            tai_khoan_id: req.user.id,
            ten_dang_nhap: req.user.ten_dang_nhap,
            vai_tro: req.user.vai_tro,
            hanh_dong: 'DELETE',
            doi_tuong: 'ho_so',
            doi_tuong_id: id,
            ip_address: req.ip,
            ghi_chu: `Xóa hồ sơ ID: ${id}. Lý do: ${ly_do_xoa}`
        });

        return sendSuccess(res, 'Đã xóa hồ sơ (Soft Delete)');
    } catch (error) {
        return sendError(res, error.message || 'Lỗi khi xóa hồ sơ');
    }
};

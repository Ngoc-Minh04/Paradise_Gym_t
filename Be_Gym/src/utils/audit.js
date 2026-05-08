import db from '../config/db.js';

/**
 * Ghi lại hành động nhạy cảm vào bảng audit_log
 */
export const logAudit = ({
    tai_khoan_id,
    ten_dang_nhap,
    vai_tro,
    hanh_dong,
    doi_tuong,
    doi_tuong_id = null,
    gia_tri_cu = null,
    gia_tri_moi = null,
    ip_address = '127.0.0.1',
    ghi_chu = ''
}) => {
    try {
        const stmt = db.prepare(`
            INSERT INTO audit_log (
                tai_khoan_id, ten_dang_nhap, vai_tro, hanh_dong, 
                doi_tuong, doi_tuong_id, gia_tri_cu, gia_tri_moi, 
                ip_address, ghi_chu
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        stmt.run(
            tai_khoan_id,
            ten_dang_nhap,
            vai_tro,
            hanh_dong,
            doi_tuong,
            doi_tuong_id,
            gia_tri_cu ? JSON.stringify(gia_tri_cu) : null,
            gia_tri_moi ? JSON.stringify(gia_tri_moi) : null,
            ip_address,
            ghi_chu
        );
    } catch (error) {
        console.error('❌ Lỗi ghi Audit Log:', error);
    }
};

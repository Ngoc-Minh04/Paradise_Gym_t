import db from '../config/db.js';
import { sendSuccess, sendError } from '../utils/response.js';
import { logAudit } from '../utils/audit.js';

/**
 * Lấy danh sách gói tập gym
 */
export const getGymPackages = (req, res) => {
    try {
        const packages = db.prepare('SELECT * FROM goi_tap WHERE is_deleted = 0').all();
        return sendSuccess(res, 'Lấy danh sách gói tập thành công', packages);
    } catch (error) {
        return sendError(res, 'Lỗi lấy danh sách gói tập');
    }
};

/**
 * Lấy danh sách gói PT
 */
export const getPTPackages = (req, res) => {
    try {
        const packages = db.prepare('SELECT * FROM goi_pt WHERE is_deleted = 0').all();
        return sendSuccess(res, 'Lấy danh sách gói PT thành công', packages);
    } catch (error) {
        return sendError(res, 'Lỗi lấy danh sách gói PT');
    }
};

/**
 * Đăng ký gói tập cho hội viên
 */
export const registerGymPackage = (req, res) => {
    const { ho_so_id, goi_tap_id, tu_ngay, phuong_thuc_tt, gia_thuc_te, ghi_chu_gia } = req.body;

    if (!ho_so_id || !goi_tap_id || !tu_ngay || !phuong_thuc_tt) {
        return sendError(res, 'Thiếu thông tin đăng ký', 400);
    }

    try {
        // Lấy thông tin gói để tính ngày kết thúc
        const pkg = db.prepare('SELECT * FROM goi_tap WHERE id = ?').get(goi_tap_id);
        if (!pkg) return sendError(res, 'Gói tập không tồn tại', 404);

        // Tính ngày kết thúc: tu_ngay + so_thang + so_ngay_them
        const denNgayQuery = db.prepare(`
            SELECT date(?, '+' || ? || ' months', '+' || ? || ' days') as den_ngay
        `).get(tu_ngay, pkg.so_thang, pkg.so_ngay_them);

        const den_ngay = denNgayQuery.den_ngay;
        const finalPrice = gia_thuc_te !== undefined ? gia_thuc_te : pkg.gia;

        const result = db.prepare(`
            INSERT INTO dang_ky_goi_tap (
                ho_so_id, goi_tap_id, tu_ngay, den_ngay, gia_thuc_te, 
                ghi_chu_gia, phuong_thuc_tt, nguoi_thu_id, nguoi_tao_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(ho_so_id, goi_tap_id, tu_ngay, den_ngay, finalPrice, ghi_chu_gia, phuong_thuc_tt, req.user.ho_so_id || null, req.user.id);

        logAudit({
            tai_khoan_id: req.user.id,
            ten_dang_nhap: req.user.ten_dang_nhap,
            vai_tro: req.user.vai_tro,
            hanh_dong: 'CREATE',
            doi_tuong: 'dang_ky_goi_tap',
            doi_tuong_id: result.lastInsertRowid,
            gia_tri_moi: { ...req.body, den_ngay },
            ip_address: req.ip,
            ghi_chu: `Đăng ký gói tập ${pkg.ten_goi} cho HS ID: ${ho_so_id}`
        });

        return sendSuccess(res, 'Đăng ký gói tập thành công', { id: result.lastInsertRowid, den_ngay });
    } catch (error) {
        console.error('🔴 Registration Error:', error);
        return sendError(res, 'Lỗi khi đăng ký gói tập');
    }
};

/**
 * Đăng ký PT cho hội viên
 */
export const registerPTPackage = (req, res) => {
    const { hoi_vien_id, pt_id, goi_pt_id, tu_ngay, phuong_thuc_tt, gia_thuc_te } = req.body;

    if (!hoi_vien_id || !pt_id || !goi_pt_id || !tu_ngay || !phuong_thuc_tt) {
        return sendError(res, 'Thiếu thông tin đăng ký PT', 400);
    }

    try {
        const pkg = db.prepare('SELECT * FROM goi_pt WHERE id = ?').get(goi_pt_id);
        if (!pkg) return sendError(res, 'Gói PT không tồn tại', 404);

        let den_ngay = null;
        if (pkg.loai_goi === 'theo_thang') {
            const denNgayQuery = db.prepare(`SELECT date(?, '+' || ? || ' months') as den_ngay`).get(tu_ngay, pkg.so_thang);
            den_ngay = denNgayQuery.den_ngay;
        }

        const finalPrice = gia_thuc_te !== undefined ? gia_thuc_te : pkg.gia;

        const result = db.prepare(`
            INSERT INTO dang_ky_pt (
                hoi_vien_id, pt_id, goi_pt_id, so_buoi_dang_ky, tu_ngay, 
                den_ngay, gia_thuc_te, phuong_thuc_tt, nguoi_thu_id, nguoi_tao_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(hoi_vien_id, pt_id, goi_pt_id, pkg.so_buoi, tu_ngay, den_ngay, finalPrice, phuong_thuc_tt, req.user.ho_so_id || null, req.user.id);

        logAudit({
            tai_khoan_id: req.user.id,
            ten_dang_nhap: req.user.ten_dang_nhap,
            vai_tro: req.user.vai_tro,
            hanh_dong: 'CREATE',
            doi_tuong: 'dang_ky_pt',
            doi_tuong_id: result.lastInsertRowid,
            ip_address: req.ip,
            ghi_chu: `Đăng ký PT cho HV ID: ${hoi_vien_id} với PT ID: ${pt_id}`
        });

        return sendSuccess(res, 'Đăng ký PT thành công', { id: result.lastInsertRowid });
    } catch (error) {
        return sendError(res, 'Lỗi khi đăng ký PT');
    }
};

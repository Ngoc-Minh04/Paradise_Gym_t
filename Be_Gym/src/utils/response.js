/**
 * Gửi phản hồi thành công chuẩn hóa
 */
export const sendSuccess = (res, message, data = {}, status = 200) => {
    return res.status(status).json({
        success: true,
        message,
        data
    });
};

/**
 * Gửi phản hồi lỗi chuẩn hóa
 */
export const sendError = (res, message, status = 500, errors = null) => {
    return res.status(status).json({
        success: false,
        message,
        errors
    });
};

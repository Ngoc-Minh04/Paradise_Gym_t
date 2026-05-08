import { sendError } from '../utils/response.js';

export const errorHandler = (err, req, res, next) => {
    console.error('🔴 App Error:', err);

    // Lỗi từ JWT
    if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
        return sendError(res, 'Token không hợp lệ hoặc đã hết hạn', 401);
    }

    // Lỗi validation hoặc các lỗi khác có status
    const status = err.status || 500;
    const message = err.message || 'Đã xảy ra lỗi hệ thống';

    return sendError(res, message, status, process.env.NODE_ENV === 'development' ? err.stack : null);
};

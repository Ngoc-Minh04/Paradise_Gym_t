import express from 'express';
import { getRevenueStats, getDashboardSummary } from '../controllers/revenueController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

// Chỉ Admin mới xem được doanh thu
router.get('/', authorize('doanh_thu', 'read'), getRevenueStats);
router.get('/dashboard', authorize('doanh_thu', 'read'), getDashboardSummary);

export default router;

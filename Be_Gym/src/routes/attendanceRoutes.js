import express from 'express';
import { checkInOut, getCheckInHistory, getAttendance } from '../controllers/attendanceController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

router.post('/', authorize('luot_vao_ra', 'create'), checkInOut);
router.get('/history', authorize('luot_vao_ra', 'read'), getCheckInHistory);
router.get('/attendance', authorize('cham_cong', 'read'), getAttendance);

export default router;

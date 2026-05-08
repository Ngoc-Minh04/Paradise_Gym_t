import express from 'express';
import { getSchedules, createSchedule, confirmSchedule, cancelSchedule } from '../controllers/scheduleController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

router.get('/', authorize('lich_tap', 'read'), getSchedules);
router.post('/', authorize('lich_tap', 'create'), createSchedule);
router.put('/:id/confirm', authorize('lich_tap', 'update'), confirmSchedule);
router.put('/:id/cancel', authorize('lich_tap', 'update'), cancelSchedule);

export default router;

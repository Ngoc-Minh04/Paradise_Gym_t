import express from 'express';
import { getMembers, getMemberById, createMember, updateMember, deleteMember } from '../controllers/memberController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

// Tất cả các route member yêu cầu đăng nhập
router.use(protect);

router.get('/', authorize('ho_so', 'read'), getMembers);
router.get('/:id', authorize('ho_so', 'read'), getMemberById);
router.post('/', authorize('ho_so', 'create'), createMember);
router.put('/:id', authorize('ho_so', 'update'), updateMember);
router.delete('/:id', authorize('ho_so', 'delete'), deleteMember);

export default router;

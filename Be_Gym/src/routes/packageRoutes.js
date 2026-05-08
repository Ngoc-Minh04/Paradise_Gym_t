import express from 'express';
import { getGymPackages, getPTPackages, registerGymPackage, registerPTPackage } from '../controllers/packageController.js';
import { protect, authorize } from '../middlewares/auth.js';

const router = express.Router();

router.use(protect);

// View packages
router.get('/gym', getGymPackages);
router.get('/pt', getPTPackages);

// Register packages (Admin/Receptionist only)
router.post('/register-gym', authorize('goi_tap', 'create'), registerGymPackage);
router.post('/register-pt', authorize('ho_so', 'create'), registerPTPackage);

export default router;

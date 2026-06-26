import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';
import {
  savePersonalDetails,
  uploadSalarySlip,
  applyLoan,
  getMyLoans,
  getMyProfile,
} from '../controllers/borrowerController';

const router = Router();

router.use(authenticate, authorize('Borrower'));

router.post('/personal-details', savePersonalDetails);
router.post('/upload-salary-slip', upload.single('salarySlip'), uploadSalarySlip);
router.post('/apply', applyLoan);
router.get('/loans', getMyLoans);
router.get('/profile', getMyProfile);

export default router;

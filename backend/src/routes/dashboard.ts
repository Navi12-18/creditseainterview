import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth';
import {
  getSalesLeads,
  getSanctionQueue,
  sanctionDecision,
  getDisbursementQueue,
  disburseLoan,
  getCollectionQueue,
  recordPayment,
  getLoanPayments,
} from '../controllers/dashboardController';

const router = Router();

router.use(authenticate);

router.get('/sales', authorize('Admin', 'Sales'), getSalesLeads);

router.get('/sanction', authorize('Admin', 'Sanction'), getSanctionQueue);
router.put('/sanction/:id', authorize('Admin', 'Sanction'), sanctionDecision);

router.get('/disbursement', authorize('Admin', 'Disbursement'), getDisbursementQueue);
router.put('/disbursement/:id', authorize('Admin', 'Disbursement'), disburseLoan);

router.get('/collection', authorize('Admin', 'Collection'), getCollectionQueue);
router.post('/collection/:id/payment', authorize('Admin', 'Collection'), recordPayment);
router.get('/collection/:id/payments', authorize('Admin', 'Collection'), getLoanPayments);

export default router;

import { Router } from 'express';
import { WalletController } from '../controllers/WalletController';

export function createWalletRouter(controller: WalletController): Router {
  const router = Router();

  router.post('/', controller.create);
  router.get('/:id/balance', controller.getBalance);
  router.get('/:id/transactions', controller.getTransactionHistory);
  router.post('/:id/deposit', controller.deposit);
  router.post('/:id/withdraw', controller.withdraw);
  router.post('/transfer', controller.transfer);

  return router;
}

import express, { Application } from 'express';
import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { CreateWallet } from '../../application/use-cases/CreateWallet';
import { GetBalance } from '../../application/use-cases/GetBalance';
import { Deposit } from '../../application/use-cases/Deposit';
import { Withdraw } from '../../application/use-cases/Withdraw';
import { Transfer } from '../../application/use-cases/Transfer';
import { GetTransactionHistory } from '../../application/use-cases/GetTransactionHistory';
import { TransferDomainService } from '../../domain/services/TransferDomainService';
import { WalletController } from './controllers/WalletController';
import { createWalletRouter } from './routes/walletRoutes';
import { apiKeyAuth } from './middlewares/apiKeyAuth';

export function createApp(walletRepository: WalletRepository): Application {
  const app = express();
  app.use(express.json());
  app.use(express.static('public'));

  const createWallet = new CreateWallet(walletRepository);
  const getBalance = new GetBalance(walletRepository);
  const deposit = new Deposit(walletRepository);
  const withdraw = new Withdraw(walletRepository);
  const transferService = new TransferDomainService();
  const transfer = new Transfer(walletRepository, transferService);
  const getTransactionHistory = new GetTransactionHistory(walletRepository);

  const controller = new WalletController(
    createWallet,
    getBalance,
    deposit,
    withdraw,
    transfer,
    getTransactionHistory,
    walletRepository
  );

  app.use('/wallets', apiKeyAuth, createWalletRouter(controller));

  return app;
}

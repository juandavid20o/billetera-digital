import { Request, Response } from 'express';
import { CreateWallet } from '../../../application/use-cases/CreateWallet';
import { GetBalance } from '../../../application/use-cases/GetBalance';
import { Deposit } from '../../../application/use-cases/Deposit';
import { Withdraw } from '../../../application/use-cases/Withdraw';
import { Transfer } from '../../../application/use-cases/Transfer';
import { GetTransactionHistory } from '../../../application/use-cases/GetTransactionHistory';
import { WalletRepository } from '../../../domain/repositories/WalletRepository';

export class WalletController {
  constructor(
    private createWalletUseCase: CreateWallet,
    private getBalanceUseCase: GetBalance,
    private depositUseCase: Deposit,
    private withdrawUseCase: Withdraw,
    private transferUseCase: Transfer,
    private getTransactionHistoryUseCase: GetTransactionHistory,
    private walletRepository: WalletRepository
  ) {}

  private async handleIdempotent(
    req: Request,
    res: Response,
    operation: () => Promise<{ status: number; body: any }>
  ): Promise<Response> {
    const idempotencyKey = req.headers['idempotency-key'] as string;

    if (idempotencyKey && typeof this.walletRepository.getIdempotency === 'function') {
      const existing = this.walletRepository.getIdempotency(idempotencyKey);
      if (existing) {
        return res.status(existing.statusCode).json(existing.responseBody);
      }
    }

    const result = await operation();

    if (
      idempotencyKey &&
      typeof this.walletRepository.saveIdempotency === 'function' &&
      result.status >= 200 &&
      result.status < 300
    ) {
      this.walletRepository.saveIdempotency(idempotencyKey, result.status, result.body);
    }

    return res.status(result.status).json(result.body);
  }

  create = async (req: Request, res: Response): Promise<Response> => {
    try {
      const { id, initialBalance } = req.body;
      if (!id || typeof id !== 'string') {
        return res.status(400).json({ error: 'Invalid or missing wallet id' });
      }
      const wallet = await this.createWalletUseCase.execute(id, initialBalance);
      return res.status(201).json({ id: wallet.id, balance: wallet.balance.amount });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(400).json({ error: message });
    }
  };

  getBalance = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = String(req.params.id);
      const balance = await this.getBalanceUseCase.execute(id);
      return res.status(200).json({ id, balance });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(404).json({ error: message });
    }
  };

  getTransactionHistory = async (req: Request, res: Response): Promise<Response> => {
    try {
      const id = String(req.params.id);
      const rawLimit = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
      const parsedLimit = rawLimit !== undefined ? Number(rawLimit) : NaN;
      const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(Math.floor(parsedLimit), 100)
        : 50;
      const transactions = await this.getTransactionHistoryUseCase.execute(id, limit);
      return res.status(200).json(transactions);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      const status = message === 'Wallet not found' ? 404 : 400;
      return res.status(status).json({ error: message });
    }
  };

  deposit = async (req: Request, res: Response): Promise<Response> => {
    try {
      return await this.handleIdempotent(req, res, async () => {
        const id = String(req.params.id);
        const { amount } = req.body;
        const balance = await this.depositUseCase.execute(id, amount);
        return { status: 200, body: { id, balance } };
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(400).json({ error: message });
    }
  };

  withdraw = async (req: Request, res: Response): Promise<Response> => {
    try {
      return await this.handleIdempotent(req, res, async () => {
        const id = String(req.params.id);
        const { amount } = req.body;
        const balance = await this.withdrawUseCase.execute(id, amount);
        return { status: 200, body: { id, balance } };
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(400).json({ error: message });
    }
  };

  transfer = async (req: Request, res: Response): Promise<Response> => {
    try {
      return await this.handleIdempotent(req, res, async () => {
        const { sourceId, targetId, amount } = req.body;
        if (!sourceId || !targetId || typeof sourceId !== 'string' || typeof targetId !== 'string') {
          return { status: 400, body: { error: 'Invalid source or target wallet id' } };
        }
        await this.transferUseCase.execute(sourceId, targetId, amount);
        return { status: 200, body: { message: 'Transfer successful' } };
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return res.status(400).json({ error: message });
    }
  };
}

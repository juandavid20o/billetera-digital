import { Wallet } from '../entities/Wallet';
import { Money } from '../value-objects/Money';

export interface WalletRepository {
  save(wallet: Wallet): Promise<void>;
  findById(id: string): Promise<Wallet | null>;
  transfer?(source: Wallet, target: Wallet, amount: Money): Promise<void>;
  deposit?(wallet: Wallet, amount: Money): Promise<void>;
  withdraw?(wallet: Wallet, amount: Money): Promise<void>;
  getTransactionHistory?(walletId: string, limit?: number): Promise<any[]>;
  getIdempotency?(key: string): { statusCode: number; responseBody: any } | null;
  saveIdempotency?(key: string, statusCode: number, responseBody: any): void;
}

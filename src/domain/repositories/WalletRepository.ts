import { Wallet } from '../entities/Wallet';
import { Money } from '../value-objects/Money';

export interface WalletRepository {
  save(wallet: Wallet): Promise<void>;
  findById(id: string): Promise<Wallet | null>;
  transfer?(source: Wallet, target: Wallet, amount: Money): Promise<void>;
  getIdempotency?(key: string): { statusCode: number; responseBody: any } | null;
  saveIdempotency?(key: string, statusCode: number, responseBody: any): void;
}

import { Wallet } from '../../domain/entities/Wallet';
import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { Money } from '../../domain/value-objects/Money';

export class InMemoryWalletRepository implements WalletRepository {
  private wallets: Map<string, Wallet> = new Map();
  private idempotencyMap: Map<string, { statusCode: number; responseBody: any }> = new Map();

  async save(wallet: Wallet): Promise<void> {
    this.wallets.set(wallet.id, wallet);
  }

  async findById(id: string): Promise<Wallet | null> {
    return this.wallets.get(id) || null;
  }

  async transfer(source: Wallet, target: Wallet, amount: Money): Promise<void> {
    await this.save(source);
    await this.save(target);
  }

  getIdempotency(key: string): { statusCode: number; responseBody: any } | null {
    return this.idempotencyMap.get(key) || null;
  }

  saveIdempotency(key: string, statusCode: number, responseBody: any): void {
    if (!this.idempotencyMap.has(key)) {
      this.idempotencyMap.set(key, { statusCode, responseBody });
    }
  }
}

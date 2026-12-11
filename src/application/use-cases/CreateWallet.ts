import { Wallet } from '../../domain/entities/Wallet';
import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { Money } from '../../domain/value-objects/Money';

export class CreateWallet {
  constructor(private walletRepository: WalletRepository) {}

  async execute(id: string, initialBalance?: number): Promise<Wallet> {
    const existing = await this.walletRepository.findById(id);
    if (existing) {
      throw new Error('Wallet already exists');
    }
    const balance = initialBalance !== undefined ? Money.fromAmount(initialBalance) : Money.zero();
    const wallet = Wallet.create(id, balance);
    await this.walletRepository.save(wallet);
    return wallet;
  }
}

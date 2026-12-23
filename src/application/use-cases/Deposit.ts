import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { Money } from '../../domain/value-objects/Money';

export class Deposit {
  constructor(private walletRepository: WalletRepository) {}

  async execute(id: string, amountValue: number): Promise<number> {
    const wallet = await this.walletRepository.findById(id);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    const amount = Money.fromAmount(amountValue);
    wallet.deposit(amount);
    if (this.walletRepository.deposit) {
      await this.walletRepository.deposit(wallet, amount);
    } else {
      await this.walletRepository.save(wallet);
    }
    return wallet.balance.amount;
  }
}

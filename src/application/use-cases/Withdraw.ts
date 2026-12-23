import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { Money } from '../../domain/value-objects/Money';

export class Withdraw {
  constructor(private walletRepository: WalletRepository) {}

  async execute(id: string, amountValue: number): Promise<number> {
    const wallet = await this.walletRepository.findById(id);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    const amount = Money.fromAmount(amountValue);
    wallet.withdraw(amount);
    if (this.walletRepository.withdraw) {
      await this.walletRepository.withdraw(wallet, amount);
    } else {
      await this.walletRepository.save(wallet);
    }
    return wallet.balance.amount;
  }
}

import { WalletRepository } from '../../domain/repositories/WalletRepository';

export class GetBalance {
  constructor(private walletRepository: WalletRepository) {}

  async execute(id: string): Promise<number> {
    const wallet = await this.walletRepository.findById(id);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    return wallet.balance.amount;
  }
}

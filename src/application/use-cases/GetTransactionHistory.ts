import { WalletRepository } from '../../domain/repositories/WalletRepository';

export class GetTransactionHistory {
  constructor(private walletRepository: WalletRepository) {}

  async execute(walletId: string, limit?: number): Promise<any[]> {
    const wallet = await this.walletRepository.findById(walletId);
    if (!wallet) {
      throw new Error('Wallet not found');
    }
    if (this.walletRepository.getTransactionHistory) {
      return await this.walletRepository.getTransactionHistory(walletId, limit);
    }
    return [];
  }
}

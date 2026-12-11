import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { TransferDomainService } from '../../domain/services/TransferDomainService';
import { Money } from '../../domain/value-objects/Money';

export class Transfer {
  constructor(
    private walletRepository: WalletRepository,
    private transferDomainService: TransferDomainService
  ) {}

  async execute(sourceId: string, targetId: string, amountValue: number): Promise<void> {
    const source = await this.walletRepository.findById(sourceId);
    if (!source) {
      throw new Error('Source wallet not found');
    }

    const target = await this.walletRepository.findById(targetId);
    if (!target) {
      throw new Error('Target wallet not found');
    }

    const amount = Money.fromAmount(amountValue);
    this.transferDomainService.transfer(source, target, amount);

    if (this.walletRepository.transfer) {
      await this.walletRepository.transfer(source, target, amount);
    } else {
      await this.walletRepository.save(source);
      await this.walletRepository.save(target);
    }
  }
}

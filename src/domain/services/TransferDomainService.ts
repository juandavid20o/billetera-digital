import { Wallet } from '../entities/Wallet';
import { Money } from '../value-objects/Money';

export class TransferDomainService {
  public transfer(source: Wallet, target: Wallet, amount: Money): void {
    if (source.id === target.id) {
      throw new Error('Cannot transfer money to the same wallet');
    }

    source.withdraw(amount);
    target.deposit(amount);
  }
}

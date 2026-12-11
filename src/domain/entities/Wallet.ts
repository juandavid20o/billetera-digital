import { Money } from '../value-objects/Money';
import { InsufficientFundsError } from '../errors/InsufficientFundsError';

export class Wallet {
  private constructor(
    public readonly id: string,
    private _balance: Money
  ) {}

  public static create(id: string, initialBalance?: Money): Wallet {
    return new Wallet(id, initialBalance || Money.zero());
  }

  public get balance(): Money {
    return this._balance;
  }

  public deposit(amount: Money): void {
    this._balance = this._balance.add(amount);
  }

  public withdraw(amount: Money): void {
    if (this._balance.isLessThan(amount)) {
      throw new InsufficientFundsError('Insufficient funds for withdrawal');
    }
    this._balance = this._balance.subtract(amount);
  }
}

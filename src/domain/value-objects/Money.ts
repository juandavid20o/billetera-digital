import { InvalidAmountError } from '../errors/InvalidAmountError';

export class Money {
  private constructor(public readonly cents: number) {
    if (cents < 0) {
      throw new InvalidAmountError('Cents cannot be negative');
    }
    if (!Number.isInteger(cents)) {
      throw new InvalidAmountError('Cents must be an integer');
    }
  }

  public static fromCents(cents: number): Money {
    if (typeof cents !== 'number' || !Number.isFinite(cents) || !Number.isInteger(cents) || cents < 0) {
      throw new InvalidAmountError('Cents must be a non-negative integer');
    }
    return new Money(cents);
  }

  public static fromAmount(amount: number): Money {
    if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
      throw new InvalidAmountError('Amount must be a valid non-negative number');
    }
    const cents = Math.round(amount * 100);
    return new Money(cents);
  }

  public static zero(): Money {
    return new Money(0);
  }

  public get amount(): number {
    return this.cents / 100;
  }

  public add(other: Money): Money {
    return new Money(this.cents + other.cents);
  }

  public subtract(other: Money): Money {
    return new Money(this.cents - other.cents);
  }

  public equals(other: Money): boolean {
    return this.cents === other.cents;
  }

  public isGreaterThan(other: Money): boolean {
    return this.cents > other.cents;
  }

  public isLessThan(other: Money): boolean {
    return this.cents < other.cents;
  }

  public isZero(): boolean {
    return this.cents === 0;
  }
}

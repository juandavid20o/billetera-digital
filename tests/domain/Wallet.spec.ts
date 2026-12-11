import { describe, it, expect } from 'vitest';
import { Wallet } from '../../src/domain/entities/Wallet';
import { Money } from '../../src/domain/value-objects/Money';
import { InsufficientFundsError } from '../../src/domain/errors/InsufficientFundsError';

describe('Wallet Entity', () => {
  it('debe crearse con un saldo inicial (o cero por defecto)', () => {
    const wallet = Wallet.create('wallet-1');
    expect(wallet.id).toBe('wallet-1');
    expect(wallet.balance.equals(Money.zero())).toBe(true);

    const walletWithBalance = Wallet.create('wallet-2', Money.fromCents(1000));
    expect(walletWithBalance.balance.cents).toBe(1000);
  });

  it('debe permitir depositar dinero incrementando el saldo', () => {
    const wallet = Wallet.create('wallet-1', Money.fromCents(1000));
    wallet.deposit(Money.fromCents(500));

    expect(wallet.balance.cents).toBe(1500);
  });

  it('debe permitir retirar dinero reduciendo el saldo', () => {
    const wallet = Wallet.create('wallet-1', Money.fromCents(1000));
    wallet.withdraw(Money.fromCents(400));

    expect(wallet.balance.cents).toBe(600);
  });

  it('debe fallar al retirar si no hay fondos suficientes', () => {
    const wallet = Wallet.create('wallet-1', Money.fromCents(500));
    
    expect(() => wallet.withdraw(Money.fromCents(1000))).toThrow(InsufficientFundsError);
    expect(wallet.balance.cents).toBe(500); // El saldo no debe cambiar
  });
});

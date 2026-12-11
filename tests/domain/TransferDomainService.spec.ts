import { describe, it, expect } from 'vitest';
import { Wallet } from '../../src/domain/entities/Wallet';
import { Money } from '../../src/domain/value-objects/Money';
import { TransferDomainService } from '../../src/domain/services/TransferDomainService';
import { InsufficientFundsError } from '../../src/domain/errors/InsufficientFundsError';

describe('TransferDomainService', () => {
  it('debe transferir dinero exitosamente de una billetera origen a una destino', () => {
    const sourceWallet = Wallet.create('wallet-1', Money.fromCents(1000));
    const targetWallet = Wallet.create('wallet-2', Money.fromCents(200));

    const transferService = new TransferDomainService();
    transferService.transfer(sourceWallet, targetWallet, Money.fromCents(300));

    expect(sourceWallet.balance.cents).toBe(700);
    expect(targetWallet.balance.cents).toBe(500);
  });

  it('debe fallar la transferencia si la billetera origen no tiene fondos suficientes', () => {
    const sourceWallet = Wallet.create('wallet-1', Money.fromCents(100));
    const targetWallet = Wallet.create('wallet-2', Money.fromCents(200));

    const transferService = new TransferDomainService();

    expect(() => {
      transferService.transfer(sourceWallet, targetWallet, Money.fromCents(500));
    }).toThrow(InsufficientFundsError);

    expect(sourceWallet.balance.cents).toBe(100);
    expect(targetWallet.balance.cents).toBe(200);
  });

  it('debe fallar si se intenta transferir a la misma billetera', () => {
    const wallet = Wallet.create('wallet-1', Money.fromCents(1000));
    const transferService = new TransferDomainService();

    expect(() => {
      transferService.transfer(wallet, wallet, Money.fromCents(100));
    }).toThrow();
  });
});

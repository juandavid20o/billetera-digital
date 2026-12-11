import { describe, it, expect } from 'vitest';
import { Money } from '../../src/domain/value-objects/Money';
import { InvalidAmountError } from '../../src/domain/errors/InvalidAmountError';

describe('Money Value Object', () => {
  it('debe crearse correctamente a partir de centavos enteros', () => {
    const money = Money.fromCents(1000);
    expect(money.cents).toBe(1000);
    expect(money.amount).toBe(10);
  });

  it('debe crearse correctamente a partir de un monto decimal normalizado', () => {
    const money = Money.fromAmount(25.5);
    expect(money.cents).toBe(2550);
    expect(money.amount).toBe(25.5);
  });

  it('debe fallar si se intenta crear con centavos negativos', () => {
    expect(() => Money.fromCents(-100)).toThrow(InvalidAmountError);
  });

  it('debe fallar si se intenta crear con centavos que no sean enteros', () => {
    expect(() => Money.fromCents(10.5)).toThrow(InvalidAmountError);
  });

  it('debe sumar montos de manera inmutable', () => {
    const m1 = Money.fromCents(1000);
    const m2 = Money.fromCents(500);
    const result = m1.add(m2);

    expect(result.cents).toBe(1500);
    expect(m1.cents).toBe(1000); // Inmutable
    expect(m2.cents).toBe(500);  // Inmutable
  });

  it('debe restar montos de manera inmutable', () => {
    const m1 = Money.fromCents(1000);
    const m2 = Money.fromCents(400);
    const result = m1.subtract(m2);

    expect(result.cents).toBe(600);
    expect(m1.cents).toBe(1000);
  });

  it('debe fallar al restar si el resultado sería negativo', () => {
    const m1 = Money.fromCents(500);
    const m2 = Money.fromCents(1000);
    expect(() => m1.subtract(m2)).toThrow();
  });

  it('debe comparar montos correctamente (equals, isGreaterThan, isLessThan, isZero)', () => {
    const a = Money.fromCents(1000);
    const b = Money.fromCents(1000);
    const c = Money.fromCents(500);
    const zero = Money.zero();

    expect(a.equals(b)).toBe(true);
    expect(a.equals(c)).toBe(false);
    expect(a.isGreaterThan(c)).toBe(true);
    expect(c.isLessThan(a)).toBe(true);
    expect(zero.isZero()).toBe(true);
  });
});

import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/infrastructure/http/app';
import { SqliteWalletRepository } from '../../src/infrastructure/persistence/SqliteWalletRepository';
import { Wallet } from '../../src/domain/entities/Wallet';
import { Money } from '../../src/domain/value-objects/Money';

describe('Wallet HTTP Integration Tests (SQLite, Idempotency & Auth)', () => {
  let app: any;
  let repository: SqliteWalletRepository;

  beforeEach(() => {
    repository = new SqliteWalletRepository(':memory:');
    app = createApp(repository);
  });

  it('debe retornar 401 si falta la API Key o es inválida', async () => {
    const resWithoutKey = await request(app)
      .post('/wallets')
      .send({ id: 'wallet-1' });
    expect(resWithoutKey.status).toBe(401);

    const resWithInvalidKey = await request(app)
      .post('/wallets')
      .set('x-api-key', 'wrong-key')
      .send({ id: 'wallet-1' });
    expect(resWithInvalidKey.status).toBe(401);
  });

  it('debe crear una billetera y consultar su saldo con API Key válida', async () => {
    const createRes = await request(app)
      .post('/wallets')
      .set('x-api-key', 'dev-secret-key')
      .send({ id: 'wallet-1' });

    expect(createRes.status).toBe(201);
    expect(createRes.body.id).toBe('wallet-1');
    expect(createRes.body.balance).toBe(0);

    const balanceRes = await request(app)
      .get('/wallets/wallet-1/balance')
      .set('x-api-key', 'dev-secret-key');

    expect(balanceRes.status).toBe(200);
    expect(balanceRes.body.balance).toBe(0);
  });

  it('debe permitir depositar dinero y consultar el saldo actualizado', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });

    const depositRes = await request(app)
      .post('/wallets/wallet-1/deposit')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 100.50 });

    expect(depositRes.status).toBe(200);
    expect(depositRes.body.balance).toBe(100.50);

    const balanceRes = await request(app)
      .get('/wallets/wallet-1/balance')
      .set('x-api-key', 'dev-secret-key');
    expect(balanceRes.body.balance).toBe(100.50);
  });

  it('debe permitir retirar dinero exitosamente', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });
    await request(app).post('/wallets/wallet-1/deposit').set('x-api-key', 'dev-secret-key').send({ amount: 200 });

    const withdrawRes = await request(app)
      .post('/wallets/wallet-1/withdraw')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 50 });

    expect(withdrawRes.status).toBe(200);
    expect(withdrawRes.body.balance).toBe(150);
  });

  it('debe retornar error al retirar más dinero del disponible (fondos insuficientes)', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });
    await request(app).post('/wallets/wallet-1/deposit').set('x-api-key', 'dev-secret-key').send({ amount: 50 });

    const withdrawRes = await request(app)
      .post('/wallets/wallet-1/withdraw')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 100 });

    expect(withdrawRes.status).toBe(400);
    expect(withdrawRes.body.error).toBeDefined();
  });

  it('debe transferir dinero entre dos billeteras', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-2' });

    await request(app).post('/wallets/wallet-1/deposit').set('x-api-key', 'dev-secret-key').send({ amount: 500 });

    const transferRes = await request(app)
      .post('/wallets/transfer')
      .set('x-api-key', 'dev-secret-key')
      .send({ sourceId: 'wallet-1', targetId: 'wallet-2', amount: 200 });

    expect(transferRes.status).toBe(200);

    const sourceBalance = await request(app).get('/wallets/wallet-1/balance').set('x-api-key', 'dev-secret-key');
    const targetBalance = await request(app).get('/wallets/wallet-2/balance').set('x-api-key', 'dev-secret-key');

    expect(sourceBalance.body.balance).toBe(300);
    expect(targetBalance.body.balance).toBe(200);
  });

  it('debe fallar al intentar transferir a la misma billetera', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });
    await request(app).post('/wallets/wallet-1/deposit').set('x-api-key', 'dev-secret-key').send({ amount: 500 });

    const transferRes = await request(app)
      .post('/wallets/transfer')
      .set('x-api-key', 'dev-secret-key')
      .send({ sourceId: 'wallet-1', targetId: 'wallet-1', amount: 100 });

    expect(transferRes.status).toBe(400);
    expect(transferRes.body.error).toBeDefined();
  });

  it('debe respetar el header Idempotency-Key en depósitos sin duplicar dinero', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });

    const firstRes = await request(app)
      .post('/wallets/wallet-1/deposit')
      .set('x-api-key', 'dev-secret-key')
      .set('Idempotency-Key', 'key-dep-1')
      .send({ amount: 100 });

    expect(firstRes.status).toBe(200);
    expect(firstRes.body.balance).toBe(100);

    const secondRes = await request(app)
      .post('/wallets/wallet-1/deposit')
      .set('x-api-key', 'dev-secret-key')
      .set('Idempotency-Key', 'key-dep-1')
      .send({ amount: 500 });

    expect(secondRes.status).toBe(200);
    expect(secondRes.body.balance).toBe(100);

    const balanceRes = await request(app).get('/wallets/wallet-1/balance').set('x-api-key', 'dev-secret-key');
    expect(balanceRes.body.balance).toBe(100);
  });

  it('debe registrar depósitos y retiros en el historial de transacciones y consultarlos con GET /wallets/:id/transactions', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });

    await request(app)
      .post('/wallets/wallet-1/deposit')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 300 });

    await request(app)
      .post('/wallets/wallet-1/withdraw')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 100 });

    const txRes = await request(app)
      .get('/wallets/wallet-1/transactions')
      .set('x-api-key', 'dev-secret-key');

    expect(txRes.status).toBe(200);
    expect(Array.isArray(txRes.body)).toBe(true);
    expect(txRes.body.length).toBe(2);

    const types = txRes.body.map((tx: any) => tx.type);
    expect(types).toContain('DEPOSIT');
    expect(types).toContain('WITHDRAW');

    const depositTx = txRes.body.find((tx: any) => tx.type === 'DEPOSIT');
    expect(depositTx.amount).toBe(300);
    expect(depositTx.targetWalletId).toBe('wallet-1');
    expect(depositTx.sourceWalletId).toBeNull();
    expect(depositTx.createdAt).toBeDefined();

    const withdrawTx = txRes.body.find((tx: any) => tx.type === 'WITHDRAW');
    expect(withdrawTx.amount).toBe(100);
    expect(withdrawTx.sourceWalletId).toBe('wallet-1');
    expect(withdrawTx.targetWalletId).toBeNull();
  });

  it('debe retornar un historial vacío para una billetera sin movimientos', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });

    const txRes = await request(app)
      .get('/wallets/wallet-1/transactions')
      .set('x-api-key', 'dev-secret-key');

    expect(txRes.status).toBe(200);
    expect(txRes.body).toEqual([]);
  });

  it('debe retornar 404 al consultar el historial de una billetera inexistente', async () => {
    const txRes = await request(app)
      .get('/wallets/does-not-exist/transactions')
      .set('x-api-key', 'dev-secret-key');

    expect(txRes.status).toBe(404);
    expect(txRes.body.error).toBeDefined();
  });

  it('debe registrar transferencias en el historial de la billetera origen y destino', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-2' });
    await request(app)
      .post('/wallets/wallet-1/deposit')
      .set('x-api-key', 'dev-secret-key')
      .send({ amount: 500 });

    await request(app)
      .post('/wallets/transfer')
      .set('x-api-key', 'dev-secret-key')
      .send({ sourceId: 'wallet-1', targetId: 'wallet-2', amount: 200 });

    const sourceHistory = await request(app)
      .get('/wallets/wallet-1/transactions')
      .set('x-api-key', 'dev-secret-key');
    expect(sourceHistory.status).toBe(200);
    expect(sourceHistory.body.length).toBe(2);
    const sourceTransfer = sourceHistory.body.find((tx: any) => tx.type === 'TRANSFER');
    expect(sourceTransfer).toBeDefined();
    expect(sourceTransfer.sourceWalletId).toBe('wallet-1');
    expect(sourceTransfer.targetWalletId).toBe('wallet-2');
    expect(sourceTransfer.amount).toBe(200);

    const targetHistory = await request(app)
      .get('/wallets/wallet-2/transactions')
      .set('x-api-key', 'dev-secret-key');
    expect(targetHistory.status).toBe(200);
    expect(targetHistory.body.length).toBe(1);
    expect(targetHistory.body[0].type).toBe('TRANSFER');
    expect(targetHistory.body[0].targetWalletId).toBe('wallet-2');
    expect(targetHistory.body[0].amount).toBe(200);
  });

  it('debe aplicar el query param limit al historial (por defecto 50, máximo 100)', async () => {
    await request(app).post('/wallets').set('x-api-key', 'dev-secret-key').send({ id: 'wallet-1' });

    for (let i = 0; i < 5; i++) {
      await request(app)
        .post('/wallets/wallet-1/deposit')
        .set('x-api-key', 'dev-secret-key')
        .send({ amount: 10 });
    }

    const limitedRes = await request(app)
      .get('/wallets/wallet-1/transactions?limit=2')
      .set('x-api-key', 'dev-secret-key');

    expect(limitedRes.status).toBe(200);
    expect(limitedRes.body.length).toBe(2);

    const invalidLimitRes = await request(app)
      .get('/wallets/wallet-1/transactions?limit=abc')
      .set('x-api-key', 'dev-secret-key');

    expect(invalidLimitRes.status).toBe(200);
    expect(invalidLimitRes.body.length).toBe(5);

    const bigWallet = Wallet.create('wallet-big');
    await repository.save(bigWallet);
    for (let i = 0; i < 105; i++) {
      const amount = Money.fromAmount(1);
      bigWallet.deposit(amount);
      await repository.deposit(bigWallet, amount);
    }

    const cappedRes = await request(app)
      .get('/wallets/wallet-big/transactions?limit=1000')
      .set('x-api-key', 'dev-secret-key');

    expect(cappedRes.status).toBe(200);
    expect(cappedRes.body.length).toBe(100);
  });
});

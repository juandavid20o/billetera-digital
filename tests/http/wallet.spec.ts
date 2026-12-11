import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/infrastructure/http/app';
import { SqliteWalletRepository } from '../../src/infrastructure/persistence/SqliteWalletRepository';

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
});

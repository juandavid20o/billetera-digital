import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { Wallet } from '../../domain/entities/Wallet';
import { WalletRepository } from '../../domain/repositories/WalletRepository';
import { Money } from '../../domain/value-objects/Money';

export class SqliteWalletRepository implements WalletRepository {
  private db: Database.Database;

  constructor(dbPath: string = 'data/wallet.db') {
    if (dbPath !== ':memory:') {
      const dir = path.dirname(dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
    this.db = new Database(dbPath);
    this.initTables();
  }

  private initTables(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS wallets (
        id TEXT PRIMARY KEY,
        balance_cents INTEGER NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL,
        source_wallet_id TEXT,
        target_wallet_id TEXT,
        amount_cents INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS idempotency_keys (
        key TEXT PRIMARY KEY,
        status_code INTEGER NOT NULL,
        response_body TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  async save(wallet: Wallet): Promise<void> {
    const stmt = this.db.prepare(`
      INSERT INTO wallets (id, balance_cents, updated_at)
      VALUES (?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        balance_cents = excluded.balance_cents,
        updated_at = excluded.updated_at
    `);
    stmt.run(wallet.id, wallet.balance.cents, new Date().toISOString());
  }

  async findById(id: string): Promise<Wallet | null> {
    const stmt = this.db.prepare(`SELECT id, balance_cents FROM wallets WHERE id = ?`);
    const row = stmt.get(id) as { id: string; balance_cents: number } | undefined;
    if (!row) return null;
    return Wallet.create(row.id, Money.fromCents(row.balance_cents));
  }

  async transfer(source: Wallet, target: Wallet, amount: Money): Promise<void> {
    const executeTransfer = this.db.transaction((src: Wallet, tgt: Wallet, amt: Money) => {
      const now = new Date().toISOString();
      const txId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

      const updateSrc = this.db.prepare(`
        UPDATE wallets SET balance_cents = ?, updated_at = ? WHERE id = ?
      `);
      updateSrc.run(src.balance.cents, now, src.id);

      const updateTgt = this.db.prepare(`
        UPDATE wallets SET balance_cents = ?, updated_at = ? WHERE id = ?
      `);
      updateTgt.run(tgt.balance.cents, now, tgt.id);

      const insertTx = this.db.prepare(`
        INSERT INTO transactions (id, type, source_wallet_id, target_wallet_id, amount_cents, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertTx.run(txId, 'TRANSFER', src.id, tgt.id, amt.cents, now);
    });

    executeTransfer(source, target, amount);
  }

  async deposit(wallet: Wallet, amount: Money): Promise<void> {
    const executeDeposit = this.db.transaction((w: Wallet, amt: Money) => {
      const now = new Date().toISOString();
      const txId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

      const updateW = this.db.prepare(`
        UPDATE wallets SET balance_cents = ?, updated_at = ? WHERE id = ?
      `);
      updateW.run(w.balance.cents, now, w.id);

      const insertTx = this.db.prepare(`
        INSERT INTO transactions (id, type, source_wallet_id, target_wallet_id, amount_cents, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertTx.run(txId, 'DEPOSIT', null, w.id, amt.cents, now);
    });

    executeDeposit(wallet, amount);
  }

  async withdraw(wallet: Wallet, amount: Money): Promise<void> {
    const executeWithdraw = this.db.transaction((w: Wallet, amt: Money) => {
      const now = new Date().toISOString();
      const txId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;

      const updateW = this.db.prepare(`
        UPDATE wallets SET balance_cents = ?, updated_at = ? WHERE id = ?
      `);
      updateW.run(w.balance.cents, now, w.id);

      const insertTx = this.db.prepare(`
        INSERT INTO transactions (id, type, source_wallet_id, target_wallet_id, amount_cents, created_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `);
      insertTx.run(txId, 'WITHDRAW', w.id, null, amt.cents, now);
    });

    executeWithdraw(wallet, amount);
  }

  async getTransactionHistory(walletId: string, limit: number = 50): Promise<any[]> {
    const normalizedLimit = Number.isFinite(limit)
      ? Math.min(Math.max(Math.floor(limit), 1), 100)
      : 50;

    const stmt = this.db.prepare(`
      SELECT id, type, source_wallet_id, target_wallet_id, amount_cents, created_at
      FROM transactions
      WHERE source_wallet_id = ? OR target_wallet_id = ?
      ORDER BY created_at DESC, rowid DESC
      LIMIT ?
    `);
    const rows = stmt.all(walletId, walletId, normalizedLimit) as Array<{
      id: string;
      type: string;
      source_wallet_id: string | null;
      target_wallet_id: string | null;
      amount_cents: number;
      created_at: string;
    }>;

    return rows.map(row => ({
      id: row.id,
      type: row.type,
      sourceWalletId: row.source_wallet_id,
      targetWalletId: row.target_wallet_id,
      amount: row.amount_cents / 100,
      createdAt: row.created_at
    }));
  }

  getIdempotency(key: string): { statusCode: number; responseBody: any } | null {
    const stmt = this.db.prepare(`SELECT status_code, response_body FROM idempotency_keys WHERE key = ?`);
    const row = stmt.get(key) as { status_code: number; response_body: string } | undefined;
    if (!row) return null;
    return {
      statusCode: row.status_code,
      responseBody: JSON.parse(row.response_body)
    };
  }

  saveIdempotency(key: string, statusCode: number, responseBody: any): void {
    const stmt = this.db.prepare(`
      INSERT OR IGNORE INTO idempotency_keys (key, status_code, response_body, created_at)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(key, statusCode, JSON.stringify(responseBody), new Date().toISOString());
  }

  public close(): void {
    this.db.close();
  }
}

import { createApp } from './infrastructure/http/app';
import { SqliteWalletRepository } from './infrastructure/persistence/SqliteWalletRepository';

const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
const walletRepository = new SqliteWalletRepository('data/wallet.db');
const app = createApp(walletRepository);

app.listen(port, () => {
  console.log(`Server is running on port ${port} using SQLite`);
});

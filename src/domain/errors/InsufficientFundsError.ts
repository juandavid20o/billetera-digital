export class InsufficientFundsError extends Error {
  constructor(message: string = 'Insufficient funds') {
    super(message);
    this.name = 'InsufficientFundsError';
    Object.setPrototypeOf(this, InsufficientFundsError.prototype);
  }
}

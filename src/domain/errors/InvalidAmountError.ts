export class InvalidAmountError extends Error {
  constructor(message: string = 'Invalid amount') {
    super(message);
    this.name = 'InvalidAmountError';
    Object.setPrototypeOf(this, InvalidAmountError.prototype);
  }
}

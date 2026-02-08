import { ActionExceptions } from './action-exceptions';

export class InsufficientBalanceException extends ActionExceptions {
	constructor() {
		super('Payment', 'Insufficient Funds');
	}
}

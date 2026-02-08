import { ActionExceptions } from './action-exceptions';

export class Web3CallbackFailedException extends ActionExceptions {
	constructor(action: string) {
		super(action, 'Something went wrong during web3 callback process!');
	}
}

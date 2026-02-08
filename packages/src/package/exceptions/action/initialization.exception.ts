import { ActionExceptions } from './action-exceptions';

export class InitializationException extends ActionExceptions {
	constructor() {
		super('', 'Provider not initialized.');
	}
}

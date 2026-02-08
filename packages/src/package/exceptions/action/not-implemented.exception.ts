import { ActionExceptions } from './action-exceptions';

export class ActionNotImplementedException extends ActionExceptions {
	constructor(action: string) {
		super(action, 'Not Implemented!');
	}
}

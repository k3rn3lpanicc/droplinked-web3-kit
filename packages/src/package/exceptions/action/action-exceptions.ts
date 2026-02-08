export class ActionExceptions extends Error {
	constructor(action: string, msg: string) {
		super(`${action}: ${msg}`);
		this.name = new.target.name;
	}
}

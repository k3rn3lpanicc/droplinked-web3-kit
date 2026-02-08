import { Chains } from '../../chains/chains';

export class ChainException extends Error {
	constructor(chain: Chains, msg: string) {
		const message = `<${chain}> ${msg}`;
		console.log(message);
		super(msg);
		this.name = new.target.name;
	}
}

import { Chains } from '../../chains/chains';
import { ChainException } from './chain-exceptions';

/**
 * Error thrown when unauthorized access is attempted.
 */
export class Unauthorized extends ChainException {
	public readonly method: string;
	public readonly from: string;
	public readonly to: string;

	constructor(chain: Chains, method: string, from: string, to: string) {
		super(chain, `Unauthorized access to ${method} from ${from} to ${to}`);
		this.method = method;
		this.from = from;
		this.to = to;
	}
}

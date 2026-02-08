import { Chains } from '../../chains/chains';
import { ChainException } from './chain-exceptions';

/**
 * Error thrown when invalid parameters are provided.
 */
export class InvalidParametersException extends ChainException {
	constructor(chain: Chains, message: string) {
		super(chain, `Invalid parameters: ${message}`);
	}
}

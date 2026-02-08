import { Chains } from '../../chains/chains';
import { ChainException } from './chain-exceptions';

export class ChainNotImplementedException extends ChainException {
	constructor(chain: Chains) {
		super(chain, 'Not Implemented!');
	}
}

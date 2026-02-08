import { Chains } from '../../chains/chains';
import { ChainException } from './chain-exceptions';

/**
 * Error thrown when metadata upload fails.
 */
export class MetadataUploadFailedException extends ChainException {
	constructor(chain: Chains, reason: string) {
		super(chain, `Metadata upload failed: ${reason}`);
	}
}

import { Chains } from '../../chains/chains';
import { WalletException } from './wallet-exceptions';

export class ChainNotSupportedException extends WalletException {
	constructor(walletName: string, chain: Chains) {
		super(walletName, `${chain} is not supported by this wallet.`);
	}
}

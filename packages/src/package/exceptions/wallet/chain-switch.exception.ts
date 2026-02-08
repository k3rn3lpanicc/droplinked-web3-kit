import { WalletException } from './wallet-exceptions';

export class ChainSwitchException extends WalletException {
	constructor(walletName: string) {
		super(walletName, `Failed to switch chains`);
	}
}

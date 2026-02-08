import { WalletException } from './wallet-exceptions';

export class ProviderException extends WalletException {
	constructor(walletName: string) {
		super(walletName, `Provider could not be initialized.`);
	}
}

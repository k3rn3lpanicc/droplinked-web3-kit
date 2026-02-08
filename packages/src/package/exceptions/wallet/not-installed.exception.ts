import { WalletException } from './wallet-exceptions';

export class WalletNotInstalledException extends WalletException {
	constructor(walletName: string) {
		super(walletName, `Not Installed.`);
	}
}

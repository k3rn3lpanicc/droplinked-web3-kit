import { WalletException } from './wallet-exceptions';

export class WalletNotFoundException extends WalletException {
	constructor(walletName: string, msg: string = '') {
		const message = `Wallet Not found ${msg}`;
		super(walletName, message);
	}
}

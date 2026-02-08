import { WalletException } from './wallet-exceptions';

export class NoAccountsFoundException extends WalletException {
	constructor(walletName: string) {
		super(walletName, `No accounts found.`);
	}
}

import { WalletException } from './wallet-exceptions';

export class UserDeniedException extends WalletException {
	constructor(walletName: string) {
		super(walletName, 'User denied the request');
	}
}

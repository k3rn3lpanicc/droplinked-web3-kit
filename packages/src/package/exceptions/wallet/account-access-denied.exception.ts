import { WalletException } from './wallet-exceptions';

export class AccountAccessDeniedException extends WalletException {
	constructor(walletName: string) {
		const message = `Cannot Access accounts (Access denied)`;
		super(walletName, message);
	}
}

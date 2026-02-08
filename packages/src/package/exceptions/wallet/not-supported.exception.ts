import { WalletException } from './wallet-exceptions';

export class NotSupportedException extends WalletException {
	constructor(walletName: string, group: string) {
		super(walletName, `${group} networks are not supported by this wallet.`);
	}
}

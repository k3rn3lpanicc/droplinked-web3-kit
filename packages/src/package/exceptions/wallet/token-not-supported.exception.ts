import { WalletException } from './wallet-exceptions';

export class TokenNotSupportedException extends WalletException {
	constructor(walletName: string, symbol: string) {
		super(walletName, `${symbol} token is not supported by this wallet.`);
	}
}

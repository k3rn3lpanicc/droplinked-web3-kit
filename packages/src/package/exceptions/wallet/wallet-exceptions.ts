export class WalletException extends Error {
	constructor(walletName: string, msg: string) {
		const message = `<${walletName}> ${msg}`;
		console.log(message);
		super(msg);
		this.name = new.target.name;
	}
}

import { KyInstance } from 'ky';
import { Network, Chains } from '../../chains/chains';
import {
	ILogin,
	ILoginResponse,
	IAuth,
	IAuthResponse,
	IPayment,
	IPaymentResponse,
	IClaimNFT,
	IClaimNFTResponse,
	IRecordProduct,
	IRecordResponse,
} from '../../dtos/action-inputs';
import { Web3Wallet } from '../wallet';
import { Wallets } from '../../dtos/wallets.enum';
import { Groups } from '../../groups/groups';
import { Stepizer } from '../../steps/base-stepizer';
import { ActionNotImplementedException } from '../../exceptions/action';
import { Actions } from '../../actions';
// UD Wallet only supports login and auth. Other actions will throw ActionNotImplementedException.
export class XionWallet extends Web3Wallet {
	constructor(stepizer: Stepizer) {
		super(Wallets.XION, Groups.XION, stepizer);
	}

	async login(
		inputs: ILogin & { network: Network; axiosInstance: KyInstance },
	): Promise<ILoginResponse> {
		console.log('XionWallet login called with inputs:', inputs);
		throw new ActionNotImplementedException(Actions.Login);
	}
	async auth(
		inputs: IAuth & { network: Network; axiosInstance: KyInstance },
	): Promise<IAuthResponse> {
		console.log('XionWallet auth called with inputs:', inputs);
		throw new ActionNotImplementedException(Actions.Auth);
	}
	payment(
		inputs: IPayment & { network: Network; axiosInstance: KyInstance },
	): Promise<IPaymentResponse> {
		console.error('Payment is not supported for Xion Wallet. inputs:', inputs);
		throw new ActionNotImplementedException(Actions.Payment);
	}
	claimNFT(
		inputs: IClaimNFT & { network: Network; axiosInstance: KyInstance },
	): Promise<IClaimNFTResponse> {
		console.error('Claim NFT is not supported for Xion Wallet. inputs:', inputs);
		throw new ActionNotImplementedException(Actions.ClaimNFT);
	}
	async recordProduct({
		axiosInstance,
		productId,
	}: IRecordProduct & { network: Network; axiosInstance: KyInstance }): Promise<IRecordResponse> {
		this.stepizer.changeStep('Recording product on Xion Wallet');
		const web3TxId = (
			(await axiosInstance.post('web3/record/xion', {
				json: {
					productId,
				},
				// eslint-disable-next-line @typescript-eslint/no-explicit-any
			})) as any
		).txId;
		this.stepizer.changeStep('Product recorded on Xion Wallet');
		return {
			transactionHash: '',
			transactionHashUrl: '',
			transactionId: web3TxId,
			productId: productId,
		};
	}
	async isWalletInstalled(): Promise<boolean> {
		// Because Xion is a web-based wallet, we can assume it's always "installed" as long as the user has access to the web. However, you might want to implement additional checks here based on your application's requirements.
		return true;
	}
	getInstallationLink(): { chrome: string; firefox: string; website: string } {
		return {
			chrome: '',
			firefox: '',
			website: '',
		};
	}
	async isWalletConnected(): Promise<boolean> {
		return true;
	}
	async getConnectedAccounts(): Promise<string[]> {
		return [];
	}
	supportsToken(chain: Chains, symbol: string): boolean {
		console.log(`Checking token support for ${symbol} on ${chain} in Xion Wallet`);
		return false;
	}
	supportsChain(chain: Chains): boolean {
		if (chain === Chains.XION) {
			return true;
		}
		return false;
	}
	async initializeProvider(): Promise<void> {
		return;
	}
}

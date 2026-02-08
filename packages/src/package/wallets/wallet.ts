import { KyInstance } from 'ky';
import { Chains, Network } from '../chains/chains';
import {
	IAuth,
	IAuthResponse,
	IClaimNFT,
	IClaimNFTResponse,
	ILogin,
	ILoginResponse,
	IPayment,
	IPaymentResponse,
	IRecordProduct,
	IRecordResponse,
} from '../dtos/action-inputs';
import { Wallets } from '../dtos/wallets.enum';
import { Groups } from '../groups/groups';
import { Stepizer } from '../steps/base-stepizer';

export abstract class Web3Wallet {
	name: Wallets;
	group: Groups;

	stepizer: Stepizer;
	constructor(name: Wallets, group: Groups, stepizer: Stepizer) {
		this.name = name;
		this.group = group;
		this.stepizer = stepizer;
	}

	abstract login(
		inputs: ILogin & { network: Network; axiosInstance: KyInstance },
	): Promise<ILoginResponse>;

	abstract auth(
		inputs: IAuth & { network: Network; axiosInstance: KyInstance },
	): Promise<IAuthResponse>;

	abstract payment(
		inputs: IPayment & { network: Network; axiosInstance: KyInstance },
	): Promise<IPaymentResponse>;

	abstract claimNFT(
		inputs: IClaimNFT & { network: Network; axiosInstance: KyInstance },
	): Promise<IClaimNFTResponse>;

	abstract recordProduct(
		inputs: IRecordProduct & { network: Network; axiosInstance: KyInstance },
	): Promise<IRecordResponse>;

	// This method checks whether the wallet is installed or not, it should be implemented by the base wallet not implementations
	abstract isWalletInstalled(): Promise<boolean>;

	// returns the url to install the wallet from.
	abstract getInstallationLink(): {
		chrome: string;
		firefox: string;
		website: string;
	};

	// returns true if the wallet is currently connected
	abstract isWalletConnected(): Promise<boolean>;

	// Returns the currently connected accounts
	abstract getConnectedAccounts(): Promise<string[]>;

	// Checks whether this wallet supports payments with this token or not
	abstract supportsToken(chain: Chains, symbol: string): boolean;

	// Checks whether this chain is supported by this wallet or not
	abstract supportsChain(chain: Chains): boolean;

	abstract initializeProvider(): Promise<void>;
}

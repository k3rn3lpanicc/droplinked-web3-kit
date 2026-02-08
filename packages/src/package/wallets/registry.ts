import { KyInstance } from 'ky';
import { Actions } from '../actions';
import { Chains, getGroupOfChain, Network } from '../chains/chains';
import {
	ActionInputs,
	IAuth,
	IClaimNFT,
	ILogin,
	IPayment,
	IRecordProduct,
} from '../dtos/action-inputs';
import { Wallets } from '../dtos/wallets.enum';
import { ActionNotImplementedException } from '../exceptions/action';
import {
	ChainNotSupportedException,
	NotSupportedException,
	WalletNotFoundException,
	WalletNotInstalledException,
} from '../exceptions/wallet';
import { Stepizer } from '../steps/base-stepizer';
import { MetamaskEVMWallet } from './metamask/evm/metamask-evm.wallet';
import { MetamaskSolanaWallet } from './metamask/sol/metamask-sol.wallet';
import { PhantomEVMWallet } from './phantom/evm/phantom-evm.wallet';
import { PhantomSolanaWallet } from './phantom/sol/phantom-sol.wallet';
import { Web3Wallet } from './wallet';
import { TrustWalletEVMWallet } from './trust-wallet/evm/trust-wallet-evm.wallet';
import { Groups } from '../groups/groups';
import { UnstoppableDomainsWallet } from './unstoppable-domains/ud.wallet';
import { XionWallet } from './xion/xion.wallet';

export class WalletRegistry {
	wallets: Web3Wallet[] = [];
	constructor(stepizer: Stepizer) {
		this.wallets.push(
			new MetamaskEVMWallet(stepizer),
			new MetamaskSolanaWallet(stepizer),
			new PhantomEVMWallet(stepizer),
			new PhantomSolanaWallet(stepizer),
			new TrustWalletEVMWallet(stepizer),
			new UnstoppableDomainsWallet(stepizer),
			new XionWallet(stepizer),
		);
	}

	async initializeAllProviders() {
		for (const wallet of this.wallets) {
			await wallet.initializeProvider();
		}
	}

	private async getWallet(name: Wallets, group: string) {
		const wallets = this.wallets.filter(
			(wallet) => wallet.name.toLowerCase() === name.toLowerCase(),
		);
		if (wallets.length == 0) {
			throw new WalletNotFoundException(name);
		}

		const wallet = wallets.find((wallet) => wallet.group.toLowerCase() === group.toLowerCase());

		if (!wallet) {
			throw new NotSupportedException(name, group);
		}

		if (!(await wallet.isWalletInstalled())) {
			throw new WalletNotInstalledException(name);
		}

		return wallet;
	}

	private getGroup(chain: Chains) {
		return getGroupOfChain(chain);
	}

	async doAction(
		wallet: Wallets,
		action: Actions,
		inputs: ActionInputs,
		network: Network,
		axiosInstance: KyInstance,
	) {
		let walletInstance: Web3Wallet;
		// if inputs is instance of anything but IClaimNFT, then we can determine the chain and group beforehand. For IClaimNFT, we will determine the chain support later in the respective wallet method because it might not always have chain information in the inputs.
		if (!('orderId' in inputs) && !('skuId' in inputs)) {
			console.log(
				`Calling wallet for action ${action} on ${inputs.chain} ${network} using ${wallet}`,
			);

			walletInstance = await this.getWallet(wallet, this.getGroup(inputs.chain));
			if (!walletInstance.supportsChain(inputs.chain)) {
				throw new ChainNotSupportedException(walletInstance.name, inputs.chain);
			}
		} else {
			walletInstance = await this.getWallet(wallet, Groups.EVM); // We currently only support claim NFT action for EVM wallets, so we can default to EVM group here. We will do more specific chain support check inside the claimNFT method of each wallet.
		}
		switch (action) {
			case Actions.Login:
				return await walletInstance.login({
					axiosInstance,
					network,
					...(inputs as ILogin),
				});
			case Actions.Record:
				return await walletInstance.recordProduct({
					axiosInstance,
					network,
					...(inputs as IRecordProduct),
				});
			case Actions.Auth:
				return await walletInstance.auth({ axiosInstance, network, ...(inputs as IAuth) });
			case Actions.ClaimNFT:
				return await walletInstance.claimNFT({
					axiosInstance,
					network,
					...(inputs as IClaimNFT),
				});
			case Actions.Payment:
				return await walletInstance.payment({
					axiosInstance,
					network,
					...(inputs as IPayment),
				});
			default:
				throw new ActionNotImplementedException('');
		}
	}

	injectWallet(wallet: Web3Wallet): WalletRegistry {
		this.wallets.push(wallet);
		return this;
	}
}

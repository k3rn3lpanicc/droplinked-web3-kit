import { Chains, isChainInGroup } from '../../../chains/chains';
import { Groups } from '../../../groups/groups';
import { Stepizer } from '../../../steps/base-stepizer';
import { EVMBaseWallet } from '../../evm-provider/evm-base-wallet';
import { Wallets } from '../../../dtos/wallets.enum';

export class MetamaskEVMWallet extends EVMBaseWallet {
	constructor(stepizer: Stepizer) {
		super(
			{
				group: Groups.EVM,
				installationLink: {
					website: 'https://metamask.io/download',
					chrome: 'https://chrome.google.com/webstore/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn',
					firefox: 'https://addons.mozilla.org/en-US/firefox/addon/ether-metamask/',
				},
				wallet: Wallets.Metamask,
			},
			stepizer,
		);
	}

	supportsToken(chain: Chains, symbol: string): boolean {
		console.log(`Checking support for ${symbol} on ${chain}`);
		if (!this.supportsChain(chain)) {
			return false;
		}
		return true;
	}

	supportsChain(chain: Chains): boolean {
		return isChainInGroup(chain, Groups.EVM);
	}
}

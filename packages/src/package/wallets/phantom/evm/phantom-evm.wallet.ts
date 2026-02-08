import { Chains } from '../../../chains/chains';
import { Groups } from '../../../groups/groups';
import { Stepizer } from '../../../steps/base-stepizer';
import { EVMBaseWallet } from '../../evm-provider/evm-base-wallet';
import { Wallets } from '../../../dtos/wallets.enum';

export class PhantomEVMWallet extends EVMBaseWallet {
	constructor(stepizer: Stepizer) {
		super(
			{
				group: Groups.EVM,
				installationLink: {
					website: 'https://phantom.app/',
					chrome: 'https://chrome.google.com/webstore/detail/phantom/bfnaelmomeimhlpmgjnjophhpkkoljpa',
					firefox: 'https://addons.mozilla.org/en-US/firefox/addon/phantom-app/',
				},
				wallet: Wallets.Phantom,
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
		// Currently Phantom only supports BASE, POLYGON, and ETH chains in evm side
		return [Chains.BASE, Chains.POLYGON, Chains.ETH].includes(chain);
	}
}

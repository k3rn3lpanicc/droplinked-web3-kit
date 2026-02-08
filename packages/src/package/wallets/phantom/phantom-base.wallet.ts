import { Wallets } from '../../dtos/wallets.enum';
import { Groups } from '../../groups/groups';
import { Stepizer } from '../../steps/base-stepizer';
import { Web3Wallet } from '../wallet';

export abstract class PhantomBaseWallet extends Web3Wallet {
	constructor(group: Groups, stepizer: Stepizer) {
		super(Wallets.Phantom, group, stepizer);
	}

	async isWalletInstalled(): Promise<boolean> {
		// Fallback: EIP-6963 announced providers
		let found = false;

		function onAnnounce(event: CustomEvent) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const detail = event.detail as { info?: { name?: string }; provider?: any };
			if (detail?.info?.name?.toLowerCase() === 'phantom') {
				found = true;
			}
		}

		window.addEventListener('eip6963:announceProvider', onAnnounce as EventListener);

		// Request wallets to announce themselves
		window.dispatchEvent(new Event('eip6963:requestProvider'));

		// Wait for announcements up to timeout
		await new Promise((resolve) => setTimeout(resolve, 700));

		window.removeEventListener('eip6963:announceProvider', onAnnounce as EventListener);

		return found;
	}

	getInstallationLink(): {
		chrome: string;
		firefox: string;
		website: string;
	} {
		return {
			website: 'https://phantom.app/',
			chrome: 'https://chrome.google.com/webstore/detail/phantom/bfnaelmomeimhlpmgjnjophhpkkoljpa',
			firefox: 'https://addons.mozilla.org/en-US/firefox/addon/phantom-app/',
		};
	}
}

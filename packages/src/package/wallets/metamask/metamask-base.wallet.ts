import { Wallets } from '../../dtos/wallets.enum';
import { Groups } from '../../groups/groups';
import { Stepizer } from '../../steps/base-stepizer';
import { Web3Wallet } from '../wallet';

export abstract class MetamaskBaseWallet extends Web3Wallet {
	constructor(group: Groups, stepizer: Stepizer) {
		super(Wallets.Metamask, group, stepizer);
	}

	async isWalletInstalled(): Promise<boolean> {
		// Check EIP-6963 announced providers (multi-wallet environments)
		let found = false;

		function onAnnounce(event: CustomEvent) {
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const detail = event.detail as { info?: { name?: string }; provider?: any };
			if (detail?.info?.name?.toLowerCase() === 'metamask') {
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
			website: 'https://metamask.io/download',
			chrome: 'https://chrome.google.com/webstore/detail/metamask/nkbihfbeogaeaoehlefnkodbefgpgknn',
			firefox: 'https://addons.mozilla.org/en-US/firefox/addon/ether-metamask/',
		};
	}
}

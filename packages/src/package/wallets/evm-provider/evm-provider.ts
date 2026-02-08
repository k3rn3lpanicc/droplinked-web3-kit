// typescript
export interface Eip6963Info {
	name: string;
	rdns?: string;
}

export interface Eip6963Provider {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	request: (args: { method: string; params?: any[] }) => Promise<any>;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	on?: (event: string, handler: (...args: any[]) => void) => void;
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	removeListener?: (event: string, handler: (...args: any[]) => void) => void;
	isMetaMask?: boolean;
}

export async function getEvmProviderByWalletName(
	walletName: string,
	timeoutMs = 500,
): Promise<Eip6963Provider | null> {
	return new Promise((resolve) => {
		const providers: Array<{ provider: Eip6963Provider; info: Eip6963Info }> = [];

		function onAnnounce(event: CustomEvent) {
			const detail = event.detail as { provider: Eip6963Provider; info: Eip6963Info };
			if (!detail?.provider || !detail?.info) return;
			providers.push(detail);
		}

		window.addEventListener('eip6963:announceProvider', onAnnounce as EventListener);

		// Request wallets to announce themselves
		window.dispatchEvent(new Event('eip6963:requestProvider'));

		setTimeout(() => {
			window.removeEventListener('eip6963:announceProvider', onAnnounce as EventListener);
			console.log(
				`EIP-6963 providers announced:`,
				providers.map((p) => p.info.name),
			);
			// Find provider by wallet name (case-insensitive)
			const match = providers.find(
				({ info }) =>
					info.name === walletName ||
					info.name.toLowerCase() === walletName.toLowerCase(),
			);

			if (match) {
				resolve(match.provider);
				return;
			}

			// Legacy fallback for MetaMask
			// eslint-disable-next-line @typescript-eslint/no-explicit-any
			const ethereum = (window as any).ethereum as Eip6963Provider | undefined;
			if (walletName.toLowerCase() === 'metamask' && ethereum?.isMetaMask) {
				resolve(ethereum);
				return;
			}

			resolve(null);
		}, timeoutMs);
	});
}

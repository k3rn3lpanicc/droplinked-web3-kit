import { ChainNotImplementedException } from '../exceptions/chain';
import { Groups } from '../groups/groups';

export enum Network {
	TESTNET = 'TESTNET',
	MAINNET = 'MAINNET',
}

export enum Chains {
	POLYGON = 'POLYGON',
	BINANCE = 'BINANCE',
	SKALE = 'SKALE',
	BASE = 'BASE',
	LINEA = 'LINEA',
	ETH = 'ETH',
	SOLANA = 'SOLANA',
	REDBELLY = 'REDBELLY',
	UNSTOPPABLE = 'UNSTOPPABLE',
	BITLAYER = 'BITLAYER',
	XION = 'XION',
}
export type ChainDetails = {
	chainName: string;
	chainId: string;
	nativeCurrency: { name: string; decimals: number; symbol: string };
	rpcUrls: string[];
};

export type Chain = {
	name: Chains;
	group: Groups;
	[Network.TESTNET]: ChainDetails;
	[Network.MAINNET]: ChainDetails;
};

export const chains: Chain[] = [
	// First, EVM chains
	{
		name: Chains.BINANCE,
		group: Groups.EVM,
		[Network.TESTNET]: {
			chainName: 'Smart Chain - Testnet',
			chainId: '0x61',
			nativeCurrency: { name: 'BNB', decimals: 18, symbol: 'BNB' },
			rpcUrls: ['https://bsc-testnet-dataseed.bnbchain.org/'],
		},
		[Network.MAINNET]: {
			chainName: 'Smart Chain',
			chainId: '0x38',
			nativeCurrency: { name: 'BNB', decimals: 18, symbol: 'BNB' },
			rpcUrls: ['https://bsc-dataseed.binance.org/'],
		},
	},
	{
		name: Chains.POLYGON,
		group: Groups.EVM,
		[Network.TESTNET]: {
			chainName: 'Polygon Amoy Testnet',
			chainId: '0x13882',
			nativeCurrency: { name: 'MATIC', decimals: 18, symbol: 'MATIC' },
			rpcUrls: ['https://rpc-amoy.polygon.technology'],
		},
		[Network.MAINNET]: {
			chainName: 'Polygon Mainnet',
			chainId: '0x89',
			nativeCurrency: { name: 'MATIC', decimals: 18, symbol: 'MATIC' },
			rpcUrls: ['https://polygon-rpc.com/'],
		},
	},
	{
		name: Chains.SKALE,
		group: Groups.EVM,
		[Network.TESTNET]: {
			chainName: 'SKALE Testnet Calypso Hub',
			chainId: '0x3A14269B',
			nativeCurrency: { name: 'sFUEL', decimals: 18, symbol: 'sFUEL' },
			rpcUrls: ['https://testnet.skalenodes.com/v1/giant-half-dual-testnet'],
		},
		[Network.MAINNET]: {
			chainName: 'SKALE Calypso Hub',
			chainId: '0x5D456C62',
			nativeCurrency: { name: 'sFUEL', decimals: 18, symbol: 'sFUEL' },
			rpcUrls: ['https://mainnet.skalenodes.com/v1/honorable-steel-rasalhague'],
		},
	},
	{
		name: Chains.BASE,
		group: Groups.EVM,
		[Network.TESTNET]: {
			chainName: 'Base Sepolia',
			chainId: '0x14a34',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'ETH' },
			rpcUrls: ['https://sepolia.base.org'],
		},
		[Network.MAINNET]: {
			chainName: 'Base Mainnet',
			chainId: '0x2105',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'ETH' },
			rpcUrls: ['https://mainnet.base.org/'],
		},
	},
	{
		name: Chains.LINEA,
		group: Groups.EVM,
		[Network.MAINNET]: {
			chainName: 'Linea',
			chainId: '0xe708',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'LineaETH' },
			rpcUrls: ['https://rpc.linea.build'],
		},
		[Network.TESTNET]: {
			chainName: 'Linea',
			chainId: '0xe705',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'LineaETH' },
			rpcUrls: ['https://rpc.sepolia.linea.build'],
		},
	},
	{
		name: Chains.ETH,
		group: Groups.EVM,
		[Network.MAINNET]: {
			chainName: 'Ethereum',
			chainId: '0x1',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'ETH' },
			rpcUrls: ['https://mainnet.infura.io/v3/'],
		},
		[Network.TESTNET]: {
			chainName: 'Sepolia',
			chainId: '0xaa36a7',
			nativeCurrency: { name: 'ETH', decimals: 18, symbol: 'ETH' },
			rpcUrls: ['https://eth-sepolia.public.blastapi.io/'],
		},
	},
	{
		name: Chains.REDBELLY,
		group: Groups.EVM,
		[Network.TESTNET]: {
			chainName: 'Redbelly Network Testnet',
			chainId: '0x99',
			nativeCurrency: { name: 'RBNT', decimals: 18, symbol: 'RBNT' },
			rpcUrls: ['https://governors.testnet.redbelly.network'],
		},
		[Network.MAINNET]: {
			chainName: 'Redbelly Network Mainnet',
			chainId: '0x97',
			nativeCurrency: { name: 'RBNT', decimals: 18, symbol: 'RBNT' },
			rpcUrls: ['https://governors.mainnet.redbelly.network'],
		},
	},
	{
		name: Chains.BITLAYER,
		group: Groups.EVM,
		[Network.MAINNET]: {
			chainName: 'Bitlayer Mainnet',
			chainId: '0x310C5',
			nativeCurrency: { name: 'BTC', decimals: 18, symbol: 'BTC' },
			rpcUrls: ['https://rpc.bitlayer.org'],
		},
		[Network.TESTNET]: {
			chainName: 'Bitlayer Testnet',
			chainId: '0x3106A',
			nativeCurrency: { name: 'BTC', decimals: 18, symbol: 'BTC' },
			rpcUrls: ['https://testnet-rpc.bitlayer.org'],
		},
	},
	// Now solana
	{
		name: Chains.SOLANA,
		group: Groups.SOL,
		[Network.MAINNET]: {
			chainName: 'Solana Mainnet',
			chainId: '0x1',
			nativeCurrency: { name: 'SOL', decimals: 9, symbol: 'SOL' },
			rpcUrls: [],
		},
		[Network.TESTNET]: {
			chainName: 'Solana Testnet',
			chainId: '0x01',
			nativeCurrency: { name: 'SOL', decimals: 9, symbol: 'SOL' },
			rpcUrls: [],
		},
	},
	// Now xion
	{
		name: Chains.XION,
		group: Groups.XION,
		[Network.MAINNET]: {
			chainName: 'Xion Mainnet',
			chainId: '0x1',
			nativeCurrency: { name: 'XION', decimals: 6, symbol: 'XION' },
			rpcUrls: [],
		},
		[Network.TESTNET]: {
			chainName: 'Xion Testnet',
			chainId: '0x01',
			nativeCurrency: { name: 'XION', decimals: 6, symbol: 'XION' },
			rpcUrls: [],
		},
	},
	// Now UNSTOPPABLE
	{
		name: Chains.UNSTOPPABLE,
		group: Groups.UD,
		[Network.MAINNET]: {
			chainName: 'Unstoppable Domains Mainnet',
			chainId: '0x1',
			nativeCurrency: { name: 'UD', decimals: 18, symbol: 'UD' },
			rpcUrls: [],
		},
		[Network.TESTNET]: {
			chainName: 'Unstoppable Domains Testnet',
			chainId: '0x01',
			nativeCurrency: { name: 'UD', decimals: 18, symbol: 'UD' },
			rpcUrls: [],
		},
	},
];

export function getChainByName(chainName: Chains): Chain {
	const chain = chains.find((chain) => chain.name.toLowerCase() === chainName.toLowerCase());
	if (!chain) {
		throw new ChainNotImplementedException(chainName);
	}
	return chain;
}

export function getGroupOfChain(chainName: Chains): Groups {
	return getChainByName(chainName).group;
}

export function isChainInGroup(chainName: Chains, group: Groups): boolean {
	return getGroupOfChain(chainName) === group;
}

export function getChainsByGroup(group: Groups): Chain[] {
	return chains.filter((chain) => chain.group === group);
}

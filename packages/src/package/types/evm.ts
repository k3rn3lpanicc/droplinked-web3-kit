import { ethers } from 'ethers';
import { Chains, Network } from '../chains/chains';
import { KyInstance } from 'ky';
import { Stepizer } from '../steps/base-stepizer';

export type DroplinkedChainConfig = {
	provider: ethers.providers.Web3Provider;
	chain: Chains;
	network: Network;
};

export interface IWeb3Context {
	modalInterface: Stepizer;
	axiosInstance: KyInstance;
	shopContractAddress?: string;
	nftContract?: string;
}

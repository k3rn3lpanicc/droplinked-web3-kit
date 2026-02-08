import { ethers } from 'ethers';

/* eslint-disable @typescript-eslint/no-explicit-any */
export interface IChainPayment {
	chainLinkRoundId?: string;
	totalPrice: any;
	tbdValues: number[] | ethers.BigNumber[];
	tbdReceivers: string[];
	tokenAddress?: string;
	memo: string;
}

export const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
export const SkaleUsdcAddressForTestnet = '0x2aebcdc4f9f9149a50422fff86198cb0939ea165';
export const SkaleUsdcAddressForMainnet = '0x7Cf76E740Cb23b99337b21F392F22c47Ad910c67';

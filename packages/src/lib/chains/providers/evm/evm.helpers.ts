import { ethers } from 'ethers';
import { IChainPayment } from '../../dto/interfaces/chain-payment.interface';
import { KyInstance } from 'ky';
import { Chain, Network } from '../../../web3';

/* eslint-disable @typescript-eslint/no-explicit-any */
export async function uploadMetadata(
  metadata: any,
  skuID: string,
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.post(`uploader/cdn-upload-json`, {
      json: {
        data: metadata,
        key: `record-metadata/${skuID}.json`
      },
    })
  ).json() as any);
  return res.url;
}


export async function updateUris(
  txId: string,
  uris: string[],
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.put(`web3/record/transactions/${txId}/uris`, {
      json: {
        uris,
      },
    })
  ).json() as any);
  return res.data;
}


export async function updateHash(
  txId: string,
  transactionHash: string,
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.put(`web3/record/transactions/${txId}/hash`, {
      json: {
        transactionHash,
      },
    })
  ).json() as any);
  return res.data;
}

export async function getCartData(
  orderID: string,
  tokenType: string,
  paymentType: string,
  walletAddress: string,
  axiosInstance: KyInstance
): Promise<{ paymentData: IChainPayment; orderID: string }> {
  const result = (
    (await (
      await axiosInstance.get(
        `web3/payment/distribution/${orderID}/${tokenType}/${paymentType}/${walletAddress}`
      )
    ).json()) as any
  ).data;
  return {
    paymentData: result.data as IChainPayment,
    orderID: result.orderID,
  };
}

export type AirdropReceivers = { receiver: string; amount: number }[];

export interface AirdropResponse {
  shopId: string;
  tokenAddress: string;
  tokenId: string;
  chain: Chain;
  networkName: Network;
  receivers: AirdropReceivers;
  status: string;
}

export async function getAirdropData(
  airdropID: string,
  axiosInstance: KyInstance
): Promise<AirdropResponse> {
  const result = (await (
    await axiosInstance.get(`nfts/airdrop/${airdropID}`)
  ).json()) as any;
  return result;
}

export async function getNonce(
  walletAddress: string,
  axiosInstance: KyInstance
): Promise<number> {
  return (
    (await (
      await axiosInstance.get(`web3/auth/nonce?wallet=${walletAddress}`)
    ).json()) as any
  ).data as number;
}

export async function checkWallet(signer: ethers.Signer, address: string) {
  if (
    (await signer.getAddress()).toLocaleLowerCase() !==
    address.toLocaleLowerCase()
  ) {
    throw new Error('Address does not match signer address');
  }
}

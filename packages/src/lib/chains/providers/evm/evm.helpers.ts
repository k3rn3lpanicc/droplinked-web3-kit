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
  transactionType: "record" | "payment",
  txId: string,
  transactionHash: string,
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.put(`web3/${transactionType}/transactions/${txId}/hash`, {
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
  axiosInstance: KyInstance
): Promise<{ paymentData: IChainPayment; orderID: string }> {
  const result = (
    (await (
      await axiosInstance.get(
        `web3/payment/distribution/${orderID}/${tokenType}/${paymentType}`
      )
    ).json()) as any
  );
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
  ) as number;
}

export async function checkWallet(signer: ethers.Signer, address: string) {
  if (
    (await signer.getAddress()).toLocaleLowerCase() !==
    address.toLocaleLowerCase()
  ) {
    throw new Error('Address does not match signer address');
  }
}

export interface GetTxLinkParams {
  blockchain: string;
  transactionHash: string;
  isTestnet?: boolean;
}

export function getTransactionLink({
  blockchain,
  transactionHash,
  isTestnet = false,
}: GetTxLinkParams): string {
  const hash = transactionHash.trim();

  switch (blockchain.toUpperCase()) {
    case 'CASPER':
      return `https://${isTestnet ? 'testnet.' : ''}cspr.live/deploy/${hash}`;

    case 'STACKS':
      return `https://explorer.hiro.so/txid/${hash}?chain=${isTestnet ? 'testnet' : 'mainnet'
        }`;

    case 'POLYGON':
      return `https://${isTestnet ? 'amoy.' : ''}polygonscan.com/tx/${hash}`;

    case 'XRPLSIDECHAIN':
      return `https://evm-sidechain.xrpl.org/tx/${hash}`;

    case 'BINANCE':
      return `https://${isTestnet ? 'testnet.' : ''}bscscan.com/tx/${hash}`;

    case 'NEAR':
      return `https://explorer.${isTestnet ? 'testnet' : 'mainnet'
        }.aurora.dev/tx/${hash}`;

    case 'BASE':
      return `https://base${isTestnet ? '-sepolia' : ''
        }.blockscout.com/tx/${hash}`;

    case 'LINEA':
      return `https://${isTestnet ? 'sepolia.' : ''}lineascan.build/tx/${hash}`;

    case 'ETH':
      return `https://${isTestnet ? 'sepolia.' : ''}etherscan.io/tx/${hash}`;

    case 'SOLANA':
      return `https://explorer.solana.com/tx/${hash}?cluster=${isTestnet ? 'devnet' : 'mainnet'
        }`;

    case 'REDBELLY':
      return isTestnet
        ? `https://redbelly.testnet.routescan.io/tx/${hash}`
        : `https://redbelly.routescan.io/tx/${hash}`;

    case 'SKALE':
      return `https://${isTestnet
        ? 'giant-half-dual-testnet.explorer.testnet.skalenodes.com'
        : 'honorable-steel-rasalhague.explorer.mainnet.skalenodes.com'
        }/tx/${hash}`;

    case 'BITLAYER':
      return isTestnet
        ? `https://testnet.btrscan.com/tx/${hash}`
        : `https://www.btrscan.com/tx/${hash}`;

    default:
      return '';
  }
}
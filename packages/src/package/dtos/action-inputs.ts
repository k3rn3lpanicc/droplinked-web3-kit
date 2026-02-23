import { Chains } from '../chains/chains';
import { Uint256 } from '../groups/chain-structs';
import { PaymentTokens } from './payment-dto';

export type IRecordProduct = {
  chain: Chains;
  productId: string;
  shopId: string;
  onShopDeployed: (
    shopContractAddress: string,
    nftContractAddress: string,
    transactionHash?: string
  ) => Promise<void>;
};

export type IAuth =
  | {
      chain: Chains;
    }
  | {
      chain: Chains.UNSTOPPABLE;
      udClientId: string; // Optional client ID for Unstoppable Domains login
      redirectUri: string; // Optional redirect URI for Unstoppable Domains login
    };
export type ILogin =
  | {
      chain: Chains;
    }
  | {
      chain: Chains.UNSTOPPABLE;
      udClientId: string; // Optional client ID for Unstoppable Domains login
      redirectUri: string; // Optional redirect URI for Unstoppable Domains login
    };

export type IPayment = {
  shopId: string;
  chain: Chains;
  orderID: string;
  paymentToken: PaymentTokens;
};

export type IClaimNFT = {
  orderId: string;
  skuId: string;
};

export type ActionInputs =
  | IAuth
  | ILogin
  | IPayment
  | IRecordProduct
  | IClaimNFT;

export interface IRecordResponse {
  transactionHash: string;
  productId?: Uint256;
  transactionId: string;
  transactionHashUrl: string;
}

export type ILoginResponse =
  | {
      address: string;
    }
  | {
      wallet: string;
      publicKey: string;
      address: string;
      signature: string;
      nonce: string;
      signedDate: string;
      type: string;
    };

export type IAuthResponse =
  | {
      address: string;
      signature: string;
      nonce: number;
      date: string;
    }
  | {
      wallet: string;
      publicKey: string;
      address: string;
      signature: string;
      nonce: string;
      signedDate: string;
      type: string;
    };

export interface IPaymentResponse {
  transactionHash: string;
  cryptoAmount: Uint256;
  orderID: string;
  transactionId: string;
}

export interface IClaimNFTResponse {
  transactionHash: string;
  transactionUrl: string;
}

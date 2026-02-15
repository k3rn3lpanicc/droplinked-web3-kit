/* eslint-disable @typescript-eslint/no-explicit-any */
import { ethers } from 'ethers';
import { DroplinkedChainConfig, IWeb3Context } from '../../types/evm';
import { shopABI } from '../abis/shop.abi';
import { ClaimNFTInputs, DROPLINKED_MANAGER } from '../../types/claim';
import { UserDeniedException } from '../../exceptions/wallet';
import { Eip6963Provider } from '../../wallets/evm-provider/evm-provider';
import { Chains, getChainByName, Network } from '../../chains/chains';
import { ensureWalletOnChainFromConfig, getTransactionLink } from './utils';
import { KyInstance } from 'ky';
import { Stepizer } from '../../steps/base-stepizer';
import { getPurchaseSignature, sendClaim } from '../backend/api';

export async function doClaimNFT(
  data: ClaimNFTInputs,
  chainConfig: DroplinkedChainConfig,
  context: IWeb3Context
) {
  const { modalInterface } = context;
  const signer = chainConfig.provider.getSigner();
  modalInterface.changeStep('Claiming NFTs');
  const contract = new ethers.Contract(
    context.shopContractAddress as string,
    shopABI,
    signer
  );
  try {
    // TODO: Remove this
    console.log(DROPLINKED_MANAGER, data.signature.signature, {
      cart: data.signature.purchaseData.map((item) => {
        return {
          amount: item.amount,
          productId: item.productId,
          nullifier: item.nullifier,
        };
      }),
      shop: context.shopContractAddress,
    });
    type PurchasedItem = {
      amount: number;
      productId: ethers.BigNumberish;
      nullifier: ethers.BigNumberish;
    };
    const cart: PurchasedItem[] = data.signature.purchaseData.map((item) => {
      return {
        amount: item.amount,
        productId: ethers.BigNumber.from(item.productId),
        nullifier: ethers.BigNumber.from(item.nullifier),
      };
    });
    modalInterface.changeStep('Sending Transaction');
    const tx = await contract['claimPurchase'](
      DROPLINKED_MANAGER,
      data.signature.signature,
      {
        cart: cart,
        shop: context.shopContractAddress,
      }
    );
    modalInterface.changeStep('Waiting for confirmation');
    await tx.wait();
    modalInterface.changeStep('NFT Claimed!');
    return {
      transactionHash: tx.hash,
    };
  } catch (e: any) {
    console.error(e);
    if (e.code && e.code.toString() === 'ACTION_REJECTED') {
      context.modalInterface.error(
        'Transaction Rejected',
        'Transaction Rejected by the user'
      );
      throw new UserDeniedException('Transaction Rejected');
    }
    try {
      const err = contract.interface.parseError(e.data);
      if (err.name === 'OwnableUnauthorizedAccount')
        context.modalInterface.error('Ownable Error', err.name);
      context.modalInterface.error(e, e);
      throw e;
    } catch (error) {
      console.log(
        'Could not parse error with ABI, showing generic error',
        error
      );
      modalInterface.error(
        `Unexpected error occurred`,
        `An unexpected error occurred, please try again. If the issue persists, contact support.`
      );
      throw error;
    }
  }
}

export async function claimNFT({
  provider,
  axiosInstance,
  stepizer,
  orderId,
  skuId,
  network,
}: {
  orderId: string;
  skuId: string;
  network: Network;
  provider: Eip6963Provider;
  axiosInstance: KyInstance;
  stepizer: Stepizer;
}) {
  const web3Provider = new ethers.providers.Web3Provider(provider, 'any');
  // Get purchase signature and shop contract address from backend
  const { shopContractAddress, signature, networkName, nftId, claimed } =
    await getPurchaseSignature(orderId, skuId, axiosInstance);

  if (claimed) {
    stepizer.error(
      'Already Claimed',
      'This NFT has already been claimed for this order.'
    );
    throw new Error('NFT already claimed');
  }
  const chain = networkName as Chains;

  // Ensure wallet is on the correct chain
  await ensureWalletOnChainFromConfig(
    web3Provider,
    getChainByName(chain),
    network
  );
  const chainConfig: DroplinkedChainConfig = {
    chain: chain,
    network: network,
    provider: web3Provider,
  };

  const context: IWeb3Context = {
    axiosInstance: axiosInstance,
    modalInterface: stepizer,
    nftContract: '',
    shopContractAddress,
  };

  const result = await doClaimNFT(
    {
      signature,
    },
    chainConfig,
    context
  );
  await sendClaim(nftId, result.transactionHash, axiosInstance);
  const transactionUrl = getTransactionLink({
    blockchain: chain,
    transactionHash: result.transactionHash,
    isTestnet: network === Network.TESTNET,
  });
  return {
    ...result,
    transactionUrl,
  };
}

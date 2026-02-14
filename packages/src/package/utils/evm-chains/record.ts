/* eslint-disable @typescript-eslint/no-explicit-any */
import { ethers } from 'ethers';
import { IProductDetails, ISKUDetails, NFTType } from '../../types/product';
import {
  deleteRecordTransaction,
  getProductDataForRecord,
  getShopDeployInfo,
  getShopInfo,
  startRecord,
  updateHash,
  updateUris,
  uploadMetadata,
  web3Callback,
} from '../backend/api';
import {
  InvalidParametersException,
  Unauthorized,
} from '../../exceptions/chain';
import { DroplinkedChainConfig, IWeb3Context } from '../../types/evm';
import { shopABI } from '../abis/shop.abi';
import { Chains, getChainByName, Network } from '../../chains/chains';
import { IRecordProduct, IRecordResponse } from '../../dtos/action-inputs';
import { KyInstance } from 'ky';
import { Stepizer } from '../../steps/base-stepizer';
import { Eip6963Provider } from '../../wallets/evm-provider/evm-provider';
import {
  ensureWalletOnChainFromConfig,
  getBaseUrl,
  getTransactionLink,
} from './utils';
import { Web3CallbackFailedException } from '../../exceptions/action';
import { deployEVMShop } from './deploy-shop';

function getRecordData(
  product: ISKUDetails & IProductDetails,
  metadataURL: string,
  nftContract: string
) {
  const { acceptsManageWallet, amount, royalty, type } = product;
  return {
    nftAddress: nftContract,
    uri: metadataURL,
    amount: amount,
    accepted: acceptsManageWallet,
    affiliatePercentage: royalty,
    royalty: royalty,
    nftType: NFTType.ERC1155,
    productType: type,
  };
}

async function prepareRecordData(
  chainConfig: DroplinkedChainConfig,
  skuData: ISKUDetails,
  productData: IProductDetails,
  context: IWeb3Context
) {
  const { nftContract } = context;

  if (!nftContract) {
    throw new InvalidParametersException(chainConfig.chain, 'nftContract');
  }

  const { description } = productData;
  const { skuID } = skuData;
  const recordData = { ...skuData, ...productData };

  const properties = {
    ...recordData.skuProperties,
  };

  const metadata = {
    name: recordData.productTitle,
    description: description,
    image: recordData.imageUrl,
    properties: properties,
  };

  const metadataURL = await uploadMetadata(
    metadata,
    skuID,
    context.axiosInstance
  );
  const product = getRecordData(recordData, metadataURL, nftContract);
  return product;
}

export async function doRecordProduct(
  chainConfig: DroplinkedChainConfig,
  context: IWeb3Context,
  product: IProductDetails,
  skus: ISKUDetails[]
): Promise<{ transactionHash: string; metadataUrls: string[] }> {
  const { modalInterface, nftContract, shopContractAddress } = context;
  if (!nftContract || !shopContractAddress) {
    modalInterface.error(
      'Invalid Parameters',
      'nftContract||shopContractAddress'
    );
    throw new InvalidParametersException(
      chainConfig.chain,
      `nftContract||shopContractAddress`
    );
  }

  modalInterface.changeStep('Connecting to wallet');

  const signer = chainConfig.provider.getSigner();
  const contract = new ethers.Contract(shopContractAddress, shopABI, signer);

  try {
    modalInterface.changeStep('Preparing products for recording');
    const products = await Promise.all(
      skus.map((sku) => prepareRecordData(chainConfig, sku, product, context))
    );
    let tx;
    if (chainConfig.chain !== Chains.SKALE) {
      await contract.callStatic['mintAndRegisterBatch'](products);
      modalInterface.changeStep('Recording products on blockchain');
      tx = await contract['mintAndRegisterBatch'](products);
    } else {
      modalInterface.changeStep('Recording products on blockchain');
      tx = await contract['mintAndRegisterBatch'](products);
    }
    modalInterface.changeStep('Waiting for transaction confirmation');
    await tx.wait();
    return {
      transactionHash: tx.hash,
      metadataUrls: products.map((p) => p.uri),
    };
  } catch (e: any) {
    if (e.code && e.code.toString() === 'ACTION_REJECTED') {
      context.modalInterface.error('Transaction Rejected', 'ACTION_REJECTED');
      throw new Error('Transaction Rejected');
    }
    try {
      if (e.data && e.data !== '0x') {
        const err = contract.interface.parseError(e.data);
        if (err.name === 'OwnableUnauthorizedAccount') {
          context.modalInterface.error(
            'Unauthorized',
            'OwnableUnauthorizedAccount'
          );
          throw new Unauthorized(
            chainConfig.chain,
            'record',
            await signer.getAddress(),
            shopContractAddress
          );
        } else {
          context.modalInterface.error(err.name, err.args.join(', '));
        }
        context.modalInterface.error(e, err.name);
        throw e;
      } else {
        modalInterface.error('Transaction reverted without reason', `${e}`);
        throw e;
      }
    } catch (error) {
      modalInterface.error(`Unexpected error`, `${error}`);
      throw error;
    }
  }
}

export async function recordProduct({
  productId,
  chain,
  axiosInstance,
  shopId,
  network,
  stepizer,
  provider,
}: IRecordProduct & {
  network: Network;
  axiosInstance: KyInstance;
  stepizer: Stepizer;
  provider: Eip6963Provider;
}): Promise<IRecordResponse> {
  let nftContractAddress = '';
  let shopContractAddress = '';
  stepizer.changeStep('Starting record process');

  if (shopId !== '') {
    const res = await getShopInfo(chain, shopId, axiosInstance);
    nftContractAddress = res.nftContractAddress;
    shopContractAddress = res.shopContractAddress;
  }

  const web3Provider = new ethers.providers.Web3Provider(provider, 'any');

  if (!nftContractAddress || !shopContractAddress) {
    stepizer.changeStep('Deploying shop contract');
    const chainConfig: DroplinkedChainConfig = {
      chain: chain,
      network: network,
      provider: web3Provider,
    };

    const context: IWeb3Context = {
      axiosInstance: axiosInstance,
      modalInterface: stepizer,
      nftContract: '',
      shopContractAddress: '',
    };
    const { description, logo, name, url, deployedContracts } =
      await getShopDeployInfo(shopId, axiosInstance);
    const { deployedNFTAddress, deployedShopAddress, transactionHash } =
      await deployEVMShop(chainConfig, context, {
        shopName: name,
        shopAddress: url,
        shopLogo: logo,
        shopDescription: description,
      });
    const newDeployedContracts = [
      ...(deployedContracts || []),
      {
        type: chain,
        deployedShopAddress: deployedShopAddress,
        transactionId: transactionHash,
        deployedNFTAddress: deployedNFTAddress,
        isCircle: false,
        platform: 'DROPLINKED',
        status: 'SUCCESS',
      },
    ];
    console.log({ newDeployedContracts });
    // TODO: Update backend with new shop info including deployed contracts
    // TODO: But for that, we need the accessToken as inputs
    // await axiosInstance.patch(`/shops/v2`, {
    // 	json: newDeployedContracts,
    // });

    nftContractAddress = deployedNFTAddress;
    shopContractAddress = deployedShopAddress;
    stepizer.changeStep('Shop deployed successfully');
  }

  await ensureWalletOnChainFromConfig(
    web3Provider,
    getChainByName(chain),
    network
  );

  const { productData, skuData } = await getProductDataForRecord(
    productId,
    axiosInstance
  );

  if (!shopId) throw new InvalidParametersException(chain, 'shopId');

  // Start the record process by notifying backend to create a record entry
  const txId = await startRecord(
    productId,
    skuData.map((s) => s.skuID),
    shopId,
    chain,
    [],
    axiosInstance
  );
  // from now on, if anything fails, we should delete the record entry or mark it as failed
  try {
    // await this.handleWallet(this.address);
    // await this.handleChain();
    const chainConfig: DroplinkedChainConfig = {
      chain: chain,
      network: network,
      provider: web3Provider,
    };

    const context: IWeb3Context = {
      axiosInstance: axiosInstance,
      modalInterface: stepizer,
      nftContract: nftContractAddress,
      shopContractAddress: shopContractAddress,
    };

    const result = await doRecordProduct(
      chainConfig,
      context,
      productData,
      skuData
    );
    await updateUris(txId, result.metadataUrls, axiosInstance);
    await updateHash('record', txId, result.transactionHash, axiosInstance);
    const callbackUrl = `${getBaseUrl(
      network
    )}/web3/record/callback/events/${txId}`;
    const callbackResults = await web3Callback(
      result.transactionHash,
      chain,
      Network[network],
      callbackUrl
    );
    if (!callbackResults) {
      throw new Web3CallbackFailedException(`Record`);
    }
    return {
      ...result,
      transactionId: txId,
      transactionHashUrl: getTransactionLink({
        blockchain: chain,
        transactionHash: result.transactionHash,
        isTestnet: network !== Network.MAINNET,
      }),
    };
  } catch (error: any) {
    console.error('Error during recording process:', error);
    await deleteRecordTransaction(txId, axiosInstance);
    throw error;
  }
}

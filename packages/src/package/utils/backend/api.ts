import ky, { KyInstance } from 'ky';
import { Chains, Network } from '../../chains/chains';
import {
  BackendProduct,
  IProductDetails,
  ISKUDetails,
  ProductType,
} from '../../types/product';
import { InvalidParametersException } from '../../exceptions/chain';
import { IChainPayment } from '../../types/payment';
import { PurchaseSignature } from '../../types/claim';

export async function uploadMetadata(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  metadata: any,
  skuID: string,
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.post(`uploader/cdn-upload-json`, {
      json: {
        data: metadata,
        key: `record-metadata/${skuID}.json`,
      },
    })
  )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .json() as any);
  return res.url;
}

export async function startRecord(
  productId: string,
  skuIds: string[],
  shopId: string,
  chain: Chains,
  uris: string[],
  axiosInstance: KyInstance
) {
  return (
    (
      (await (
        await axiosInstance.post(`web3/record/transactions`, {
          json: {
            uris: uris,
            network: chain,
            data: {
              productId: productId,
              skuIds: skuIds,
            },
            productId: productId,
            skuIds: skuIds,
            metadata: {},
            shopId: shopId,
            txType: 'RECORD',
          },
        })
      )
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .json()) as any
    ).data.id
  );
}

export async function getShopInfo(
  chain: Chains,
  shopId: string,
  axiosInstance: KyInstance
): Promise<{ nftContractAddress: string; shopContractAddress: string }> {
  const result = (
    (
      (await (
        await axiosInstance.get(`shops/v2/public/${shopId}`)
      )
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .json()) as any
    ).data.deployedContracts as {
      deployedShopAddress: string;
      deployedNFTAddress: string;
      type: string;
    }[]
  ).filter((item) => item.type === chain);
  if (result.length === 0) {
    return {
      nftContractAddress: '',
      shopContractAddress: '',
    };
  }
  return {
    nftContractAddress: result[0].deployedNFTAddress,
    shopContractAddress: result[0].deployedShopAddress,
  };
}
export async function deleteRecordTransaction(
  txId: string,
  axiosInstance: KyInstance
) {
  await axiosInstance.delete(`web3/record/transactions/${txId}`);
}

export async function web3Callback(
  transactionHash: string,
  chain: string,
  network: string,
  callbackUrl: string
) {
  const headers = {
    'X-API-KEY': 'ho8homr9e8p4fwii7tjiz41xs4hlbl2h4i',
  };
  const axiosInstance: KyInstance = ky.create({
    headers,
    prefixUrl:
      network === 'TESTNET'
        ? 'https://web3dev.droplinked.com/'
        : 'https://web3.droplinked.com/',
  });

  return (
    (
      (await (
        await axiosInstance.post('transactions', {
          json: {
            transaction_id: transactionHash,
            callback_url: callbackUrl,
            chain: chain,
            network: network,
          },
          headers,
        })
      )
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .json()) as any
    ).data
  );
}

export async function getProductData(
  productId: string,
  axiosInstance: KyInstance
): Promise<BackendProduct> {
  return (
    (
      (await (
        await axiosInstance.get(`product-v2/public/${productId}`)
      )
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .json()) as any
    ).data
  );
}

export async function transformProductData(
  productId: string,
  axiosInstance: KyInstance
): Promise<{
  productData: IProductDetails;
  skuData: ISKUDetails[];
}> {
  const productData = await getProductData(productId, axiosInstance);
  if (!productData || productData.skus.length === 0) {
    throw new Error('Product not found or no SKUs available');
  }
  return {
    productData: {
      acceptsManageWallet: true,
      commission: productData.affiliate.commissionPercent || 0,
      description: productData.description,
      productTitle: productData.title,
      royalty: productData.skus[0].royalty || 0,
      type:
        ProductType[
          productData.type.toUpperCase() as keyof typeof ProductType
        ] || ProductType.DIGITAL,
    },
    skuData: productData.skus.map((sku) => {
      return {
        amount: sku.inventory.quantity,
        imageUrl:
          productData.images[productData.defaultImageIndex]?.original || '',
        skuID: sku.id,
        skuProperties: sku,
      };
    }),
  };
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
  )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .json() as any);
  return res.data;
}

export async function updateHash(
  transactionType: 'record' | 'payment',
  txId: string,
  transactionHash: string,
  axiosInstance: KyInstance
) {
  const res = await ((
    await axiosInstance.put(
      `web3/${transactionType}/transactions/${txId}/hash`,
      {
        json: {
          transactionHash,
        },
      }
    )
  )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .json() as any);
  return res.data;
}

export async function getProductDataForRecord(
  productId: string,
  axiosInstance: KyInstance
) {
  if (!productId) {
    throw new InvalidParametersException(Chains.BASE, 'Product ID is required');
  }
  let productData: IProductDetails;
  let skuData: ISKUDetails[] = [];
  try {
    const { productData: pd, skuData: sd } = await transformProductData(
      productId,
      axiosInstance
    );
    productData = pd;
    skuData = sd;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (e: any) {
    throw new Error(`Failed to fetch product data: ${e}`);
  }
  if (!productData || skuData.length === 0) {
    throw new Error('Product not found or no SKUs available');
  }
  return { productData, skuData };
}

export async function getNonce(
  walletAddress: string,
  axiosInstance: KyInstance
): Promise<number> {
  return (
    (await (
      await axiosInstance.get(`web3/auth/nonce?wallet=${walletAddress}`)
    )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .json()) as any as number
  );
}

async function getAddress(
  chain: Chains,
  network: Network,
  addressType: 'Deployer' | 'Proxy' | 'FundsProxy' | 'Airdrop'
): Promise<string> {
  const toPascalCase = (str: string) =>
    str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();

  try {
    const apiPrefix = network === Network.TESTNET ? 'apiv3dev' : 'apiv3';
    const chainName = toPascalCase(chain);
    const networkName = toPascalCase(Network[network]);
    const url = `https://${apiPrefix}.droplinked.com/storage/${chainName}${networkName}ContractAddress${addressType}`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const response = (await await ky.get(url).json()) as any;
    return response.value;
  } catch (error) {
    console.error(
      `Failed to fetch ${addressType.toLowerCase()} address:`,
      error
    );
    throw new Error(`Unable to get ${addressType.toLowerCase()} address`);
  }
}

export async function getDeployerAddress(
  chain: Chains,
  network: Network
): Promise<string> {
  return getAddress(chain, network, 'Deployer');
}

export async function getProxyAddress(
  chain: Chains,
  network: Network
): Promise<string> {
  return getAddress(chain, network, 'Proxy');
}

export async function startPayment(
  orderId: string,
  tokenType: string,
  paymentType: string,
  shopId: string,
  axiosInstance: KyInstance
) {
  return (
    (
      (await (
        await axiosInstance.post(`web3/payment/transactions`, {
          json: {
            network: paymentType,
            token: tokenType,
            shopId: shopId,
            orderId: orderId,
          },
        })
      )
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        .json()) as any
    ).data.id
  );
}

export async function getCartData(
  orderID: string,
  tokenType: string,
  paymentType: string,
  axiosInstance: KyInstance
): Promise<{ paymentData: IChainPayment; orderID: string }> {
  const result = (await (
    await axiosInstance.get(
      `web3/payment/distribution/${orderID}/${tokenType}/${paymentType}`
    )
  )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .json()) as any;
  return {
    paymentData: result.data as IChainPayment,
    orderID: result.orderID,
  };
}

export async function getPurchaseSignature(
  orderId: string,
  skuId: string,
  axiosInstance: KyInstance
): Promise<{
  signature: PurchaseSignature;
  shopContractAddress: string;
  networkName: string;
  nftId: string;
  claimed: boolean;
}> {
  const result = (await (
    await axiosInstance.get(`nfts/by-order?orderId=${orderId}&skuId=${skuId}`)
  )
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .json()) as any;
  console.log('Purchase signature response:', result);
  return {
    signature: result.purchaseSignature,
    shopContractAddress: result.shopContractAddress,
    networkName: result.networkName,
    nftId: result._id,
    claimed: result.claimed,
  };
}

export async function sendClaim(
  nftId: string,
  transactionId: string,
  axiosInstance: KyInstance
) {
  return (
    (await (
      await axiosInstance.post(`nfts/transfer`, {
        json: {
          transactionId,
          nftId,
        },
      })
    )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .json()) as any
  );
}

export async function getShopByteCode(): Promise<string> {
  try {
    const url = `https://apiv3dev.droplinked.com/storage/shopByteCodeType0`;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result = String(((await await ky.get(url).json()) as any).value);
    return result;
  } catch (err) {
    console.error(`Failed to get shop bytecode: ${err}`);
    throw new Error(`Unable to get shop bytecode`);
  }
}

interface ShopDeployedContract {
  chainId: string;
  type: string;
  deployedShopAddress: string;
  deployedNFTAddress: string;
  transactionId: string;
  status: string;
  platform: string;
  isCircle: boolean;
}

export async function getShopDeployInfo(
  shopId: string,
  axiosInstance: KyInstance
): Promise<{
  name: string;
  description: string;
  logo: string;
  url: string;
  deployedContracts: ShopDeployedContract[];
}> {
  const result = (
    (await (
      await axiosInstance.get(`shops/v2/public/${shopId}`)
    )
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .json()) as any
  ).data as {
    name: string;
    description: string;
    logo: string;
    url: string;
    deployedContracts: ShopDeployedContract[];
  };
  return {
    name: result.name,
    description: result.description,
    logo: result.logo,
    url: result.url,
    deployedContracts: result.deployedContracts,
  };
}

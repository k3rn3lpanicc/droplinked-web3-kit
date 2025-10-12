import ky, { KyInstance } from "ky";
import { Chain } from "../chains";
import { IProductDetails, ISKUDetails } from "../interfaces/record-web3-product.interface";
import { ProductType } from "../constants/chain-structs";

interface IgetLink {
    blockchain: string;
    hashkey: string;
    isTestnet: boolean;
}

type Product = {
    id: string;
    title: string;
    slug: string;
    description: string;
    collectionId: string;
    shopId: string;
    type: "digital" | "physical" | "pod";
    status: "published" | "draft" | "archived" | string;
    tags: string[];
    images: {
        original: string;
        thumbnail: string;
        alt: string;
    }[];
    defaultImageIndex: number;
    isVisible: boolean;
    publishAt: string;
    isPurchasable: boolean;
    sortOrder: number;
    affiliate: {
        enabled: boolean;
        commissionPercent: number | null;
    };
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    properties: { [key: string]: any }[];
    deletedAt: string | null;
    skuIds: string[];
    skus: {
        id: string;
        type: "digital" | "physical";
        price: number;
        rawPrice: number | null;
        royalty: number;
        inventory: {
            policy: boolean;
            quantity: number;
        };
        externalId: string;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        attributes: { [key: string]: any }[];
        dimensions: {
            width: number;
            length: number;
            height: number;
            weight: number | null;
        };
        record: {
            status: "pending" | "active" | "disabled" | string;
        };
    }[];
    createdAt: string;
    updatedAt: string;
};

export const hashkeyModel = {
    getLink: ({ blockchain, hashkey, isTestnet }: IgetLink) => {
        switch (blockchain) {
            case 'CASPER':
                return `https://${isTestnet ? 'testnet.' : ''
                    }cspr.live/deploy/${hashkey}`;
            case 'STACKS':
                return `https://explorer.hiro.so/txid/${hashkey}?chain=${isTestnet ? 'testnet' : 'mainnet'
                    }`;
            case 'POLYGON':
                return `https://${isTestnet ? 'amoy.' : ''
                    }polygonscan.com/tx/${hashkey}`;
            case 'XRPLSIDECHAIN':
                return `https://evm-sidechain.xrpl.org/tx/${hashkey}`;
            case 'BINANCE':
                return `https://${isTestnet ? 'testnet.' : ''
                    }bscscan.com/tx/${hashkey}`;
            case 'NEAR':
                return `https://explorer.${isTestnet ? 'testnet' : 'mainnet'
                    }.aurora.dev/tx/${hashkey}`;
            case 'BASE':
                return `https://base${isTestnet ? '-sepolia' : ''
                    }.blockscout.com/tx/${hashkey}`;
            case 'LINEA':
                return `https://${isTestnet ? 'sepolia' : ''
                    }.lineascan.build/tx/${hashkey}`;
            case 'ETH':
                return `https://${isTestnet ? 'sepolia' : ''
                    }.etherscan.io/tx/${hashkey}`;
            case 'SOLANA':
                return `https://explorer.solana.com/tx/${hashkey}?cluster=devnet`;
            case 'REDBELLY':
                return isTestnet
                    ? `https://redbelly.testnet.routescan.io/tx/${hashkey}`
                    : `https://redbelly.routescan.io/tx/${hashkey}`;
            case 'SKALE':
                return `https://${isTestnet
                    ? 'giant-half-dual-testnet.explorer.testnet.skalenodes.com'
                    : 'honorable-steel-rasalhague.explorer.mainnet.skalenodes.com'
                    }/tx/${hashkey}`;
            case 'BITLAYER':
                return isTestnet
                    ? `https://testnet.btrscan.com/tx/${hashkey}`
                    : `https://www.btrscan.com/tx/${hashkey}`;
            default:
                return '';
        }
    },
};

export async function getShopInfo(
    chain: Chain,
    shopId: string,
    axiosInstance: KyInstance
): Promise<{ nftContractAddress: string; shopContractAddress: string }> {
    const result = ((
        (await (
            await axiosInstance.get(
                `shops/v2/public/${shopId}`,
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data.deployedContracts as { deployedShopAddress: string; deployedNFTAddress: string; type: string }[]).filter((item) => item.type === chain);
    if (result.length === 0) {
        return {
            nftContractAddress: "",
            shopContractAddress: ""
        };
    }
    return {
        nftContractAddress: result[0].deployedNFTAddress,
        shopContractAddress: result[0].deployedShopAddress,
    };
}

export async function getProductData(productId: string, axiosInstance: KyInstance): Promise<Product> {
    return (
        (await (
            await axiosInstance.get(
                `product-v2/public/${productId}`,
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data
}

export async function transformProductData(productId: string, axiosInstance: KyInstance): Promise<{
    productData: IProductDetails,
    skuData: ISKUDetails[]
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
            type: ProductType[productData.type.toUpperCase() as keyof typeof ProductType] || ProductType.DIGITAL,
        },
        skuData: productData.skus.map((sku) => {
            return {
                amount: sku.inventory.quantity,
                imageUrl: productData.images[productData.defaultImageIndex]?.original || '',
                skuID: sku.id,
                skuProperties: sku,
            };
        })
    };
}

export async function web3Callback(transactionHash: string, chain: string, network: string, callbackUrl: string) {
    const headers = {
        'X-API-KEY': 'ho8homr9e8p4fwii7tjiz41xs4hlbl2h4i',

    };
    const axiosInstance: KyInstance = ky.create({
        headers,
        prefixUrl: network === 'TESTNET' ? 'https://web3dev.droplinked.com/' : 'https://web3.droplinked.com/',
    });

    return (
        (await (
            await axiosInstance.post(
                'transactions',
                {
                    json: {
                        transaction_id: transactionHash,
                        callback_url: callbackUrl,
                        chain: chain,
                        network: network
                    },
                    headers
                }
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data
}

export async function startRecord(productId: string, skuIds: string[], shopId: string, chain: Chain, uris: string[], axiosInstance: KyInstance) {
    return (
        (await (
            await axiosInstance.post(
                `web3/record/transactions`,
                {
                    json: {
                        "uris": uris,
                        "network": chain,
                        "data": {
                            "productId": productId,
                            "skuIds": skuIds
                        },
                        'productId': productId,
                        "skuIds": skuIds,
                        "metadata": {},
                        "shopId": shopId,
                        "txType": "RECORD",
                    }
                }
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data.id
}

export async function startPayment(orderId: string, tokenType: string, paymentType: string, walletAddress: string, shopId: string, axiosInstance: KyInstance) {
    return (
        (await (
            await axiosInstance.post(
                `web3/payment/transactions`,
                {
                    json: {
                        "network": paymentType,
                        "token": tokenType,
                        "shopId": shopId,
                        "orderId": orderId,
                    }
                }
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data.data
}

export async function sendRecordAllToBackend(chain: Chain, body: {
    deploy_hash: string,
    commision: string,
    productId: string;
    royalty?: number,
}, axiosInstance: KyInstance, isTestnet: boolean): Promise<{ message: string }> {
    const deploy_hash_link = hashkeyModel.getLink({ blockchain: chain, hashkey: body.deploy_hash, isTestnet });
    return (
        (await (
            await axiosInstance.post(
                `sku/record-all/${chain}`,
                {
                    json: { ...body, deploy_hash_link, canBeAffiliated: parseFloat(body.commision) > 0 }
                }
            )
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
        ).json()) as any
    ).data.data as { message: string };
}

type Uint256 = bigint | string | number;

export enum NFTType {
	ERC1155,
	ERC721,
}

export enum ProductType {
	DIGITAL,
	POD,
	PHYSICAL,
}

export type Product = {
	tokenId: Uint256;
	nftAddress: string;
	nftType: NFTType;
	productType: ProductType;
	affiliatePercentage: Uint256;
};

export interface IProductDetails {
	productTitle: string;
	description: string;
	commission: number;
	type: ProductType;
	acceptsManageWallet: boolean;
	royalty: number;
}

export interface ISKUDetails {
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
	skuProperties: any;
	imageUrl: string;
	amount: number;
	skuID: string;
}

export type BackendProduct = {
	id: string;
	title: string;
	slug: string;
	description: string;
	collectionId: string;
	shopId: string;
	type: 'digital' | 'physical' | 'pod';
	status: 'published' | 'draft' | 'archived' | string;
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
		type: 'digital' | 'physical';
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
			status: 'pending' | 'active' | 'disabled' | string;
		};
	}[];
	createdAt: string;
	updatedAt: string;
};

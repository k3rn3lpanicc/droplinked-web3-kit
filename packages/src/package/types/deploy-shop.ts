export interface IDeployShop {
	shopName: string;
	shopAddress: string;
	shopLogo: string;
	shopDescription: string;
}

export type DeployShopResponse = {
	deployedShopAddress: string;
	deployedNFTAddress: string;
	transactionHash: string;
};

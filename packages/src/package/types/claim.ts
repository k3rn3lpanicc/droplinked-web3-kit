export const DROPLINKED_MANAGER = '0x2F86E1B1A69D259b9609b40E3cbEBEa29946f979';

export type PurchaseConfirmationData = {
	amount: number;
	productId: string;
	nullifier: string;
}[];

export type PurchaseSignature = {
	signature: string;
	purchaseData: PurchaseConfirmationData;
};

export interface ClaimNFTInputs {
	signature: PurchaseSignature;
}

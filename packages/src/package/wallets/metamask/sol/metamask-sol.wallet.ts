/* eslint-disable @typescript-eslint/no-explicit-any */
import { getWallets, Wallet, WalletAccount } from '@wallet-standard/core';
import {
	clusterApiUrl,
	Connection,
	PublicKey,
	Transaction,
	TransactionMessage,
	VersionedTransaction,
} from '@solana/web3.js';

import { Chains, isChainInGroup, Network } from '../../../chains/chains';
import {
	IAuth,
	IAuthResponse,
	IClaimNFT,
	IClaimNFTResponse,
	ILogin,
	ILoginResponse,
	IPayment,
	IPaymentResponse,
	IRecordProduct,
	IRecordResponse,
} from '../../../dtos/action-inputs';
import { ActionNotImplementedException } from '../../../exceptions/action';
import { WalletNotFoundException } from '../../../exceptions/wallet';
import { Groups } from '../../../groups/groups';
import { Stepizer } from '../../../steps/base-stepizer';
import { MetamaskBaseWallet } from '../metamask-base.wallet';
import { getCartData, getNonce, startPayment, updateHash } from '../../../utils/backend/api';
import { KyInstance } from 'ky';
import { base58 } from 'ethers/lib/utils';
import { IChainPayment } from '../../../types/payment';
import {
	createAssociatedTokenAccountIdempotentInstruction,
	createTransferCheckedInstruction,
	getAssociatedTokenAddressSync,
	getMint,
	TOKEN_2022_PROGRAM_ID,
	TOKEN_PROGRAM_ID,
} from '@solana/spl-token';
import { ethers } from 'ethers';

export class MetamaskSolanaWallet extends MetamaskBaseWallet {
	private wallet?: Wallet;
	private account?: WalletAccount;
	private publicKey?: PublicKey;
	private connection?: Connection;

	constructor(stepizer: Stepizer) {
		super(Groups.SOL, stepizer);
	}

	async initializeProvider(): Promise<void> {
		// No injected window provider for this flow; we discover via Wallet Standard.
		return;
	}

	// --- helpers ---
	private async connectMetaMaskSolanaOrThrow(): Promise<{
		wallet: Wallet;
		account: WalletAccount;
		publicKey: PublicKey;
	}> {
		const discovered = getWallets().get();

		const wallets = (discovered || []).filter(
			(w) =>
				w?.features?.['standard:connect'] &&
				(w.features['solana:signAndSendTransaction'] ||
					w.features['solana:signTransaction']) &&
				w.name === 'MetaMask',
		);

		console.log(
			'Discovered Wallets with Solana support:',
			wallets?.map((w) => w.name),
		);

		if (!wallets.length) {
			throw new Error(
				'MetaMask (Wallet Standard) Solana wallet not found. Install MetaMask + Solana Snap support.',
			);
		}

		const wallet = wallets[0];

		const { accounts } = await (wallet.features['standard:connect'] as any).connect();
		if (!accounts?.length) throw new Error('No account returned by MetaMask.');

		const account = accounts[0];
		const pkBytes =
			(account as any).publicKey || (account as any).addressBytes || (account as any).address;
		const publicKey = new PublicKey(pkBytes);

		// cache
		this.wallet = wallet;
		this.account = account;
		this.publicKey = publicKey;

		return { wallet, account, publicKey };
	}

	private async signLoginLikeMessage(params: {
		account: WalletAccount;
		wallet: Wallet;
		message: string;
	}): Promise<string> {
		const { account, wallet, message } = params;

		const encodedMessage = new TextEncoder().encode(message);

		const signFeature: any =
			wallet.features['standard:signMessage'] || wallet.features['solana:signMessage'];

		if (!signFeature?.signMessage) {
			const featureKeys = Object.keys(wallet.features || {});
			throw new Error(
				`MetaMask wallet does not support message signing. Available features: ${featureKeys.join(', ')}`,
			);
		}

		const res = await signFeature.signMessage({
			account,
			message: encodedMessage,
		});

		// ---- Normalize signature bytes across possible return shapes ----

		let sig: any =
			res?.signatures?.[0] ?? // Wallet Standard common
			res?.signature ?? // some wallets
			res?.[0]; // sometimes returns array

		// MetaMask/Snap style: { signedMessage, signature, signatureType }
		if (sig?.signature) sig = sig.signature;

		// If signature is an object with numeric keys { "0": 96, "1": 85, ... }
		if (sig && !ArrayBuffer.isView(sig) && typeof sig === 'object') {
			const keys = Object.keys(sig);
			const looksLikeIndexObject = keys.length && keys.every((k) => String(+k) === k);
			if (looksLikeIndexObject) {
				const arr = new Uint8Array(keys.length);
				for (const k of keys) arr[Number(k)] = sig[k];
				sig = arr;
			}
		}

		// If signature is Buffer-like: { type: "Buffer", data: number[] }
		if (sig?.type === 'Buffer' && Array.isArray(sig.data)) {
			sig = Uint8Array.from(sig.data);
		}

		// If it's a number[]
		if (Array.isArray(sig)) {
			sig = Uint8Array.from(sig);
		}

		// If it's an ArrayBuffer
		if (sig instanceof ArrayBuffer) {
			sig = new Uint8Array(sig);
		}

		if (!ArrayBuffer.isView(sig)) {
			throw new Error(`Unexpected signature format: ${JSON.stringify(res)}`);
		}

		return base58.encode(sig as Uint8Array);
	}

	// --- required implementations ---
	async login({ chain, network }: ILogin & { network: Network }): Promise<ILoginResponse> {
		console.log(`Login on ${chain} ${network}`);

		// Discover MetaMask via Wallet Standard
		const discovered = getWallets().get();
		const wallets = (discovered || []).filter(
			(w) => w?.features?.['standard:connect'] && w.name === 'MetaMask',
		);

		if (!wallets.length) {
			throw new WalletNotFoundException(
				this.name,
				'Your Metamask wallet does not support Solana.',
			);
		}

		const wallet = wallets[0];

		this.stepizer.changeStep('Connecting to wallet...');

		const { accounts } = await (wallet.features['standard:connect'] as any).connect();
		if (!accounts?.length)
			throw new WalletNotFoundException(this.name, 'No accounts returned by MetaMask.');

		const account: WalletAccount = accounts[0];

		// Normalize to Solana address string

		const pkBytes = (account as any).publicKey || (account as any).addressBytes;

		const address =
			typeof (account as any).address === 'string'
				? (account as any).address
				: pkBytes
					? new PublicKey(pkBytes).toString()
					: (() => {
							throw new Error('No address/publicKey returned by MetaMask account.');
						})();

		// cache (optional)
		this.wallet = wallet;
		this.account = account;
		this.publicKey = new PublicKey(address); // or omit caching if you don’t need it

		return { address };
	}
	async auth({
		chain,
		axiosInstance,
	}: IAuth & { network: Network; axiosInstance: KyInstance }): Promise<IAuthResponse> {
		console.log(`Authentication process ${chain}`);

		const { wallet, account, publicKey } = await this.connectMetaMaskSolanaOrThrow();

		const nonce = await getNonce(publicKey.toString(), axiosInstance); // adjust if needed
		const currentDate = new Date().toLocaleString();

		// You can tweak the copy if your backend expects a distinct auth message
		const message =
			`Droplinked authentication request. Please sign to continue.` +
			` - Nonce: ${nonce} - Date: ${currentDate}`;

		const signature = await this.signLoginLikeMessage({ wallet, account, message });

		// IMPORTANT: If your IAuthResponse shape differs, map these fields accordingly.
		return {
			address: publicKey.toString(),
			signature,
			nonce,
			date: currentDate,
		} as unknown as IAuthResponse;
	}

	async isWalletConnected(): Promise<boolean> {
		// Wallet Standard has no universal "isConnected" API; simplest check is cached state.
		return !!this.wallet && !!this.account && !!this.publicKey;
	}

	async getConnectedAccounts(): Promise<string[]> {
		if (!this.publicKey) return [];
		return [this.publicKey.toString()];
	}

	async recordProduct({
		productId,
		chain,
	}: IRecordProduct & { network: Network }): Promise<IRecordResponse> {
		console.log(`Recording for ${productId} on ${chain}`);
		throw new ActionNotImplementedException('Record');
	}

	async claimNFT({ network }: IClaimNFT & { network: Network }): Promise<IClaimNFTResponse> {
		console.log(`ClaimNFT process on ${network}`);
		throw new ActionNotImplementedException('ClaimNFT');
	}

	private getConnection(network: Network): Connection {
		if (this.connection) return this.connection;
		this.connection = new Connection(
			network === Network.MAINNET
				? 'https://multi-greatest-voice.solana-mainnet.quiknode.pro/908c9dd72998ac69ec2205d5cdb2eccd654dfd0b'
				: clusterApiUrl('devnet'),
			'confirmed',
		);
		return this.connection;
	}

	detectChainId(url: string) {
		const u = url.toLowerCase();
		if (u.includes('devnet')) return 'solana:devnet';
		if (u.includes('testnet')) return 'solana:testnet';
		return 'solana:mainnet';
	}

	async connectWalletOrThrow() {
		const name = 'MetaMask';
		const discovered = getWallets().get();
		const wallets = (discovered || []).filter(
			(w) =>
				w?.features?.['standard:connect'] &&
				(w.features['solana:signAndSendTransaction'] ||
					w.features['solana:signTransaction']) &&
				w.name === name,
		);
		if (!wallets.length) {
			throw new Error(
				'No compatible Solana wallet found (install a Wallet-Standard Solana wallet, e.g. MetaMask Solana Snap).',
			);
		}

		// You can add your own chooser UI; here we pick the first for brevity
		const wallet = wallets[0];
		const { accounts } = await (wallet.features['standard:connect'] as any).connect();
		if (!accounts?.length) throw new Error('No account returned by the wallet.');

		const account = accounts[0];
		// account.publicKey can be Uint8Array or similar; normalize into PublicKey
		const pkBytes = account.publicKey || account.address || account.addressBytes;
		const publicKey = new PublicKey(pkBytes);

		return { wallet, account, publicKey };
	}

	async getMintProgramAndDecimals(conn: Connection, mint: PublicKey) {
		const ai = await conn.getAccountInfo(mint, 'confirmed');
		if (!ai) throw new Error('Mint account not found on chain');
		const programId =
			ai.owner?.toBase58() === TOKEN_2022_PROGRAM_ID.toBase58()
				? TOKEN_2022_PROGRAM_ID
				: TOKEN_PROGRAM_ID;
		const mintInfo = await getMint(conn, mint, undefined, programId);
		return { programId, decimals: mintInfo.decimals };
	}

	async payment(
		data: IPayment & { network: Network; axiosInstance: KyInstance },
	): Promise<IPaymentResponse> {
		try {
			const {
				orderID,
				paymentToken,
				chain: paymentType,
				shopId,
				axiosInstance,
				network,
			} = data;
			const txId = await startPayment(
				orderID,
				paymentToken,
				paymentType,
				shopId,
				axiosInstance,
			);
			const paymentDetails = await getCartData(
				orderID,
				paymentToken,
				paymentType,
				axiosInstance,
			);
			const paymentData: IChainPayment = paymentDetails.paymentData;

			const { tbdReceivers, tbdValues, totalPrice, tokenAddress } = paymentData;

			console.log({ paymentData });

			// 2) Build Solana connection
			const connection = this.getConnection(network);

			const chainId = this.detectChainId((connection as any)._rpcEndpoint ?? '');

			// 3) Connect via Wallet Standard (MetaMask Solana Snap or any compatible wallet)
			const {
				wallet,
				account,
				publicKey: senderPublicKey,
			} = await this.connectWalletOrThrow();

			console.log({ wallet, account, senderPublicKey });

			// 4) Token mint & program/decimals
			const mintPublicKey = new PublicKey(tokenAddress as string);
			const { programId, decimals } = await this.getMintProgramAndDecimals(
				connection,
				mintPublicKey,
			);
			console.log({ programId, decimals });
			// 5) Prepare recipients/ATAs & create-ATA instructions (idempotent)
			const recipientPKs = tbdReceivers.map((r: string) => new PublicKey(r));
			const fromATA = getAssociatedTokenAddressSync(
				mintPublicKey,
				senderPublicKey,
				/* allowOwnerOffCurve */ false,
				programId,
			);

			const toATAs = recipientPKs.map((pk) =>
				getAssociatedTokenAddressSync(
					mintPublicKey,
					pk,
					/* allowOwnerOffCurve */ false,
					programId,
				),
			);

			const instructions = [];

			// Ensure sender ATA exists (idempotent)
			instructions.push(
				createAssociatedTokenAccountIdempotentInstruction(
					senderPublicKey, // payer
					fromATA,
					senderPublicKey,
					mintPublicKey,
					programId,
				),
			);

			// Ensure each recipient ATA exists (idempotent, payer = sender)
			for (let i = 0; i < recipientPKs.length; i++) {
				instructions.push(
					createAssociatedTokenAccountIdempotentInstruction(
						senderPublicKey, // payer
						toATAs[i],
						recipientPKs[i],
						mintPublicKey,
						programId,
					),
				);
			}

			// 6) Add transferChecked instructions
			// Your tbdValues look like 18-decimal “wei-like” strings. We’ll treat them as 10^18,
			// then rescale to the mint’s decimals.
			for (let i = 0; i < toATAs.length; i++) {
				const raw18 = ethers.BigNumber.from(tbdValues[i]).toBigInt();
				instructions.push(
					createTransferCheckedInstruction(
						fromATA,
						mintPublicKey,
						toATAs[i],
						senderPublicKey,
						raw18,
						decimals,
						[],
						programId,
					),
				);
			}

			// 7) Build v0 transaction; fallback to legacy if wallet rejects v0
			const { blockhash, lastValidBlockHeight } =
				await connection.getLatestBlockhash('finalized');

			const msgV0 = new TransactionMessage({
				payerKey: senderPublicKey,
				recentBlockhash: blockhash,
				instructions,
			}).compileToV0Message();
			const v0tx = new VersionedTransaction(msgV0);
			const v0Bytes = v0tx.serialize();

			let signature: string;

			try {
				if (wallet.features['solana:signAndSendTransaction']) {
					const s = await (
						wallet.features['solana:signAndSendTransaction'] as any
					).signAndSendTransaction({
						transaction: v0Bytes,
						chain: chainId,
						account,
					});
					signature = base58.encode(s[0].signature);
				} else {
					const { signedTransaction } = await (
						wallet.features['solana:signTransaction'] as any
					).signTransaction({
						transaction: v0Bytes,
						chain: chainId,
						account,
					});
					const raw =
						typeof signedTransaction?.serialize === 'function'
							? signedTransaction.serialize()
							: signedTransaction;
					signature = await connection.sendRawTransaction(raw, {
						skipPreflight: false,
					});
				}
			} catch (walletErr: any) {
				if (walletErr?.message === 'User rejected the request.') {
					throw new Error('User rejected the transaction.');
				}
				// Legacy fallback (some wallets still prefer legacy)
				const legacyTx = new Transaction({
					feePayer: senderPublicKey,
					recentBlockhash: blockhash,
				});
				for (const ix of instructions) legacyTx.add(ix);

				if (wallet.features['solana:signAndSendTransaction']) {
					const legacyBytes = legacyTx.serialize({
						requireAllSignatures: false,
						verifySignatures: false,
					});
					const s = await (
						wallet.features['solana:signAndSendTransaction'] as any
					).signAndSendTransaction({
						transaction: legacyBytes,
						chain: chainId,
						account,
					});
					signature = base58.encode(s[0].signature);
				} else {
					const { signedTransaction } = await (
						wallet.features['solana:signTransaction'] as any
					).signTransaction({
						transaction: legacyTx.serialize({
							requireAllSignatures: false,
							verifySignatures: false,
						}),
						chain: chainId,
						account,
					});
					const raw =
						typeof signedTransaction?.serialize === 'function'
							? signedTransaction.serialize()
							: signedTransaction;
					signature = await connection.sendRawTransaction(raw, {
						skipPreflight: false,
					});
				}
			}

			await connection.confirmTransaction(
				{ signature, blockhash, lastValidBlockHeight },
				'confirmed',
			);

			await updateHash('payment', txId, signature, axiosInstance);

			return {
				transactionHash: signature,
				cryptoAmount: totalPrice,
				orderID,
				transactionId: txId,
			};
		} catch (error) {
			console.error('Payment error:', error);
			throw new Error(
				`Payment failed: ${error instanceof Error ? error.message : String(error)}`,
			);
		}
	}

	supportsToken(chain: Chains, symbol: string): boolean {
		console.log(`Checking support for ${symbol} on ${chain}`);
		return false;
	}

	supportsChain(chain: Chains): boolean {
		return isChainInGroup(chain, Groups.SOL);
	}
}

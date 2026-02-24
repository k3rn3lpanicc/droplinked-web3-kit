import { KyInstance } from 'ky';
import { Network } from '../../chains/chains';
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
} from '../../dtos/action-inputs';
import { Wallets } from '../../dtos/wallets.enum';
import {
  ProviderException,
  TokenNotSupportedException,
  UserDeniedException,
} from '../../exceptions/wallet';
import { Groups } from '../../groups/groups';
import { Stepizer } from '../../steps/base-stepizer';
import { Web3Wallet } from '../wallet';
import { Eip6963Provider, getEvmProviderByWalletName } from './evm-provider';
import { recordProduct as record } from '../../utils/evm-chains/record';
import { ethers } from 'ethers';
import { getNonce } from '../../utils/backend/api';
import { payment as dropPay } from '../../utils/evm-chains/payment';
import { claimNFT as claim } from '../../utils/evm-chains/claim-nft';

type InstallLinks = { chrome: string; firefox: string; website: string };

type WalletConfig = {
  wallet: Wallets;
  group: Groups;
  installationLink: InstallLinks;
};

export abstract class EVMBaseWallet extends Web3Wallet {
  private cfg: WalletConfig;
  provider: Eip6963Provider | null = null;

  constructor(cfg: WalletConfig, stepizer: Stepizer) {
    super(cfg.wallet, cfg.group, stepizer);
    this.cfg = cfg;
  }

  async initializeProvider() {
    this.provider = await getEvmProviderByWalletName(this.cfg.wallet);
    console.log(`Initialized ${this.name} EVM Provider.`);
  }

  async login({
    chain,
    network,
  }: ILogin & { network: Network }): Promise<ILoginResponse> {
    if (!this.provider) {
      this.stepizer.error('Provider Error', 'Provider not initialized');
      throw new ProviderException(this.name);
    }
    try {
      this.stepizer.changeStep('Connecting to wallet...');
      console.log(`Login on ${chain} ${network}`);
      const addresses = await this.provider.request({
        method: 'eth_requestAccounts',
      });

      if (!Array.isArray(addresses) || addresses.length === 0) {
        throw new ProviderException('Evm Wallet');
      }

      this.stepizer.success('Wallet connected');

      return { address: addresses[0] };
    } catch (e) {
      console.error(e);

      if (e instanceof Error) {
        if (
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (e as any).code?.toString() === 'ACTION_REJECTED' ||
          e.message.includes('User denied') ||
          e.message.includes('User cancelled transaction')
        ) {
          this.stepizer.error('Transaction rejected by user', 'User Denied');
          throw new UserDeniedException('Metamask*');
        }
      }

      this.stepizer.error(
        'An error occurred while connecting to the wallet',
        ''
      );
      throw e;
    }
  }

  async isWalletConnected(): Promise<boolean> {
    if (!this.provider) return false;
    try {
      const accounts = await this.provider.request({ method: 'eth_accounts' });
      return Array.isArray(accounts) && accounts.length > 0;
    } catch {
      return false;
    }
  }

  async getConnectedAccounts(): Promise<string[]> {
    if (!this.provider) {
      return [];
    }
    const accounts = await this.provider.request({ method: 'eth_accounts' });
    if (Array.isArray(accounts)) {
      return accounts;
    }
    return [];
  }

  async recordProduct({
    productId,
    chain,
    axiosInstance,
    shopId,
    network,
    onShopDeployed,
  }: IRecordProduct & {
    network: Network;
    axiosInstance: KyInstance;
  }): Promise<IRecordResponse> {
    console.log(`Recording for ${productId} on ${chain}`);
    if (!this.provider) {
      this.stepizer.error('Provider Error', 'Provider not initialized');
      throw new ProviderException(this.name);
    }
    return record({
      axiosInstance,
      chain,
      network,
      productId,
      provider: this.provider,
      shopId,
      stepizer: this.stepizer,
      onShopDeployed: onShopDeployed,
    });
  }

  async auth({
    chain,
    network,
    axiosInstance,
  }: IAuth & {
    network: Network;
    axiosInstance: KyInstance;
  }): Promise<IAuthResponse> {
    console.log(`Authentication process ${chain}`);
    // Check for provider
    if (!this.provider) {
      this.stepizer.error('Provider Error', 'Provider not initialized');
      throw new ProviderException(this.name);
    }
    const ethereum = this.provider;
    const modalInterface = this.stepizer;
    const provider = new ethers.providers.Web3Provider(this.provider, 'any');

    try {
      modalInterface.changeStep('Connecting to wallet...');
      // Check if wallet is connected
      if (!(await this.isWalletConnected())) {
        // Request account access if needed
        try {
          return await ethereum.request({ method: 'eth_requestAccounts' });
        } catch (e) {
          console.error(e);
          throw new UserDeniedException(this.name);
        }
      }

      // Get the user's address
      const address = (await this.login({ chain, network })).address;
      modalInterface.changeStep('Signing message...');
      // Create the message to be signed
      const nonce = await getNonce(address, axiosInstance);
      const currentDate = new Date().toLocaleString();
      const message = `Welcome to Droplinked! Please sign this message to verify your ownership over your wallet and log in. - Nonce: ${nonce} - Date: ${currentDate}`;

      // Sign the message
      const signer = provider.getSigner();
      const signature = await signer.signMessage(message);

      modalInterface.success('Authentication successful!');

      return { address, signature, nonce, date: currentDate };
    } catch (err) {
      // Handle errors
      console.error(err);
      if (err instanceof UserDeniedException) {
        modalInterface.error('User denied the request', '');
        throw err;
      }
      modalInterface.error(
        'An error occurred while connecting to the wallet',
        ''
      );
      throw err;
    }
  }

  async claimNFT({
    orderId,
    skuId,
    axiosInstance,
    network,
  }: IClaimNFT & {
    network: Network;
    axiosInstance: KyInstance;
  }): Promise<IClaimNFTResponse> {
    console.log(`ClaimNFT process for order: ${orderId} - sku: ${skuId}`);
    if (!this.provider) {
      this.stepizer.error('Provider Error', 'Provider not initialized');
      throw new ProviderException(this.name);
    }

    return claim({
      axiosInstance,
      network,
      orderId,
      provider: this.provider,
      skuId,
      stepizer: this.stepizer,
    });
  }

  async payment({
    chain,
    network,
    orderID,
    paymentToken,
    shopId,
    axiosInstance,
  }: IPayment & {
    network: Network;
    axiosInstance: KyInstance;
  }): Promise<IPaymentResponse> {
    if (!this.supportsToken(chain, paymentToken)) {
      throw new TokenNotSupportedException(this.name, paymentToken);
    }
    this.stepizer.changeStep('Starting payment process');
    if (!this.provider) {
      this.stepizer.error('Provider Error', 'Provider not initialized');
      throw new ProviderException(this.name);
    }

    return await dropPay({
      axiosInstance,
      chain,
      network,
      orderID,
      paymentToken,
      provider: this.provider,
      shopId,
      stepizer: this.stepizer,
    });
  }

  async isWalletInstalled(): Promise<boolean> {
    // Check EIP-6963 announced providers (multi-wallet environments)
    let found = false;

    const name = this.name;

    function onAnnounce(event: CustomEvent) {
      const detail = event.detail as {
        info?: { name?: string };
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        provider?: any;
      };
      if (detail?.info?.name?.toLowerCase() === name.toLowerCase()) {
        found = true;
      }
    }

    window.addEventListener(
      'eip6963:announceProvider',
      onAnnounce as EventListener
    );

    // Request wallets to announce themselves
    window.dispatchEvent(new Event('eip6963:requestProvider'));

    // Wait for announcements up to timeout
    await new Promise((resolve) => setTimeout(resolve, 700));

    window.removeEventListener(
      'eip6963:announceProvider',
      onAnnounce as EventListener
    );

    return found;
  }

  getInstallationLink(): {
    chrome: string;
    firefox: string;
    website: string;
  } {
    return this.cfg.installationLink;
  }
}

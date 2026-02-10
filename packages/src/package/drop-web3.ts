import ky, { KyInstance } from 'ky';
import { Actions } from './actions';
import { Chains, Network } from './chains/chains';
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
} from './dtos/action-inputs';
import { Wallets } from './dtos/wallets.enum';
import { Groups } from './groups/groups';
import { Stepizer } from './steps/base-stepizer';
import { ConsoleStepizer } from './steps/console-stepizer';
import { Web3Wallet } from './wallets';
import { WalletRegistry } from './wallets/registry';
import { InitializationException } from './exceptions/action';

export class DropWeb3 {
  private walletRegistry: WalletRegistry;
  private network: Network = Network.TESTNET;
  private stepizer: Stepizer;
  private axiosInstance: KyInstance;
  private isInitialized = false;

  constructor(network: Network, stepizer?: Stepizer) {
    this.stepizer = stepizer || new ConsoleStepizer();
    this.walletRegistry = new WalletRegistry(this.stepizer);
    this.network = network;
    this.axiosInstance = ky.create({
      prefixUrl:
        network === Network.TESTNET
          ? 'https://apiv3dev.droplinked.com'
          : network === Network.MAINNET
          ? 'https://apiv3.droplinked.com'
          : 'http://127.0.0.1',
    });
  }

  private checkInitialization() {
    if (!this.isInitialized) {
      throw new InitializationException();
    }
  }

  async getProvider(): Promise<DropWeb3> {
    await this.walletRegistry.initializeAllProviders();
    this.isInitialized = true;
    return this;
  }

  getSupportedWallets() {
    return this.walletRegistry.wallets.map((wallet) => {
      return {
        walletName: wallet.name,
        group: wallet.group,
      };
    });
  }

  getSupportedWalletsForGroup(group: string) {
    return this.walletRegistry.wallets
      .filter((wallet) => wallet.group.toLowerCase() === group.toLowerCase())
      .map((wallet) => {
        return {
          walletName: wallet.name,
        };
      });
  }

  async getConnectedWallets(): Promise<Web3Wallet[]> {
    const connected = await Promise.all(
      this.walletRegistry.wallets.map((w) => w.isWalletConnected())
    );
    return this.walletRegistry.wallets.filter((_, i) => connected[i]);
  }

  async getAllWallets(): Promise<
    {
      walletName: string;
      group: string;
      isConnected: boolean;
      isInstalled: boolean;
      installationLink: {
        chrome: string;
        firefox: string;
        website: string;
      };
      currentAccount?: string;
      connectedAccounts?: string[];
    }[]
  > {
    const allWallets = this.walletRegistry.wallets;
    const installedStatuses = await Promise.all(
      allWallets.map((w) => w.isWalletInstalled())
    );
    const connectedStatuses = await Promise.all(
      allWallets.map((w) => w.isWalletConnected())
    );
    const connectedAccounts: (string[] | null)[] = await Promise.all(
      allWallets.map(async (w) => {
        if (await w.isWalletConnected()) {
          return await w.getConnectedAccounts();
        }
        return null;
      })
    );
    const currentAccounts = await Promise.all(
      allWallets.map(async (w) => {
        if (await w.isWalletConnected()) {
          const accounts = await w.getConnectedAccounts();
          return accounts.length > 0 ? accounts[0] : null;
        }
        return null;
      })
    );
    return allWallets.map((wallet, i) => ({
      walletName: wallet.name,
      group: wallet.group,
      isConnected: connectedStatuses[i],
      isInstalled: installedStatuses[i],
      installationLink: wallet.getInstallationLink(),
      currentAccount: currentAccounts[i] || undefined,
      connectedAccounts: connectedAccounts[i] || undefined,
    }));
  }

  async getAllWalletsSupportingChain(chain: Chains): Promise<
    {
      walletName: string;
      group: string;
      isConnected: boolean;
      isInstalled: boolean;
      installationLink: {
        chrome: string;
        firefox: string;
        website: string;
      };
      currentAccount?: string;
      connectedAccounts?: string[];
    }[]
  > {
    const allWallets = this.walletRegistry.wallets.filter((wallet) =>
      wallet.supportsChain(chain)
    );
    const installedStatuses = await Promise.all(
      allWallets.map((w) => w.isWalletInstalled())
    );
    const connectedStatuses = await Promise.all(
      allWallets.map((w) => w.isWalletConnected())
    );
    const connectedAccounts: (string[] | null)[] = await Promise.all(
      allWallets.map(async (w) => {
        if (await w.isWalletConnected()) {
          return await w.getConnectedAccounts();
        }
        return null;
      })
    );
    const currentAccounts = await Promise.all(
      allWallets.map(async (w) => {
        if (await w.isWalletConnected()) {
          const accounts = await w.getConnectedAccounts();
          return accounts.length > 0 ? accounts[0] : null;
        }
        return null;
      })
    );
    return allWallets.map((wallet, i) => ({
      walletName: wallet.name,
      group: wallet.group,
      isConnected: connectedStatuses[i],
      isInstalled: installedStatuses[i],
      installationLink: wallet.getInstallationLink(),
      currentAccount: currentAccounts[i] || undefined,
      connectedAccounts: connectedAccounts[i] || undefined,
    }));
  }

  async getAllPaymentWallets(): Promise<
    {
      walletName: string;
      group: string;
      isConnected: boolean;
      isInstalled: boolean;
      installationLink: {
        chrome: string;
        firefox: string;
        website: string;
      };
      currentAccount?: string;
      connectedAccounts?: string[];
    }[]
  > {
    const nonPaymentWallets = [Wallets.UnstoppableDomains, Wallets.XION];
    return (await this.getAllWallets()).filter(
      (wallet) => !nonPaymentWallets.includes(wallet.walletName as Wallets)
    );
  }

  async recordProduct(
    wallet: Wallets,
    inputs: IRecordProduct
  ): Promise<IRecordResponse> {
    this.checkInitialization();
    return (await this.walletRegistry.doAction(
      wallet,
      Actions.Record,
      inputs,
      this.network,
      this.axiosInstance
    )) as IRecordResponse;
  }

  async login(wallet: Wallets, inputs: ILogin): Promise<ILoginResponse> {
    this.checkInitialization();
    return (await this.walletRegistry.doAction(
      wallet,
      Actions.Login,
      inputs,
      this.network,
      this.axiosInstance
    )) as ILoginResponse;
  }

  async payment(wallet: Wallets, inputs: IPayment): Promise<IPaymentResponse> {
    this.checkInitialization();
    return (await this.walletRegistry.doAction(
      wallet,
      Actions.Payment,
      inputs,
      this.network,
      this.axiosInstance
    )) as IPaymentResponse;
  }

  async claimNFT(
    wallet: Wallets,
    inputs: IClaimNFT
  ): Promise<IClaimNFTResponse> {
    this.checkInitialization();
    return (await this.walletRegistry.doAction(
      wallet,
      Actions.ClaimNFT,
      inputs,
      this.network,
      this.axiosInstance
    )) as IClaimNFTResponse;
  }

  async auth(wallet: Wallets, inputs: IAuth): Promise<IAuthResponse> {
    this.checkInitialization();
    return (await this.walletRegistry.doAction(
      wallet,
      Actions.Auth,
      inputs,
      this.network,
      this.axiosInstance
    )) as IAuthResponse;
  }

  getWallet(wallet: Wallets, group: Groups): Web3Wallet | void {
    return this.walletRegistry.wallets.find(
      (w) => w.name.toLowerCase() === wallet.toLowerCase() && w.group === group
    );
  }
}

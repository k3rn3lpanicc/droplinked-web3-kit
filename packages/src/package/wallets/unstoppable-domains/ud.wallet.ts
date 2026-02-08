import { KyInstance } from 'ky';
import { Network, Chains } from '../../chains/chains';
import {
  ILogin,
  ILoginResponse,
  IAuth,
  IAuthResponse,
  IPayment,
  IPaymentResponse,
  IClaimNFT,
  IClaimNFTResponse,
  IRecordProduct,
  IRecordResponse,
} from '../../dtos/action-inputs';
import { Web3Wallet } from '../wallet';
import { Wallets } from '../../dtos/wallets.enum';
import { Groups } from '../../groups/groups';
import { Stepizer } from '../../steps/base-stepizer';
import { ActionNotImplementedException } from '../../exceptions/action';
import { Actions } from '../../actions';
import { InvalidParametersException } from '../../exceptions/chain';
import UAuth from '@uauth/js';
import { UserDeniedException } from '../../exceptions/wallet';
// UD Wallet only supports login and auth. Other actions will throw ActionNotImplementedException.
export class UnstoppableDomainsWallet extends Web3Wallet {
  constructor(stepizer: Stepizer) {
    super(Wallets.UnstoppableDomains, Groups.UD, stepizer);
  }

  async login(
    inputs: ILogin & { network: Network; axiosInstance: KyInstance }
  ): Promise<ILoginResponse> {
    if (inputs.chain !== Chains.UNSTOPPABLE) {
      throw new ActionNotImplementedException(Actions.Login);
    }
    if (!('udClientId' in inputs && 'redirectUri' in inputs)) {
      throw new InvalidParametersException(
        Chains.UNSTOPPABLE,
        'Missing udClientId for Unstoppable Domains login'
      );
    }

    const uauth = new UAuth({
      clientID: inputs.udClientId,
      redirectUri: inputs.redirectUri,
    });
    try {
      const authorization = await uauth.loginWithPopup();
      const result = {
        wallet: authorization.idToken.sub,
        publicKey: authorization.idToken.wallet_address || '',
        signature: authorization.idToken.__raw,
        nonce: authorization.idToken.nonce,
        signedDate: '',
        type: 'UNSTOPPABLEDOMAIN',
        address: authorization.idToken.wallet_address || '',
      };
      return result;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if ('name' in error && error.name === 'PopupClosedError') {
        console.warn('Unstoppable Domains login popup was closed by the user.');
        throw new UserDeniedException(this.name);
      }
      throw error;
    }
  }
  async auth(
    inputs: IAuth & { network: Network; axiosInstance: KyInstance }
  ): Promise<IAuthResponse> {
    if (inputs.chain !== Chains.UNSTOPPABLE) {
      throw new ActionNotImplementedException(Actions.Login);
    }
    if (!('udClientId' in inputs && 'redirectUri' in inputs)) {
      throw new InvalidParametersException(
        Chains.UNSTOPPABLE,
        'Missing udClientId for Unstoppable Domains login'
      );
    }

    const uauth = new UAuth({
      clientID: inputs.udClientId,
      redirectUri: inputs.redirectUri,
    });
    try {
      const authorization = await uauth.loginWithPopup();
      const result = {
        wallet: authorization.idToken.sub,
        publicKey: authorization.idToken.wallet_address || '',
        signature: authorization.idToken.__raw,
        nonce: authorization.idToken.nonce || '',
        signedDate: '',
        type: 'UNSTOPPABLEDOMAIN',
        address: authorization.idToken.wallet_address || '',
      };
      return result;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
    } catch (error: any) {
      if ('name' in error && error.name === 'PopupClosedError') {
        console.warn('Unstoppable Domains login popup was closed by the user.');
        throw new UserDeniedException(this.name);
      }
      throw error;
    }
  }
  payment(
    inputs: IPayment & { network: Network; axiosInstance: KyInstance }
  ): Promise<IPaymentResponse> {
    console.error(
      'Payment is not supported for Unstoppable Domains Wallet. inputs:',
      inputs
    );
    throw new ActionNotImplementedException(Actions.Payment);
  }
  claimNFT(
    inputs: IClaimNFT & { network: Network; axiosInstance: KyInstance }
  ): Promise<IClaimNFTResponse> {
    console.error(
      'Claim NFT is not supported for Unstoppable Domains Wallet. inputs:',
      inputs
    );
    throw new ActionNotImplementedException(Actions.ClaimNFT);
  }
  recordProduct(
    inputs: IRecordProduct & { network: Network; axiosInstance: KyInstance }
  ): Promise<IRecordResponse> {
    console.error(
      'Record Product is not supported for Unstoppable Domains Wallet. inputs:',
      inputs
    );
    throw new ActionNotImplementedException(Actions.Record);
  }
  async isWalletInstalled(): Promise<boolean> {
    // Because Unstoppable Domains is a web-based wallet, we can assume it's always "installed" as long as the user has access to the web. However, you might want to implement additional checks here based on your application's requirements.
    return true;
  }
  getInstallationLink(): { chrome: string; firefox: string; website: string } {
    return {
      chrome: '',
      firefox: '',
      website: '',
    };
  }
  async isWalletConnected(): Promise<boolean> {
    return true;
  }
  async getConnectedAccounts(): Promise<string[]> {
    return [];
  }
  supportsToken(chain: Chains, symbol: string): boolean {
    console.log(
      `Checking token support for ${symbol} on ${chain} in Unstoppable Domains Wallet`
    );
    return false;
  }
  supportsChain(chain: Chains): boolean {
    if (chain === Chains.UNSTOPPABLE) {
      return true;
    }
    return false;
  }
  async initializeProvider(): Promise<void> {
    return;
  }
}

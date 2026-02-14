/* eslint-disable @typescript-eslint/no-explicit-any */
import { ethers } from 'ethers';
import { isAddress } from 'ethers/lib/utils';
import {
  IChainPayment,
  SkaleUsdcAddressForMainnet,
  SkaleUsdcAddressForTestnet,
  ZERO_ADDRESS,
} from '../../types/payment';
import { Stepizer } from '../../steps/base-stepizer';
import { InvalidParametersException } from '../../exceptions/chain';
import { Chains, getChainByName, Network } from '../../chains/chains';
import { erc20ABI } from '../abis/erc20.abi';
import { DroplinkedChainConfig, IWeb3Context } from '../../types/evm';
import {
  getCartData,
  getProxyAddress,
  startPayment,
  updateHash,
  web3Callback,
} from '../backend/api';
import { paymentProxyABI } from '../abis/payment-proxy.abi';
import {
  ensureWalletOnChainFromConfig,
  getBaseUrl,
  getGasPrice,
} from './utils';
import { UserDeniedException } from '../../exceptions/wallet';
import {
  InsufficientBalanceException,
  Web3CallbackFailedException,
} from '../../exceptions/action';
import { IPayment } from '../../dtos/action-inputs';
import { Eip6963Provider } from '../../wallets/evm-provider/evm-provider';
import { KyInstance } from 'ky';
import { Actions } from '../../actions';

/**
 * Handles the approval of custom tokens before making a purchase.
 * @param data Payment data required for processing the transaction.
 * @param contractAddress Address of the contract to approve.
 * @param provider Ethereum provider instance.
 * @param signerAddress Address of the signer.
 * @param modalInterface Interface for displaying modal messages.
 */
async function handleCustomTokenApproval(
  data: IChainPayment,
  contractAddress: string,
  signer: ethers.Signer,
  signerAddress: string,
  modalInterface: Stepizer
) {
  if (!data.tokenAddress) {
    throw new InvalidParametersException(
      Chains.BASE,
      'Token address is not set'
    );
  }

  try {
    const customTokenContract = new ethers.Contract(
      data.tokenAddress,
      erc20ABI,
      signer
    );
    const userTokenBalance = await customTokenContract['balanceOf'](
      signerAddress
    );
    const totalSum = data.tbdValues.reduce(
      (total, value) =>
        (total as ethers.BigNumber).add(ethers.BigNumber.from(value)),
      ethers.BigNumber.from(0)
    );

    if (userTokenBalance.lt(totalSum)) {
      throw new InsufficientBalanceException();
    }

    modalInterface.changeStep('Approving token');
    const approveTx = await customTokenContract['approve'](
      contractAddress,
      ethers.constants.MaxUint256
    );
    modalInterface.changeStep('awaiting confirmation');
    await approveTx.wait();
    modalInterface.changeStep('Token approval confirmed');
  } catch (error: unknown) {
    handleError(error, modalInterface);
  }
}

/**
 * Main function to handle the droplinked payment process.
 * @param chainConfig Configuration for the blockchain chain.
 * @param web3Context Context containing web3 related interfaces.
 * @param data Payment data required for processing the transaction.
 * @returns An object containing the transaction hash and crypto amount.
 */
export const droplinkedPayment = async function (
  chainConfig: DroplinkedChainConfig,
  web3Context: IWeb3Context,
  data: IChainPayment
) {
  const { modalInterface } = web3Context;
  const { provider, chain, network } = chainConfig;
  if (!data.tbdReceivers.every(isAddress)) {
    throw new InvalidParametersException(
      chain,
      'Invalid receiver address found'
    );
  }

  data.chainLinkRoundId = data.chainLinkRoundId || '0';
  const isCustom = data.tokenAddress && data.tokenAddress !== ZERO_ADDRESS;

  if (isCustom) {
    if (!data.tbdValues.every((value) => ethers.BigNumber.from(value).gt(0))) {
      throw new InvalidParametersException(
        chain,
        'tbdValues must be positive numbers'
      );
    }
  } else {
    if (!data.tbdValues.every((value) => (value as number) > 0)) {
      throw new InvalidParametersException(
        chain,
        'tbdValues must be positive numbers'
      );
    }
  }

  const signer = provider.getSigner();
  const address = await signer.getAddress();

  if (!data.tbdValues) {
    throw new InvalidParametersException(
      chain,
      `Invalid tbdValues: ${data.tbdValues}`
    );
  }

  if (!data.tbdReceivers) {
    throw new InvalidParametersException(
      chain,
      `Invalid tbdReceivers: ${data.tbdReceivers}`
    );
  }

  if (!data.memo) {
    throw new InvalidParametersException(
      chain,
      `Memo is required for payment, current memo: ${data.memo}`
    );
  }

  if (data.tbdReceivers.length !== data.tbdValues.length) {
    throw new InvalidParametersException(
      chain,
      'tbdReceivers and tbdValues must be the same length'
    );
  }

  let contractAddress: string;
  try {
    contractAddress = await getProxyAddress(chain, network);
  } catch (error: any) {
    throw new Error('Failed to get contract address: ' + error.message);
  }

  let contract: ethers.Contract;
  try {
    contract = new ethers.Contract(contractAddress, paymentProxyABI, signer);
  } catch (error: any) {
    throw new Error('Failed to create contract instance: ' + error.message);
  }

  try {
    console.log(`
        Purchase Details:
			data.tbdValues: ${data.tbdValues}
			data.tbdReceivers: ${data.tbdReceivers}
			currency: ${data.tokenAddress},
			data.chainLinkRoundId: ${data.chainLinkRoundId}
			data.memo: ${data.memo}
			data.totalPrice: ${Number(data.totalPrice)}
			`);

    if (chain === Chains.SKALE) {
      return await skalePayment(
        data,
        network,
        signer,
        contract,
        address,
        contractAddress,
        modalInterface
      );
    }

    if (isCustom) {
      await handleCustomTokenApproval(
        data,
        contractAddress,
        signer,
        address,
        modalInterface
      );
    } else {
      data.tbdValues = data.tbdValues.map((value) =>
        parseInt(value.toString(), 10)
      );
    }

    try {
      await contract.callStatic['droplinkedPurchase'](
        data.tbdValues,
        data.tbdReceivers,
        data.tokenAddress,
        data.chainLinkRoundId,
        data.memo,
        {
          value: isCustom ? ethers.BigNumber.from(0) : data.totalPrice,
        }
      );
    } catch (error: any) {
      throw new Error('Transaction will fail: ' + error.message);
    }

    let gasPrice: bigint;
    try {
      gasPrice = await getGasPrice(provider);
    } catch (error: any) {
      throw new Error('Failed to get gas price: ' + error.message);
    }

    let gasEstimation: ethers.BigNumber;
    try {
      gasEstimation = await contract.estimateGas['droplinkedPurchase'](
        data.tbdValues,
        data.tbdReceivers,
        data.tokenAddress,
        data.chainLinkRoundId,
        data.memo,
        {
          value: isCustom ? ethers.BigNumber.from(0) : data.totalPrice,
        }
      );
    } catch (error: any) {
      throw new Error(
        `Gas estimation failed: ${error.message}. Please check the transaction parameters.`
      );
    }

    const gasLimit = gasEstimation.mul(105).div(100);

    const baseValue = isCustom
      ? ethers.BigNumber.from(0)
      : ethers.BigNumber.from(data.totalPrice);

    let userBalance: ethers.BigNumber;
    try {
      userBalance = await provider.getBalance(address);
    } catch (error: any) {
      throw new Error('Failed to get user balance: ' + error.message);
    }

    const totalCost = baseValue.add(gasLimit.mul(gasPrice));

    if (userBalance.lt(totalCost)) {
      throw new InsufficientBalanceException();
    }

    modalInterface.changeStep('Sending Payment Transaction');
    const tx = await contract['droplinkedPurchase'](
      data.tbdValues,
      data.tbdReceivers,
      data.tokenAddress,
      data.chainLinkRoundId,
      data.memo,
      {
        gasLimit: gasLimit,
        value: isCustom ? ethers.BigNumber.from(0) : data.totalPrice,
      }
    );

    modalInterface.changeStep('Awaiting transaction');
    await tx.wait();
    modalInterface.success(`Payment Successful`);
    return { transactionHash: tx.hash, cryptoAmount: data.totalPrice };
  } catch (e: unknown) {
    handleError(e, modalInterface);
  }
};

/**
 * Handles the payment process for the SKALE chain.
 * @param data Payment data required for processing the transaction.
 * @param chain The blockchain chain identifier.
 * @param network The network environment (testnet or mainnet).
 * @param signer The signer instance.
 * @param contract The contract instance.
 * @param address The user's address.
 * @returns An object containing the transaction hash and crypto amount.
 */
const skalePayment = async function (
  data: IChainPayment,
  network: Network,
  signer: ethers.Signer,
  contract: ethers.Contract,
  address: string,
  proxyAddress: string,
  modalInterface: Stepizer
) {
  try {
    const usdcAddress =
      network === Network.TESTNET
        ? SkaleUsdcAddressForTestnet
        : SkaleUsdcAddressForMainnet;

    data.tokenAddress = usdcAddress;

    await handleCustomTokenApproval(
      data,
      proxyAddress,
      signer,
      address,
      modalInterface
    );

    const tx = await contract['droplinkedPurchase'](
      data.tbdValues,
      data.tbdReceivers,
      usdcAddress,
      '0',
      data.memo
    );
    return { transactionHash: tx.hash, cryptoAmount: data.totalPrice };
  } catch (error: unknown) {
    handleError(error, modalInterface);
  }
};

function handleError(error: unknown, stepizer: Stepizer): never {
  if (error instanceof Error) {
    if (
      (error as any).code?.toString() === 'ACTION_REJECTED' ||
      error.message.includes('User denied') ||
      error.message.includes('User cancelled transaction')
    ) {
      stepizer.error('Transaction rejected by user', 'User Denied');
      throw new UserDeniedException('Metamask*');
    }

    if (
      error.message.includes('insufficient funds') ||
      error.message.includes('gas * price + value') ||
      (error as any).code === 'INSUFFICIENT_FUNDS'
    ) {
      stepizer.error(
        'Insufficient balance to complete the transaction',
        'Insufficient Balance'
      );
      throw new InsufficientBalanceException();
    }

    throw error;
  } else {
    stepizer.error('An unknown error occurred', 'Unknown Error');
    throw new Error('An unknown error occurred');
  }
}

export async function payment({
  chain,
  orderID,
  paymentToken,
  axiosInstance,
  shopId,
  network,
  provider,
  stepizer,
}: IPayment & {
  network: Network;
  provider: Eip6963Provider;
  stepizer: Stepizer;
  axiosInstance: KyInstance;
}): Promise<{
  transactionHash: string;
  cryptoAmount: any;
  orderID: string;
  transactionId: string;
}> {
  const ethersProvider = new ethers.providers.Web3Provider(provider, 'any');
  await ensureWalletOnChainFromConfig(
    ethersProvider,
    getChainByName(chain),
    network
  );

  if (!shopId) throw new InvalidParametersException(chain, 'shopId not found');
  const txId = await startPayment(
    orderID,
    paymentToken,
    chain,
    shopId,
    axiosInstance
  );
  const paymentDetails = await getCartData(
    orderID,
    paymentToken,
    chain,
    axiosInstance
  );
  const paymentData: IChainPayment = paymentDetails.paymentData;
  const chainConfig: DroplinkedChainConfig = {
    chain: chain,
    network: network,
    provider: ethersProvider,
  };

  const context: IWeb3Context = {
    axiosInstance: axiosInstance,
    modalInterface: stepizer,
    nftContract: '',
    shopContractAddress: '',
  };
  const result = await droplinkedPayment(chainConfig, context, paymentData);

  await updateHash('payment', txId, result.transactionHash, axiosInstance);

  const callbackResults = await web3Callback(
    result.transactionHash,
    chain,
    Network[network],
    `${getBaseUrl(network)}/web3/payment/callback/${txId}/${
      result.transactionHash
    }`
  );
  if (!callbackResults) {
    throw new Web3CallbackFailedException(Actions.Payment);
  }

  return { ...result, orderID: paymentDetails.orderID, transactionId: txId };
}

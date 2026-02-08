/* eslint-disable @typescript-eslint/no-explicit-any */
import { ethers } from 'ethers';
import { DeployShopResponse, IDeployShop } from '../../types/deploy-shop';
import { DroplinkedChainConfig, IWeb3Context } from '../../types/evm';
import { getDeployerAddress, getShopByteCode } from '../backend/api';
import { deployerABI } from '../abis/deployer';
import { Chains } from '../../chains/chains';
import { UserDeniedException } from '../../exceptions/wallet';

const sixify = (num: number): string => {
	return num.toString().padStart(6, '0');
};

async function getConstructorArgs(
	shopDetails: IDeployShop,
	deployerAddress: string,
	address: string,
) {
	const commonArgs = [
		shopDetails.shopName || '',
		shopDetails.shopAddress || '',
		address,
		shopDetails.shopLogo || '',
		shopDetails.shopDescription || '',
		deployerAddress,
	];
	return commonArgs;
}

export async function deployEVMShop(
	chainConfig: DroplinkedChainConfig,
	web3Context: IWeb3Context,
	shopDetails: IDeployShop,
): Promise<DeployShopResponse> {
	console.log({
		...chainConfig,
		...web3Context,
		...shopDetails,
	});

	const { modalInterface } = web3Context;
	const { chain, network, provider } = chainConfig;
	const signer = provider.getSigner();

	const deployerAddress = await getDeployerAddress(chain, network);

	const contract = new ethers.Contract(deployerAddress, deployerABI, signer);

	const byteCode = await getShopByteCode();

	const address = await signer.getAddress();

	const salt =
		'0x' +
		address.split('0x')[1] +
		'000000000000000000' +
		sixify(Math.floor(Math.random() * 1000000) + 1);

	const constructorArgs = await getConstructorArgs(shopDetails, deployerAddress, address);

	const bytecodeWithArgs = ethers.utils.defaultAbiCoder.encode(
		['string', 'string', 'address', 'string', 'string', 'address'],
		constructorArgs,
	);

	try {
		let tx: any;
		const fullBytecode = byteCode + bytecodeWithArgs.split('0x')[1];
		console.log({ fullBytecode });
		if (chainConfig.chain !== Chains.SKALE) {
			await contract.callStatic['deployShop'](fullBytecode, salt);
			tx = await contract['deployShop'](fullBytecode, salt, {});
		} else {
			tx = await contract['deployShop'](fullBytecode, salt);
		}
		const receipt = await tx.wait();
		const logs = receipt.logs
			.map((log: any) => {
				try {
					return contract.interface.parseLog(log);
				} catch {
					return null;
				}
			})
			.filter((log: any) => log != null);
		const shopDeployLog = logs.find((log: any) => log.name === 'ShopDeployed');
		const deployedShopAddress = shopDeployLog.args.shop;
		const deployedNFTAddress = shopDeployLog.args.nftContract;
		return {
			transactionHash: tx.hash,
			deployedShopAddress,
			deployedNFTAddress,
		};
	} catch (e: any) {
		modalInterface.error('Error during shop deployment', `${e.message || e}`);
		if (e.code.toString() === 'ACTION_REJECTED') {
			throw new UserDeniedException('Deployer');
		}
		try {
			const err = contract.interface.parseError(e.data);
			modalInterface.error(`Contract error`, `${err}`);
			throw err;
		} catch (parseError: any) {
			modalInterface.error('Unhandled error during shop deployment.', `${parseError || e}`);
			throw new Error(parseError || 'Unknown error occurred.');
		}
	}
}

export const paymentProxyABI = [
	{
		inputs: [
			{
				internalType: 'uint256',
				name: '_heartBeat',
				type: 'uint256',
			},
			{
				internalType: 'address',
				name: '_chainLinkProvider',
				type: 'address',
			},
		],
		stateMutability: 'nonpayable',
		type: 'constructor',
	},
	{
		inputs: [
			{
				internalType: 'address',
				name: 'owner',
				type: 'address',
			},
		],
		name: 'OwnableInvalidOwner',
		type: 'error',
	},
	{
		inputs: [
			{
				internalType: 'address',
				name: 'account',
				type: 'address',
			},
		],
		name: 'OwnableUnauthorizedAccount',
		type: 'error',
	},
	{
		inputs: [
			{
				internalType: 'uint256',
				name: 'priceTimestamp',
				type: 'uint256',
			},
			{
				internalType: 'uint256',
				name: 'currentTimestamp',
				type: 'uint256',
			},
		],
		name: 'oldPrice',
		type: 'error',
	},
	{
		anonymous: false,
		inputs: [
			{
				indexed: false,
				internalType: 'uint256',
				name: 'newHeartBeat',
				type: 'uint256',
			},
		],
		name: 'HeartBeatChanged',
		type: 'event',
	},
	{
		anonymous: false,
		inputs: [
			{
				indexed: true,
				internalType: 'address',
				name: 'previousOwner',
				type: 'address',
			},
			{
				indexed: true,
				internalType: 'address',
				name: 'newOwner',
				type: 'address',
			},
		],
		name: 'OwnershipTransferred',
		type: 'event',
	},
	{
		anonymous: false,
		inputs: [
			{
				indexed: false,
				internalType: 'string',
				name: 'memo',
				type: 'string',
			},
		],
		name: 'ProductPurchased',
		type: 'event',
	},
	{
		inputs: [
			{
				internalType: 'uint256',
				name: '_heartBeat',
				type: 'uint256',
			},
		],
		name: 'changeHeartBeat',
		outputs: [],
		stateMutability: 'nonpayable',
		type: 'function',
	},
	{
		inputs: [
			{
				internalType: 'uint256[]',
				name: 'tbdValues',
				type: 'uint256[]',
			},
			{
				internalType: 'address[]',
				name: 'tbdReceivers',
				type: 'address[]',
			},
			{
				internalType: 'address',
				name: 'currency',
				type: 'address',
			},
			{
				internalType: 'uint80',
				name: 'roundId',
				type: 'uint80',
			},
			{
				internalType: 'string',
				name: 'memo',
				type: 'string',
			},
		],
		name: 'droplinkedPurchase',
		outputs: [],
		stateMutability: 'payable',
		type: 'function',
	},
	{
		inputs: [],
		name: 'heartBeat',
		outputs: [
			{
				internalType: 'uint256',
				name: '',
				type: 'uint256',
			},
		],
		stateMutability: 'view',
		type: 'function',
	},
	{
		inputs: [],
		name: 'owner',
		outputs: [
			{
				internalType: 'address',
				name: '',
				type: 'address',
			},
		],
		stateMutability: 'view',
		type: 'function',
	},
	{
		inputs: [],
		name: 'renounceOwnership',
		outputs: [],
		stateMutability: 'nonpayable',
		type: 'function',
	},
	{
		inputs: [
			{
				internalType: 'address',
				name: 'newOwner',
				type: 'address',
			},
		],
		name: 'transferOwnership',
		outputs: [],
		stateMutability: 'nonpayable',
		type: 'function',
	},
];

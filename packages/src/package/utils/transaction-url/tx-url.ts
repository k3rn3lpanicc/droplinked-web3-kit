export interface GetTxLinkParams {
  blockchain: string;
  transactionHash: string;
  isTestnet?: boolean;
}

export function getTransactionLink({
  blockchain,
  transactionHash,
  isTestnet = false,
}: GetTxLinkParams): string {
  const hash = transactionHash.trim();

  switch (blockchain.toUpperCase()) {
    case 'POLYGON':
      return `https://${isTestnet ? 'amoy.' : ''}polygonscan.com/tx/${hash}`;

    case 'BINANCE':
      return `https://${isTestnet ? 'testnet.' : ''}bscscan.com/tx/${hash}`;

    case 'BASE':
      return `https://base${
        isTestnet ? '-sepolia' : ''
      }.blockscout.com/tx/${hash}`;

    case 'LINEA':
      return `https://${isTestnet ? 'sepolia.' : ''}lineascan.build/tx/${hash}`;

    case 'ETH':
      return `https://${isTestnet ? 'sepolia.' : ''}etherscan.io/tx/${hash}`;

    case 'SOLANA':
      return `https://explorer.solana.com/tx/${hash}?cluster=${
        isTestnet ? 'devnet' : 'mainnet'
      }`;

    case 'REDBELLY':
      return isTestnet
        ? `https://redbelly.testnet.routescan.io/tx/${hash}`
        : `https://redbelly.routescan.io/tx/${hash}`;

    case 'SKALE':
      return `https://${
        isTestnet
          ? 'giant-half-dual-testnet.explorer.testnet.skalenodes.com'
          : 'honorable-steel-rasalhague.explorer.mainnet.skalenodes.com'
      }/tx/${hash}`;

    case 'XION':
      return `https://www.mintscan.io/xion${
        isTestnet ? '-testnet' : ''
      }/address/${hash}`;
    case 'BITLAYER':
      return isTestnet
        ? `https://testnet.btrscan.com/tx/${hash}`
        : `https://www.btrscan.com/tx/${hash}`;

    default:
      return '';
  }
}

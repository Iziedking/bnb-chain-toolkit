import { createConfig, http } from 'wagmi'
import { bsc, bscTestnet, opBNB, opBNBTestnet } from 'wagmi/chains'
import { injected, walletConnect } from 'wagmi/connectors'

// RPC docs: https://docs.bnbchain.org/bnb-smart-chain/developers/rpc/
// opBNB docs: https://docs.bnbchain.org/bnb-opbnb/
export const config = createConfig({
  chains: [bsc, bscTestnet, opBNB, opBNBTestnet],
  connectors: [
    injected(),
    walletConnect({
      projectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID!,
    }),
  ],
  transports: {
    [bsc.id]:        http('https://bsc-dataseed.binance.org'),
    [bscTestnet.id]: http('https://data-seed-prebsc-1-s1.binance.org:8545'),
    [opBNB.id]:        http('https://opbnb-mainnet-rpc.bnbchain.org'),
    [opBNBTestnet.id]: http('https://opbnb-testnet-rpc.bnbchain.org'),
  },
})
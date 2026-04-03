import { createConfig, http } from 'wagmi'
import type { HttpTransport } from 'viem'
import { bsc, bscTestnet, opBNB, opBNBTestnet } from 'wagmi/chains'
import { injected, walletConnect } from 'wagmi/connectors'

type SupportedChain = 'bsc' | 'bscTestnet' | 'opBNB' | 'opBNBTestnet'

const CHAIN_MAP = {
  bsc,
  bscTestnet,
  opBNB,
  opBNBTestnet,
} as const

const DEFAULT_RPCS: Record<SupportedChain, string> = {
  bsc:          'https://bsc-dataseed.binance.org',
  bscTestnet:   'https://data-seed-prebsc-1-s1.binance.org:8545',
  opBNB:        'https://opbnb-mainnet-rpc.bnbchain.org',
  opBNBTestnet: 'https://opbnb-testnet-rpc.bnbchain.org',
}

export interface CreateBnbConfigOptions {
  /** WalletConnect project ID — get one at https://cloud.walletconnect.com */
  walletConnectProjectId: string
  /**
   * Which BNB chains to enable.
   * @default ['bsc', 'bscTestnet']
   */
  chains?: SupportedChain[]
  /**
   * Override RPC URLs per chain. Falls back to public endpoints.
   * For production, use a private RPC (NodeReal, Ankr, QuickNode).
   */
  rpcUrls?: Partial<Record<SupportedChain, string>>
}

/**
 * Creates a wagmi config pre-configured for BNB Chain.
 * Drop this into your WagmiProvider — no manual chain/connector setup needed.
 *
 * @example
 * const config = createBnbConfig({
 *   walletConnectProjectId: 'your-project-id',
 *   chains: ['bsc', 'bscTestnet'],
 * })
 */
export function createBnbConfig({
  walletConnectProjectId,
  chains = ['bsc', 'bscTestnet'],
  rpcUrls = {},
}: CreateBnbConfigOptions) {
  const selectedChains = chains.map((c) => CHAIN_MAP[c]) as [
    (typeof CHAIN_MAP)[SupportedChain],
    ...(typeof CHAIN_MAP)[SupportedChain][]
  ]

  const transports = Object.fromEntries(
    chains.map((c) => [
      CHAIN_MAP[c].id,
      http(rpcUrls[c] ?? DEFAULT_RPCS[c]),
    ])
  ) as Record<number, HttpTransport>

  return createConfig({
    chains: selectedChains,
    connectors: [
      injected(),
      walletConnect({ projectId: walletConnectProjectId }),
    ],
    transports,
  })
}

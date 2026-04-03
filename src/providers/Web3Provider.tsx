'use client'

import { useState, type ReactNode } from 'react'
import { WagmiProvider, type Config } from 'wagmi'
import { QueryClient, QueryClientProvider, type QueryClientConfig } from '@tanstack/react-query'
import { createBnbConfig } from '@/lib/create-config'

interface Web3ProviderProps {
  children: ReactNode
  /**
   * wagmi config — use createBnbConfig() or bring your own createConfig().
   * If omitted, a default BSC mainnet + testnet config is used (requires
   * NEXT_PUBLIC_WC_PROJECT_ID env var).
   */
  config?: Config
  /**
   * Override React Query client options.
   * Defaults: refetchInterval 4000ms, staleTime 3000ms (matches BSC ~3s block time).
   */
  queryClientConfig?: QueryClientConfig
}

/**
 * Root provider for the BNB Middleware Toolkit.
 * Wraps WagmiProvider + QueryClientProvider with BSC-optimised defaults.
 *
 * @example
 * const config = createBnbConfig({ walletConnectProjectId: '...' })
 *
 * <Web3Provider config={config}>
 *   <App />
 * </Web3Provider>
 */
export function Web3Provider({ children, config, queryClientConfig }: Web3ProviderProps) {
  const [wagmiConfig] = useState(() =>
    config ?? createBnbConfig({
      walletConnectProjectId: process.env.NEXT_PUBLIC_WC_PROJECT_ID ?? '',
    })
  )

  const [queryClient] = useState(() =>
    new QueryClient(
      queryClientConfig ?? {
        defaultOptions: {
          queries: {
            // BSC block time ~3s — keep data near real-time
            refetchInterval: 4000,
            staleTime: 3000,
          },
        },
      }
    )
  )

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </WagmiProvider>
  )
}

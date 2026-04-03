'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import { bscTestnet } from 'wagmi/chains'

interface ChainPreferenceContextValue {
  preferredChainId: number
  setPreferredChainId: (id: number) => void
}

const ChainPreferenceContext = createContext<ChainPreferenceContextValue | null>(null)

export function ChainPreferenceProvider({ children }: { children: ReactNode }) {
  // Default to BSC Testnet for development — swap to bsc.id for production
  const [preferredChainId, setPreferredChainId] = useState<number>(bscTestnet.id)

  return (
    <ChainPreferenceContext.Provider value={{ preferredChainId, setPreferredChainId }}>
      {children}
    </ChainPreferenceContext.Provider>
  )
}

export function useChainPreference(): ChainPreferenceContextValue {
  const ctx = useContext(ChainPreferenceContext)
  if (!ctx) throw new Error('useChainPreference must be used within <ChainPreferenceProvider>')
  return ctx
}

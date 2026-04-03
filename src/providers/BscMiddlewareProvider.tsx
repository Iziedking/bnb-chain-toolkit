'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { BscMiddleware } from '@/lib/bsc-middleware'

const BscMiddlewareContext = createContext<BscMiddleware | null>(null)

interface BscMiddlewareProviderProps {
  children: ReactNode
  testnet?: boolean
  rpcUrl?: string
}

export function BscMiddlewareProvider({
  children,
  testnet = true,
  rpcUrl,
}: BscMiddlewareProviderProps) {
  const middleware = useMemo(
    () => new BscMiddleware({ testnet, rpcUrl }),
    [testnet, rpcUrl]
  )

  return (
    <BscMiddlewareContext.Provider value={middleware}>
      {children}
    </BscMiddlewareContext.Provider>
  )
}

export function useBscMiddleware(): BscMiddleware {
  const ctx = useContext(BscMiddlewareContext)
  if (!ctx) {
    throw new Error('useBscMiddleware must be used within <BscMiddlewareProvider>')
  }
  return ctx
}

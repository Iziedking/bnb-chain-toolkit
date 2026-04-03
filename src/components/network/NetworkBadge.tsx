'use client'

import { useChainId } from 'wagmi'
import { useEnsureBscChain } from '@/hooks/useEnsureBscChain'
import { getChainMeta } from '@/lib/chain-config'

export function NetworkBadge() {
  const chainId = useChainId()
  const { isWrongChain, isSwitching, switchToBsc } = useEnsureBscChain()

  if (isWrongChain) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800 text-xs font-medium">
        <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
        Wrong Network
        <button
          onClick={switchToBsc}
          disabled={isSwitching}
          className="ml-1 underline hover:no-underline font-semibold disabled:opacity-50"
        >
          {isSwitching ? 'Switching…' : 'Switch to BSC'}
        </button>
      </div>
    )
  }

  const meta = getChainMeta(chainId)
  if (!meta) return null

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${meta.badge}`}>
      <span className={`w-2 h-2 rounded-full ${meta.dot}`} />
      {meta.label}
      {meta.isL2 && (
        <span className="opacity-60 font-normal">· L2</span>
      )}
    </div>
  )
}

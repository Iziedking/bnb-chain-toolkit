'use client'

import { useChainId } from 'wagmi'
import type { TxStatus } from '@/hooks/useBscTransaction'
import type { ParsedBscError } from '@/lib/error-parser'
import { explorerTxUrl } from '@/lib/chain-config'

interface TransactionStatusProps {
  status: TxStatus
  txHash?: `0x${string}`
  error?: ParsedBscError | null
  onReset?: () => void
}

export function TransactionStatus({ status, txHash, error, onReset }: TransactionStatusProps) {
  const chainId = useChainId()

  if (status === 'idle') return null

  return (
    <div className="rounded-xl border p-4 text-sm w-full">
      {status === 'pending' && (
        <div className="flex items-center gap-3 text-zinc-600 dark:text-zinc-400">
          <Spinner />
          <span>Confirm this transaction in your wallet…</span>
        </div>
      )}

      {status === 'mining' && txHash && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3 text-blue-600 dark:text-blue-400">
            <Spinner />
            <span>Transaction submitted — waiting for confirmation…</span>
          </div>
          <TxHashLink url={explorerTxUrl(chainId, txHash)} hash={txHash} />
        </div>
      )}

      {status === 'confirmed' && txHash && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-green-600 dark:text-green-400 font-medium">
            <span>✓</span>
            <span>Transaction confirmed</span>
          </div>
          <TxHashLink url={explorerTxUrl(chainId, txHash)} hash={txHash} />
          {onReset && (
            <button onClick={onReset} className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 underline self-start mt-1">
              New transaction
            </button>
          )}
        </div>
      )}

      {status === 'failed' && error && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 font-medium">
            <span>✕</span>
            <span>{error.userMessage}</span>
          </div>
          <p className="text-zinc-500 dark:text-zinc-400 text-xs">{error.suggestion}</p>
          <details className="text-xs text-zinc-400 dark:text-zinc-600 mt-1">
            <summary className="cursor-pointer hover:text-zinc-600 dark:hover:text-zinc-400">Technical detail</summary>
            <p className="mt-1 font-mono break-all">{error.technicalDetail}</p>
          </details>
          {onReset && (
            <button onClick={onReset} className="text-xs text-zinc-500 hover:text-zinc-700 dark:hover:text-zinc-300 underline self-start mt-1">
              Try again
            </button>
          )}
        </div>
      )}
    </div>
  )
}

function TxHashLink({ url, hash }: { url: string; hash: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-xs font-mono text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 underline break-all"
    >
      {hash.slice(0, 12)}…{hash.slice(-8)} ↗
    </a>
  )
}

function Spinner() {
  return (
    <svg className="animate-spin w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  )
}

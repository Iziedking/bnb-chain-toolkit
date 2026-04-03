'use client'

import { useState } from 'react'
import { useChainId } from 'wagmi'
import { explorerAddressUrl } from '@/lib/chain-config'

interface AddressDisplayProps {
  address: `0x${string}`
  /** How many chars to show at start and end */
  truncate?: { start: number; end: number }
}

export function AddressDisplay({ address, truncate = { start: 6, end: 4 } }: AddressDisplayProps) {
  const [copied, setCopied] = useState(false)
  const chainId = useChainId()

  const addressUrl = explorerAddressUrl(chainId, address)

  const display = `${address.slice(0, truncate.start)}…${address.slice(-truncate.end)}`

  const copy = async () => {
    await navigator.clipboard.writeText(address)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-sm">
      <span className="text-zinc-700 dark:text-zinc-300">{display}</span>
      <button
        onClick={copy}
        title="Copy address"
        className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
      >
        {copied ? (
          <span className="text-green-500 text-xs">✓</span>
        ) : (
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2" />
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
          </svg>
        )}
      </button>
      <a
        href={addressUrl}
        target="_blank"
        rel="noopener noreferrer"
        title="View on BscScan"
        className="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
          <polyline points="15 3 21 3 21 9" />
          <line x1="10" y1="14" x2="21" y2="3" />
        </svg>
      </a>
    </span>
  )
}

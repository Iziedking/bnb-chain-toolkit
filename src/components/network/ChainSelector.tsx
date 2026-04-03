'use client'

import { useRef, useState, useEffect } from 'react'
import { useChainId } from 'wagmi'
import { CHAIN_META } from '@/lib/chain-config'
import { useChainPreference } from '@/providers/ChainPreferenceProvider'

const CHAIN_ORDER = [56, 97, 204, 5611] as const

export function ChainSelector() {
  const currentChainId = useChainId()
  const { preferredChainId, setPreferredChainId } = useChainPreference()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    if (open) document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [open])

  const selected = CHAIN_META[preferredChainId]
  const active = CHAIN_META[currentChainId]

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${selected?.dot ?? 'bg-zinc-400'}`} />
        <span>{selected?.shortLabel ?? 'Select chain'}</span>
        {/* Show live chain if it differs from preference */}
        {active && active.label !== selected?.label && (
          <span className="text-xs text-zinc-400 font-normal">(on {active.shortLabel})</span>
        )}
        <svg className="w-3 h-3 text-zinc-400 ml-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl overflow-hidden z-50">
          <p className="px-4 pt-3 pb-1.5 text-xs font-semibold uppercase tracking-wide text-zinc-400">
            Select Network
          </p>
          {CHAIN_ORDER.map((id) => {
            const meta = CHAIN_META[id]
            if (!meta) return null
            const isSelected = id === preferredChainId
            const isCurrent = id === currentChainId

            return (
              <button
                key={id}
                onClick={() => {
                  setPreferredChainId(id)
                  setOpen(false)
                }}
                className={[
                  'w-full flex items-center gap-3 px-4 py-2.5 text-sm text-left transition-colors',
                  isSelected
                    ? 'bg-zinc-100 dark:bg-zinc-800 font-semibold text-zinc-900 dark:text-zinc-100'
                    : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800',
                ].join(' ')}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${meta.dot}`} />
                <span className="flex-1">{meta.label}</span>
                {meta.isL2 && (
                  <span className="text-xs text-zinc-400 font-normal">L2</span>
                )}
                {isCurrent && (
                  <span className="text-xs text-green-500 font-bold">●</span>
                )}
              </button>
            )
          })}
          <p className="px-4 py-2.5 text-xs text-zinc-400 border-t border-zinc-100 dark:border-zinc-800">
            If not in wallet, you&apos;ll be prompted to add it on connect.
          </p>
        </div>
      )}
    </div>
  )
}

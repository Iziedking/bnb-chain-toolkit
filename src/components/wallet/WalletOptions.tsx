'use client'

import { useEffect, useState } from 'react'
import { useConnect, useConnectors } from 'wagmi'
import { useChainPreference } from '@/providers/ChainPreferenceProvider'
import { getChainMeta } from '@/lib/chain-config'

interface WalletOptionsProps {
  onClose?: () => void
}

export function WalletOptions({ onClose }: WalletOptionsProps) {
  const connectors = useConnectors()
  const { connect, isPending, variables } = useConnect()
  const { preferredChainId } = useChainPreference()
  const [available, setAvailable] = useState<Set<string>>(new Set())
  const [connectError, setConnectError] = useState<string | null>(null)

  useEffect(() => {
    const checkAvailability = async () => {
      const results = await Promise.all(
        connectors.map(async (c) => {
          try {
            const provider = await c.getProvider()
            return provider ? c.uid : null
          } catch {
            return null
          }
        })
      )
      setAvailable(new Set(results.filter(Boolean) as string[]))
    }
    checkAvailability()
  }, [connectors])

  const handleConnect = (connectorUid: string) => {
    const connector = connectors.find((c) => c.uid === connectorUid)
    if (!connector) return
    setConnectError(null)

    // Passing chainId directly to connect is the correct wagmi v3 approach.
    // wagmi handles the full flow internally:
    //   1. wallet_switchEthereumChain → if chain exists, switches
    //   2. If wallet returns error 4902 (chain not found) →
    //      wallet_addEthereumChain using the chain definition from wagmi config,
    //      then switches automatically
    connect(
      { connector, chainId: preferredChainId },
      {
        onSuccess: () => onClose?.(),
        onError(err) {
          const msg = err.message.toLowerCase()
          if (msg.includes('rejected') || msg.includes('denied')) {
            setConnectError('Connection or chain switch declined.')
          } else {
            setConnectError(
              `Could not connect to ${getChainMeta(preferredChainId)?.label ?? 'selected chain'}.`
            )
          }
        },
      }
    )
  }

  const targetMeta = getChainMeta(preferredChainId)

  return (
    <div className="flex flex-col gap-3 w-full">
      {targetMeta && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
          <span className={`w-2 h-2 rounded-full shrink-0 ${targetMeta.dot}`} />
          Connecting to <span className="font-semibold text-zinc-700 dark:text-zinc-200 ml-1">{targetMeta.label}</span>
        </div>
      )}

      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Choose a wallet
      </p>

      {connectors.map((connector) => {
        const isAvailable = available.has(connector.uid)
        const isConnecting = isPending && variables?.connector === connector

        return (
          <button
            key={connector.uid}
            onClick={() => handleConnect(connector.uid)}
            disabled={!isAvailable || isPending}
            className={[
              'flex items-center justify-between w-full px-4 py-3 rounded-xl border text-sm font-medium transition-colors',
              isAvailable
                ? 'border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 text-zinc-900 dark:text-zinc-100 cursor-pointer'
                : 'border-zinc-100 dark:border-zinc-800 text-zinc-400 dark:text-zinc-600 cursor-not-allowed opacity-50',
            ].join(' ')}
          >
            <span>{connector.name}</span>
            {isConnecting ? (
              <span className="text-xs text-zinc-400 animate-pulse">Connecting…</span>
            ) : !isAvailable ? (
              <span className="text-xs text-zinc-400">Not installed</span>
            ) : null}
          </button>
        )
      })}

      {connectError && (
        <p className="text-xs text-amber-600 dark:text-amber-400 px-1">{connectError}</p>
      )}
    </div>
  )
}

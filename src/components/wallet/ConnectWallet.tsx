'use client'

import { useState, useRef, useEffect } from 'react'
import { useAccount, useDisconnect, useBalance } from 'wagmi'
import { formatEther } from 'viem'
import { useEnsureBscChain } from '@/hooks/useEnsureBscChain'
import { WalletOptions } from './WalletOptions'

function truncateAddress(address: string) {
  return `${address.slice(0, 6)}...${address.slice(-4)}`
}

export function ConnectWallet() {
  const { address, isConnected } = useAccount()
  const { disconnect } = useDisconnect()
  const { data: balance } = useBalance({ address })
  const { isWrongChain, isSwitching, switchToBsc } = useEnsureBscChain()
  const [showOptions, setShowOptions] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowOptions(false)
      }
    }
    if (showOptions) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [showOptions])

  if (isConnected && address) {
    return (
      <div className="flex flex-col gap-2">
        {isWrongChain && (
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-sm">
            <span className="text-red-600 dark:text-red-400 font-medium">Wrong network</span>
            <button
              onClick={switchToBsc}
              disabled={isSwitching}
              className="ml-auto text-xs font-semibold text-red-700 dark:text-red-300 underline hover:no-underline disabled:opacity-50"
            >
              {isSwitching ? 'Switching...' : 'Switch to BSC'}
            </button>
          </div>
        )}
        <div className="flex items-center gap-3 px-4 py-2 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
          <div className="flex flex-col">
            <span className="text-sm font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {truncateAddress(address)}
            </span>
            {balance && (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                {parseFloat(formatEther(balance.value)).toFixed(4)} BNB
              </span>
            )}
          </div>
          <button
            onClick={() => disconnect()}
            className="ml-auto text-xs text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 transition-colors font-medium"
          >
            Disconnect
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setShowOptions((v) => !v)}
        className="px-5 py-2.5 rounded-xl bg-[#F0B90B] hover:bg-[#d4a309] text-black font-semibold text-sm transition-colors"
      >
        Connect Wallet
      </button>

      {showOptions && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 rounded-2xl shadow-xl p-4 z-50">
          <WalletOptions onClose={() => setShowOptions(false)} />
        </div>
      )}
    </div>
  )
}

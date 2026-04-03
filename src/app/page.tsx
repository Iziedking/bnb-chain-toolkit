'use client'

import { useState } from 'react'
import { useAccount, useBalance } from 'wagmi'
import { formatEther, isAddress, parseEther } from 'viem'
import { ConnectWallet } from '@/components/wallet/ConnectWallet'
import { NetworkBadge } from '@/components/network/NetworkBadge'
import { ChainSelector } from '@/components/network/ChainSelector'
import { AddressDisplay } from '@/components/display/AddressDisplay'
import { TokenDashboard } from '@/components/token/TokenDashboard'
import { TokenInput } from '@/components/token/TokenInput'
import { TransactionStatus } from '@/components/transaction/TransactionStatus'
import { useBscTransaction, useBscGasEstimate } from '@/hooks/useBscTransaction'

// BSC Testnet BUSD — swap for any testnet BEP-20 you have
const DEFAULT_TOKEN = '0xeD24FC36d5Ee211Ea25A80239Fb8C4Cfd80f12Ee' as const

export default function Home() {
  const { address, isConnected } = useAccount()
  const { data: bnbBalance } = useBalance({ address })

  // BNB send form
  const [sendTo, setSendTo] = useState('')
  const [sendAmount, setSendAmount] = useState('')
  const { send, status, txHash, error, reset } = useBscTransaction()

  const sendToValid = isAddress(sendTo)
  const sendAmountValid = !!sendAmount && parseFloat(sendAmount) > 0

  const parsedSendValue = (() => {
    if (!sendAmountValid) return undefined
    try { return parseEther(sendAmount as `${number}`) } catch { return undefined }
  })()

  const { estimate } = useBscGasEstimate({
    to: sendToValid ? (sendTo as `0x${string}`) : undefined,
    value: parsedSendValue,
    enabled: sendToValid && sendAmountValid,
  })

  // Token dashboard address input
  const [tokenAddress, setTokenAddress] = useState<`0x${string}`>(DEFAULT_TOKEN)
  const [tokenInput, setTokenInput] = useState<string>(DEFAULT_TOKEN)

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 font-sans">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-zinc-900/80 backdrop-blur border-b border-zinc-200 dark:border-zinc-800">
        <div className="max-w-3xl mx-auto px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="font-bold text-zinc-900 dark:text-zinc-100">BNB Middleware Toolkit</span>
            <NetworkBadge />
          </div>
          <div className="flex items-center gap-2">
            <ChainSelector />
            <ConnectWallet />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-6 py-10 flex flex-col gap-8">
        {!isConnected ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4 text-center">
            <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
              Connect your wallet to get started
            </h1>
            <p className="text-zinc-500 max-w-sm">
              Use MetaMask, Trust Wallet, Binance Wallet, or WalletConnect. Make sure you&apos;re on BSC Testnet (chain ID 97).
            </p>
          </div>
        ) : (
          <>
            {/* Account overview */}
            <section className="flex flex-col gap-3 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Account</p>
              {address && <AddressDisplay address={address} />}
              {bnbBalance && (
                <p className="text-2xl font-bold text-zinc-900 dark:text-zinc-100">
                  {parseFloat(formatEther(bnbBalance.value)).toFixed(6)}{' '}
                  <span className="text-lg font-normal text-zinc-400">BNB</span>
                </p>
              )}
            </section>

            {/* Send BNB */}
            <section className="flex flex-col gap-4 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Send BNB</p>
              <input
                type="text"
                placeholder="Recipient address (0x…)"
                value={sendTo}
                onChange={(e) => setSendTo(e.target.value)}
                className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-3 text-sm font-mono bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 outline-none focus:border-[#F0B90B]"
              />
              <TokenInput
                value={sendAmount}
                onChange={setSendAmount}
                symbol="BNB"
                decimals={18}
                balance={bnbBalance?.value}
                reserveGasOnMax
                gasReserveWei={estimate ? estimate.gasLimit * estimate.gasPrice : 21000n * 3000000000n}
              />
              {estimate && (
                <p className="text-xs text-zinc-400">
                  Estimated gas: ~{estimate.estimatedCostBnb} BNB
                </p>
              )}
              <button
                onClick={() => send({ to: sendTo as `0x${string}`, valueEther: sendAmount })}
                disabled={!sendToValid || !sendAmountValid || status === 'pending' || status === 'mining'}
                className="w-full py-3 rounded-xl bg-[#F0B90B] hover:bg-[#d4a309] disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold text-sm transition-colors"
              >
                {status === 'pending' ? 'Confirm in wallet…' : status === 'mining' ? 'Sending…' : 'Send BNB'}
              </button>
              <TransactionStatus status={status} txHash={txHash} error={error} onReset={reset} />
            </section>

            {/* Token dashboard */}
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">BEP-20 Token</p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={tokenInput}
                    onChange={(e) => setTokenInput(e.target.value)}
                    placeholder="Token contract address"
                    className="flex-1 rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-2.5 text-sm font-mono bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 outline-none focus:border-[#F0B90B]"
                  />
                  <button
                    onClick={() => {
                      if (isAddress(tokenInput)) setTokenAddress(tokenInput as `0x${string}`)
                    }}
                    className="px-4 py-2.5 rounded-xl bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-semibold hover:bg-zinc-700 dark:hover:bg-zinc-300 transition-colors"
                  >
                    Load
                  </button>
                </div>
              </div>
              {isAddress(tokenAddress) && (
                <TokenDashboard tokenAddress={tokenAddress as `0x${string}`} />
              )}
            </section>
          </>
        )}
      </main>
    </div>
  )
}

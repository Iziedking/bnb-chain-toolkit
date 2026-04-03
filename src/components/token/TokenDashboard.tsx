'use client'

import { useState, useEffect } from 'react'
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi'
import { parseUnits } from 'viem'
import { useTokenMetadata } from '@/hooks/useTokenMetadata'
import { useTokenBalance } from '@/hooks/useTokenBalance'
import { useTokenApproval } from '@/hooks/useTokenApproval'
import { TokenInput } from './TokenInput'
import { TransactionStatus } from '@/components/transaction/TransactionStatus'
import { BEP20_ABI } from '@/lib/bep20-abi'
import { parseBscError } from '@/lib/error-parser'
import type { TxStatus } from '@/hooks/useBscTransaction'

interface TokenDashboardProps {
  tokenAddress: `0x${string}`
  /** Address that will spend tokens (e.g. a DEX router) */
  spenderAddress?: `0x${string}`
}

export function TokenDashboard({ tokenAddress, spenderAddress }: TokenDashboardProps) {
  const { address } = useAccount()
  const { metadata, isLoading: isMetaLoading } = useTokenMetadata(tokenAddress)
  const { formatted: balance, rawBalance, decimals } = useTokenBalance(tokenAddress)

  const [transferTo, setTransferTo] = useState('')
  const [transferAmount, setTransferAmount] = useState('')
  const [txStatus, setTxStatus] = useState<TxStatus>('idle')
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>()
  const [txError, setTxError] = useState<ReturnType<typeof parseBscError> | null>(null)

  const transferAmountBigInt =
    metadata && transferAmount
      ? (() => {
          try { return parseUnits(transferAmount, metadata.decimals) } catch { return 0n }
        })()
      : 0n

  const exceedsBalance =
    rawBalance !== undefined &&
    transferAmountBigInt > 0n &&
    transferAmountBigInt > rawBalance

  const { needsApproval, requestApproval, isApproving, isApproved, error: approvalError } =
    useTokenApproval({
      tokenAddress,
      spenderAddress: spenderAddress ?? '0x0000000000000000000000000000000000000000',
      amount: transferAmountBigInt,
    })

  const { writeContract, isPending: isWriting } = useWriteContract()

  const {
    isSuccess: isTxConfirmed,
    isError: isTxFailed,
    error: receiptError,
  } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: !!txHash && txStatus === 'mining' },
  })

  useEffect(() => {
    if (isTxConfirmed) setTxStatus('confirmed')
  }, [isTxConfirmed])

  // On-chain revert: tx was submitted but failed on the chain (e.g. insufficient balance revert)
  useEffect(() => {
    if (isTxFailed) {
      setTxError(parseBscError(receiptError ?? new Error('Transaction reverted on-chain')))
      setTxStatus('failed')
    }
  }, [isTxFailed, receiptError])

  const handleTransfer = () => {
    if (!transferTo || !transferAmount || !metadata) return
    setTxError(null)
    setTxStatus('pending')

    writeContract(
      {
        address: tokenAddress,
        abi: BEP20_ABI,
        functionName: 'transfer',
        args: [transferTo as `0x${string}`, transferAmountBigInt],
      },
      {
        onSuccess(hash) {
          setTxHash(hash)
          setTxStatus('mining')
        },
        onError(err) {
          setTxError(parseBscError(err))
          setTxStatus('failed')
        },
      }
    )
  }

  if (isMetaLoading) {
    return <div className="text-sm text-zinc-400 animate-pulse">Loading token data…</div>
  }

  if (!metadata) {
    return <div className="text-sm text-red-500">Could not load token at {tokenAddress}</div>
  }

  return (
    <div className="flex flex-col gap-4 p-5 rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900">
      {/* Token info */}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
            {metadata.name}
            <span className="ml-2 text-sm font-normal text-zinc-400">({metadata.symbol})</span>
          </p>
          <p className="text-xs text-zinc-400 mt-0.5">Decimals: {metadata.decimals}</p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
            {balance ? parseFloat(balance).toFixed(4) : '—'}
          </p>
          <p className="text-xs text-zinc-400">{metadata.symbol} balance</p>
        </div>
      </div>

      {/* Approval status (only show if spenderAddress provided) */}
      {spenderAddress && address && (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-zinc-800 text-sm">
          <span className="text-zinc-600 dark:text-zinc-400">
            Allowance for spender
          </span>
          {needsApproval ? (
            <button
              onClick={requestApproval}
              disabled={isApproving || isApproved}
              className="text-xs font-semibold text-[#F0B90B] hover:text-[#d4a309] disabled:opacity-50"
            >
              {isApproving ? 'Approving…' : isApproved ? 'Approved ✓' : 'Approve'}
            </button>
          ) : (
            <span className="text-green-500 text-xs font-semibold">Approved ✓</span>
          )}
        </div>
      )}
      {approvalError && (
        <p className="text-xs text-red-500">{approvalError.userMessage}</p>
      )}

      {/* Transfer form */}
      <div className="flex flex-col gap-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Transfer</p>
        <input
          type="text"
          placeholder="Recipient address (0x…)"
          value={transferTo}
          onChange={(e) => setTransferTo(e.target.value)}
          className="rounded-xl border border-zinc-200 dark:border-zinc-700 px-4 py-3 text-sm font-mono bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 outline-none focus:border-[#F0B90B]"
        />
        <TokenInput
          value={transferAmount}
          onChange={setTransferAmount}
          symbol={metadata.symbol}
          decimals={metadata.decimals}
          balance={rawBalance}
        />
        <button
          onClick={handleTransfer}
          disabled={!transferTo || !transferAmount || exceedsBalance || isWriting || txStatus === 'mining'}
          className="w-full py-3 rounded-xl bg-[#F0B90B] hover:bg-[#d4a309] disabled:opacity-50 disabled:cursor-not-allowed text-black font-semibold text-sm transition-colors"
        >
          {isWriting ? 'Confirm in wallet…' : 'Send'}
        </button>
      </div>

      <TransactionStatus
        status={txStatus}
        txHash={txHash}
        error={txError}
        onReset={() => {
          setTxStatus('idle')
          setTxHash(undefined)
          setTxError(null)
          setTransferAmount('')
          setTransferTo('')
        }}
      />
    </div>
  )
}

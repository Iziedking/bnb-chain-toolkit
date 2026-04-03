'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
  useGasPrice,
} from 'wagmi'
import { parseUnits } from 'viem'
import { BEP20_ABI } from '@/lib/bep20-abi'
import { parseBscError, type ParsedBscError } from '@/lib/error-parser'

export type TransferStatus =
  | 'idle'
  | 'checking'        // reading allowance
  | 'needs-approval'  // allowance insufficient, waiting for user to approve
  | 'approving'       // approve tx pending in wallet
  | 'approval-mining' // approve tx submitted, waiting for confirmation
  | 'transferring'    // transfer tx pending in wallet
  | 'transfer-mining' // transfer tx submitted, waiting for confirmation
  | 'confirmed'
  | 'failed'

export interface UseTokenTransferReturn {
  /** Call this to start the approve-then-transfer flow */
  transfer: (params: { to: `0x${string}`; amount: string }) => void
  /** Current stage of the two-step flow */
  status: TransferStatus
  /** Hash of the final transfer transaction */
  transferHash: `0x${string}` | undefined
  /** Hash of the approval transaction (if one was needed) */
  approvalHash: `0x${string}` | undefined
  error: ParsedBscError | null
  reset: () => void
}

const MAX_UINT256 = BigInt('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')
const GAS_PRICE_BUFFER = 10n

function withBuffer(value: bigint, pct: bigint) {
  return value + (value * pct) / 100n
}

export function useTokenTransfer(
  tokenAddress: `0x${string}`,
  /** The contract that will spend tokens on behalf of the user (e.g. a router).
   *  Pass undefined for simple wallet-to-wallet transfers — no approval needed. */
  spenderAddress?: `0x${string}`
): UseTokenTransferReturn {
  const { address } = useAccount()
  const { data: rawGasPrice } = useGasPrice()
  const [status, setStatus] = useState<TransferStatus>('idle')
  const [error, setError] = useState<ParsedBscError | null>(null)
  const [approvalHash, setApprovalHash] = useState<`0x${string}` | undefined>()
  const [transferHash, setTransferHash] = useState<`0x${string}` | undefined>()
  const [pendingParams, setPendingParams] = useState<{ to: `0x${string}`; amountWei: bigint } | null>(null)

  // --- Allowance read (only relevant when spenderAddress is set) ---
  const { data: currentAllowance, refetch: refetchAllowance } = useReadContract({
    address: tokenAddress,
    abi: BEP20_ABI,
    functionName: 'allowance',
    args: address && spenderAddress ? [address, spenderAddress] : undefined,
    query: { enabled: !!address && !!spenderAddress },
  })

  const { data: decimals } = useReadContract({
    address: tokenAddress,
    abi: BEP20_ABI,
    functionName: 'decimals',
  })

  // --- Write contract (shared for both approve and transfer calls) ---
  const { writeContract, isPending: isWritePending } = useWriteContract()

  // --- Wait for approval tx ---
  const {
    isSuccess: approvalConfirmed,
    isError: approvalFailed,
    error: approvalReceiptError,
  } = useWaitForTransactionReceipt({
    hash: approvalHash,
    query: { enabled: !!approvalHash && status === 'approval-mining' },
  })

  // --- Wait for transfer tx ---
  const {
    isSuccess: transferConfirmed,
    isError: transferFailed,
    error: transferReceiptError,
  } = useWaitForTransactionReceipt({
    hash: transferHash,
    query: { enabled: !!transferHash && status === 'transfer-mining' },
  })

  // When approval confirms → refetch allowance and execute the transfer
  useEffect(() => {
    if (!approvalConfirmed || !pendingParams) return
    refetchAllowance().then(() => {
      executeSend(pendingParams)
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvalConfirmed])

  // On-chain revert during approval
  useEffect(() => {
    if (approvalFailed) {
      setError(parseBscError(approvalReceiptError ?? new Error('Approval transaction reverted')))
      setStatus('failed')
    }
  }, [approvalFailed, approvalReceiptError])

  useEffect(() => {
    if (transferConfirmed) setStatus('confirmed')
  }, [transferConfirmed])

  // On-chain revert during transfer
  useEffect(() => {
    if (transferFailed) {
      setError(parseBscError(transferReceiptError ?? new Error('Transfer transaction reverted')))
      setStatus('failed')
    }
  }, [transferFailed, transferReceiptError])

  // --- Internal: send the actual transfer tx ---
  const executeSend = useCallback(
    ({ to, amountWei }: { to: `0x${string}`; amountWei: bigint }) => {
      const gasPrice = rawGasPrice ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER) : undefined
      setStatus('transferring')

      writeContract(
        {
          address: tokenAddress,
          abi: BEP20_ABI,
          functionName: 'transfer',
          args: [to, amountWei],
          gasPrice,
        },
        {
          onSuccess(hash) {
            setTransferHash(hash)
            setStatus('transfer-mining')
          },
          onError(err) {
            setError(parseBscError(err))
            setStatus('failed')
          },
        }
      )
    },
    [rawGasPrice, tokenAddress, writeContract]
  )

  const reset = useCallback(() => {
    setStatus('idle')
    setError(null)
    setApprovalHash(undefined)
    setTransferHash(undefined)
    setPendingParams(null)
  }, [])

  const transfer = useCallback(
    ({ to, amount }: { to: `0x${string}`; amount: string }) => {
      if (!decimals) return
      setError(null)

      const amountWei = parseUnits(amount, decimals as number)
      const params = { to, amountWei }
      setPendingParams(params)

      const gasPrice = rawGasPrice ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER) : undefined

      // If no spender (wallet-to-wallet transfer) — no approval needed
      if (!spenderAddress) {
        executeSend(params)
        return
      }

      // Check allowance
      const allowance = currentAllowance ?? 0n
      if (allowance >= amountWei) {
        // Already approved
        executeSend(params)
        return
      }

      // Need approval first
      setStatus('approving')
      writeContract(
        {
          address: tokenAddress,
          abi: BEP20_ABI,
          functionName: 'approve',
          args: [spenderAddress, MAX_UINT256],
          gasPrice,
        },
        {
          onSuccess(hash) {
            setApprovalHash(hash)
            setStatus('approval-mining')
          },
          onError(err) {
            setError(parseBscError(err))
            setStatus('failed')
          },
        }
      )
    },
    [currentAllowance, decimals, executeSend, rawGasPrice, spenderAddress, tokenAddress, writeContract]
  )

  return { transfer, status, transferHash, approvalHash, error, reset }
}

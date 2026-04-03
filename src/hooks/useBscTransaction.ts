'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  useSendTransaction,
  useWaitForTransactionReceipt,
  useGasPrice,
  useEstimateGas,
  useAccount,
} from 'wagmi'
import { parseEther } from 'viem'
import { parseBscError, type ParsedBscError } from '@/lib/error-parser'

export type TxStatus = 'idle' | 'pending' | 'mining' | 'confirmed' | 'failed'

interface SendBnbParams {
  to: `0x${string}`
  valueEther: string
}

interface UseBscTransactionReturn {
  send: (params: SendBnbParams) => Promise<void>
  status: TxStatus
  txHash: `0x${string}` | undefined
  error: ParsedBscError | null
  reset: () => void
}

// BSC uses legacy (Type 0) gas — always add explicit gasPrice with buffer
const GAS_PRICE_BUFFER_PERCENT = 10n
const GAS_LIMIT_BUFFER_PERCENT = 20n

function withBuffer(value: bigint, percent: bigint): bigint {
  return value + (value * percent) / 100n
}

export function useBscTransaction(): UseBscTransactionReturn {
  const [status, setStatus] = useState<TxStatus>('idle')
  const [error, setError] = useState<ParsedBscError | null>(null)
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>()

  const { isConnected } = useAccount()
  const { data: rawGasPrice } = useGasPrice()
  const { sendTransactionAsync } = useSendTransaction()

  const { isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash: txHash,
    query: { enabled: !!txHash && status === 'mining' },
  })

  useEffect(() => {
    if (isConfirmed) setStatus('confirmed')
  }, [isConfirmed])

  // If wallet disconnects mid-transaction, reset to idle so UI isn't stuck
  useEffect(() => {
    if (!isConnected && (status === 'pending' || status === 'mining')) {
      setStatus('idle')
      setTxHash(undefined)
      setError(null)
    }
  }, [isConnected, status])

  const reset = useCallback(() => {
    setStatus('idle')
    setError(null)
    setTxHash(undefined)
  }, [])

  const send = useCallback(
    async ({ to, valueEther }: SendBnbParams) => {
      setError(null)
      setStatus('pending')

      try {
        // BSC fix: always set explicit gasPrice, never rely on wallet auto-detection
        // Wallets can incorrectly apply EIP-1559 logic to BSC (legacy gas chain)
        const gasPrice = rawGasPrice
          ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER_PERCENT)
          : undefined

        const value = parseEther(valueEther)

        const hash = await sendTransactionAsync({
          to,
          value,
          gasPrice,
          // Add 20% buffer to gas limit; BSC gas spikes are common
          gas: withBuffer(21000n, GAS_LIMIT_BUFFER_PERCENT),
        })

        setTxHash(hash)
        setStatus('mining')
      } catch (err) {
        setError(parseBscError(err))
        setStatus('failed')
      }
    },
    [rawGasPrice, sendTransactionAsync]
  )

  return { send, status, txHash, error, reset }
}

// Separate hook for gas estimation preview (used in UI before sending)
interface GasEstimate {
  gasPrice: bigint
  gasLimit: bigint
  estimatedCostBnb: string
}

export function useBscGasEstimate(params: {
  to: `0x${string}` | undefined
  value: bigint | undefined
  enabled?: boolean
}): { estimate: GasEstimate | null; isLoading: boolean; error: ParsedBscError | null } {
  const { data: rawGasPrice } = useGasPrice()
  const { data: gasEstimate, isLoading, error: estimateError } = useEstimateGas({
    to: params.to,
    value: params.value,
    query: { enabled: !!params.to && !!params.value && params.enabled !== false },
  })

  if (estimateError) {
    return { estimate: null, isLoading: false, error: parseBscError(estimateError) }
  }

  if (!rawGasPrice || !gasEstimate) {
    return { estimate: null, isLoading, error: null }
  }

  const gasPrice = withBuffer(rawGasPrice, GAS_PRICE_BUFFER_PERCENT)
  const gasLimit = withBuffer(gasEstimate, GAS_LIMIT_BUFFER_PERCENT)
  const totalWei = gasPrice * gasLimit

  return {
    estimate: {
      gasPrice,
      gasLimit,
      estimatedCostBnb: (Number(totalWei) / 1e18).toFixed(6),
    },
    isLoading,
    error: null,
  }
}

'use client'

import { useState, useCallback, useEffect } from 'react'
import {
  useWaitForTransactionReceipt,
  useGasPrice,
  useAccount,
  usePublicClient,
  useWalletClient,
} from 'wagmi'
import { parseEther, encodeFunctionData, type Abi } from 'viem'
import { parseBscError, type ParsedBscError } from '@/lib/error-parser'
import {
  getPaymasterUrl,
  checkSponsorable,
  sendSponsoredTransaction,
  type PaymasterTxParams,
} from '@/lib/paymaster'

export type GaslessTxStatus =
  | 'idle'
  | 'checking'     // calling pm_isSponsorable
  | 'pending'      // waiting for wallet signature
  | 'mining'       // tx submitted, waiting for confirmation
  | 'confirmed'
  | 'failed'

export type GaslessMode = 'sponsored' | 'fallback-normal'

export interface GaslessSendParams {
  to: `0x${string}`
  /** BNB amount as ether string e.g. "0.01". Omit for pure contract calls. */
  valueEther?: string
  /** Pre-encoded calldata. Or provide abi + functionName + args for auto-encoding. */
  data?: `0x${string}`
  abi?: Abi
  functionName?: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  args?: any[]
  /** Gas limit override. Defaults: 21000 for BNB transfers, 200000 for contract calls. */
  gasLimit?: bigint
}

export interface UseGaslessTransactionReturn {
  send: (params: GaslessSendParams) => Promise<void>
  status: GaslessTxStatus
  /** 'sponsored' = Paymaster paid, 'fallback-normal' = user paid gas */
  mode: GaslessMode | null
  paymasterAvailable: boolean
  txHash: `0x${string}` | undefined
  error: ParsedBscError | null
  reset: () => void
}

const GAS_PRICE_BUFFER = 10n
function withBuffer(v: bigint, pct: bigint) { return v + (v * pct) / 100n }

export function useGaslessTransaction(): UseGaslessTransactionReturn {
  const { address } = useAccount()
  const publicClient = usePublicClient()
  const { data: walletClient } = useWalletClient()
  const { data: rawGasPrice } = useGasPrice()

  const [status, setStatus] = useState<GaslessTxStatus>('idle')
  const [mode, setMode] = useState<GaslessMode | null>(null)
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>()
  const [error, setError] = useState<ParsedBscError | null>(null)

  const paymasterUrl = getPaymasterUrl()

  const { isSuccess: isConfirmed, isError: isFailed, error: receiptError } =
    useWaitForTransactionReceipt({
      hash: txHash,
      query: { enabled: !!txHash && status === 'mining' },
    })

  useEffect(() => { if (isConfirmed) setStatus('confirmed') }, [isConfirmed])
  useEffect(() => {
    if (isFailed) {
      setError(parseBscError(receiptError ?? new Error('Transaction reverted on-chain')))
      setStatus('failed')
    }
  }, [isFailed, receiptError])

  const reset = useCallback(() => {
    setStatus('idle')
    setMode(null)
    setTxHash(undefined)
    setError(null)
  }, [])

  const send = useCallback(async ({
    to,
    valueEther,
    data,
    abi,
    functionName,
    args,
    gasLimit,
  }: GaslessSendParams) => {
    if (!address || !walletClient || !publicClient) {
      setError(parseBscError(new Error('Wallet not connected')))
      return
    }

    setError(null)

    const calldata: `0x${string}` = (() => {
      if (data) return data
      if (abi && functionName) return encodeFunctionData({ abi, functionName, args: args ?? [] })
      return '0x'
    })()

    const value = valueEther ? parseEther(valueEther) : 0n
    const gas = gasLimit ?? (calldata === '0x' ? 21000n : 200000n)

    // --- Try sponsored path ---
    if (paymasterUrl) {
      setStatus('checking')

      try {
        const txParams: PaymasterTxParams = {
          from: address,
          to,
          value: value > 0n ? `0x${value.toString(16)}` : undefined,
          data: calldata !== '0x' ? calldata : undefined,
          gas: `0x${gas.toString(16)}`,
        }

        const { sponsorable } = await checkSponsorable(paymasterUrl, txParams)

        if (sponsorable) {
          setStatus('pending')

          try {
            // Fetch nonce — required to build the complete tx for signing
            const nonce = await publicClient.getTransactionCount({ address })

            // Sign with gasPrice=0 — user wallet signs, Paymaster covers the fee
            const signedTx = await walletClient.signTransaction({
              account: address,
              to,
              value,
              data: calldata !== '0x' ? calldata : undefined,
              gas,
              gasPrice: 0n,
              nonce,
              chainId: walletClient.chain?.id,
            })

            const hash = await sendSponsoredTransaction(paymasterUrl, signedTx)
            setTxHash(hash)
            setMode('sponsored')
            setStatus('mining')
            return
          } catch (err) {
            console.warn('[Paymaster] Sponsored send failed, falling back:', err)
          }
        }
      } catch (err) {
        console.warn('[Paymaster] Sponsorability check failed, falling back:', err)
      }
    }

    // --- Fallback: normal transaction with gas ---
    setStatus('pending')
    setMode('fallback-normal')

    try {
      const gasPrice = rawGasPrice ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER) : undefined

      const hash = await walletClient.sendTransaction({
        account: address,
        to,
        value,
        data: calldata !== '0x' ? calldata : undefined,
        gas,
        gasPrice,
        chain: walletClient.chain,
      })

      setTxHash(hash)
      setStatus('mining')
    } catch (err) {
      setError(parseBscError(err))
      setStatus('failed')
    }
  }, [address, publicClient, walletClient, paymasterUrl, rawGasPrice])

  return { send, status, mode, paymasterAvailable: !!paymasterUrl, txHash, error, reset }
}

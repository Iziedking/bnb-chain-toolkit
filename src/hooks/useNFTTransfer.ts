'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
  useGasPrice,
} from 'wagmi'
import { BEP721_ABI } from '@/lib/bep721-abi'
import { parseBscError, type ParsedBscError } from '@/lib/error-parser'

export type NFTTransferStatus =
  | 'idle'
  | 'approving'           // setApprovalForAll tx pending in wallet
  | 'approval-mining'     // setApprovalForAll tx submitted
  | 'transferring'        // safeTransferFrom tx pending in wallet
  | 'transfer-mining'     // safeTransferFrom tx submitted
  | 'confirmed'
  | 'failed'

export interface UseNFTTransferReturn {
  transfer: (params: { to: `0x${string}`; tokenId: bigint }) => void
  status: NFTTransferStatus
  transferHash: `0x${string}` | undefined
  approvalHash: `0x${string}` | undefined
  isApprovedForAll: boolean | undefined
  error: ParsedBscError | null
  reset: () => void
}

const GAS_PRICE_BUFFER = 10n

function withBuffer(value: bigint, pct: bigint) {
  return value + (value * pct) / 100n
}

export function useNFTTransfer(
  contractAddress: `0x${string}`,
  /** The operator that will execute the transfer (e.g. a marketplace contract).
   *  For simple wallet-to-wallet transfers, omit this — no approval needed. */
  operatorAddress?: `0x${string}`
): UseNFTTransferReturn {
  const { address } = useAccount()
  const { data: rawGasPrice } = useGasPrice()
  const [status, setStatus] = useState<NFTTransferStatus>('idle')
  const [error, setError] = useState<ParsedBscError | null>(null)
  const [approvalHash, setApprovalHash] = useState<`0x${string}` | undefined>()
  const [transferHash, setTransferHash] = useState<`0x${string}` | undefined>()
  const [pendingTransfer, setPendingTransfer] = useState<{
    to: `0x${string}`; tokenId: bigint
  } | null>(null)

  // Check if operator is already approved for all tokens
  const { data: approvedForAll, refetch: refetchApproval } = useReadContract({
    address: contractAddress,
    abi: BEP721_ABI,
    functionName: 'isApprovedForAll',
    args: address && operatorAddress ? [address, operatorAddress] : undefined,
    query: { enabled: !!address && !!operatorAddress },
  })

  const { writeContract } = useWriteContract()

  const { isSuccess: approvalConfirmed } = useWaitForTransactionReceipt({
    hash: approvalHash,
    query: { enabled: !!approvalHash && status === 'approval-mining' },
  })

  const { isSuccess: transferConfirmed } = useWaitForTransactionReceipt({
    hash: transferHash,
    query: { enabled: !!transferHash && status === 'transfer-mining' },
  })

  useEffect(() => {
    if (!approvalConfirmed || !pendingTransfer) return
    refetchApproval().then(() => executeSend(pendingTransfer))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [approvalConfirmed])

  useEffect(() => {
    if (transferConfirmed) setStatus('confirmed')
  }, [transferConfirmed])

  const executeSend = useCallback(
    ({ to, tokenId }: { to: `0x${string}`; tokenId: bigint }) => {
      if (!address) return
      const gasPrice = rawGasPrice ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER) : undefined
      setStatus('transferring')

      writeContract(
        {
          address: contractAddress,
          abi: BEP721_ABI,
          functionName: 'safeTransferFrom',
          args: [address, to, tokenId],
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
    [address, contractAddress, rawGasPrice, writeContract]
  )

  const reset = useCallback(() => {
    setStatus('idle')
    setError(null)
    setApprovalHash(undefined)
    setTransferHash(undefined)
    setPendingTransfer(null)
  }, [])

  const transfer = useCallback(
    ({ to, tokenId }: { to: `0x${string}`; tokenId: bigint }) => {
      setError(null)
      const params = { to, tokenId }
      setPendingTransfer(params)

      const gasPrice = rawGasPrice ? withBuffer(rawGasPrice, GAS_PRICE_BUFFER) : undefined

      // Wallet-to-wallet: no operator approval needed
      if (!operatorAddress) {
        executeSend(params)
        return
      }

      // Operator already approved
      if (approvedForAll) {
        executeSend(params)
        return
      }

      // Need setApprovalForAll first
      setStatus('approving')
      writeContract(
        {
          address: contractAddress,
          abi: BEP721_ABI,
          functionName: 'setApprovalForAll',
          args: [operatorAddress, true],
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
    [approvedForAll, contractAddress, executeSend, operatorAddress, rawGasPrice, writeContract]
  )

  return { transfer, status, transferHash, approvalHash, isApprovedForAll: approvedForAll as boolean | undefined, error, reset }
}

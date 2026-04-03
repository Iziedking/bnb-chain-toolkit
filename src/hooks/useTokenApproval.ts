'use client'

import { useEffect } from 'react'
import { useReadContract, useWriteContract, useWaitForTransactionReceipt, useAccount } from 'wagmi'
import { BEP20_ABI } from '@/lib/bep20-abi'
import { parseBscError, type ParsedBscError } from '@/lib/error-parser'

// Infinite approval — common UX pattern on BSC DeFi
// Users should be made aware this grants unlimited spending rights
const MAX_UINT256 = BigInt('0xffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff')

interface UseTokenApprovalParams {
  tokenAddress: `0x${string}`
  spenderAddress: `0x${string}`
  amount: bigint
}

interface UseTokenApprovalReturn {
  needsApproval: boolean
  currentAllowance: bigint | undefined
  requestApproval: () => void
  isApproving: boolean
  isApproved: boolean
  approvalHash: `0x${string}` | undefined
  error: ParsedBscError | null
  refetchAllowance: () => void
}

export function useTokenApproval({
  tokenAddress,
  spenderAddress,
  amount,
}: UseTokenApprovalParams): UseTokenApprovalReturn {
  const { address } = useAccount()

  const {
    data: currentAllowance,
    refetch: refetchAllowance,
  } = useReadContract({
    address: tokenAddress,
    abi: BEP20_ABI,
    functionName: 'allowance',
    args: address ? [address, spenderAddress] : undefined,
    query: { enabled: !!address },
  })

  const needsApproval = currentAllowance !== undefined && currentAllowance < amount

  const {
    writeContract,
    data: approvalHash,
    isPending: isWritePending,
    error: writeError,
  } = useWriteContract()

  const { isLoading: isWaitingConfirm, isSuccess: isApproved } = useWaitForTransactionReceipt({
    hash: approvalHash,
    query: { enabled: !!approvalHash },
  })

  useEffect(() => {
    if (isApproved) refetchAllowance()
  }, [isApproved, refetchAllowance])

  const requestApproval = () => {
    writeContract({
      address: tokenAddress,
      abi: BEP20_ABI,
      functionName: 'approve',
      args: [spenderAddress, MAX_UINT256],
    })
  }

  return {
    needsApproval,
    currentAllowance,
    requestApproval,
    isApproving: isWritePending || isWaitingConfirm,
    isApproved,
    approvalHash,
    error: writeError ? parseBscError(writeError) : null,
    refetchAllowance,
  }
}

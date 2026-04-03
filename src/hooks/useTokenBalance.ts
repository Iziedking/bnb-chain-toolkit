'use client'

import { useReadContract, useAccount } from 'wagmi'
import { formatUnits } from 'viem'
import { BEP20_ABI } from '@/lib/bep20-abi'

interface UseTokenBalanceReturn {
  rawBalance: bigint | undefined
  formatted: string | undefined
  decimals: number | undefined
  isLoading: boolean
  error: Error | null
}

export function useTokenBalance(tokenAddress: `0x${string}`): UseTokenBalanceReturn {
  const { address } = useAccount()

  const {
    data: rawBalance,
    isLoading: isLoadingBalance,
    error: balanceError,
  } = useReadContract({
    address: tokenAddress,
    abi: BEP20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: { enabled: !!address },
  })

  const { data: decimals, isLoading: isLoadingDecimals } = useReadContract({
    address: tokenAddress,
    abi: BEP20_ABI,
    functionName: 'decimals',
  })

  const formatted =
    rawBalance !== undefined && decimals !== undefined
      ? formatUnits(rawBalance, decimals)
      : undefined

  return {
    rawBalance,
    formatted,
    decimals,
    isLoading: isLoadingBalance || isLoadingDecimals,
    error: balanceError,
  }
}

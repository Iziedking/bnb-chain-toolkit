'use client'

import { useReadContracts } from 'wagmi'
import { formatUnits } from 'viem'
import { BEP20_ABI } from '@/lib/bep20-abi'

interface TokenMetadata {
  name: string
  symbol: string
  decimals: number
  totalSupply: bigint
  formattedTotalSupply: string
}

export function useTokenMetadata(tokenAddress: `0x${string}`) {
  const contract = { address: tokenAddress, abi: BEP20_ABI } as const

  const { data, isLoading, error } = useReadContracts({
    contracts: [
      { ...contract, functionName: 'name' },
      { ...contract, functionName: 'symbol' },
      { ...contract, functionName: 'decimals' },
      { ...contract, functionName: 'totalSupply' },
    ],
  })

  let metadata: TokenMetadata | undefined

  if (data) {
    const [nameResult, symbolResult, decimalsResult, supplyResult] = data
    if (
      nameResult.status === 'success' &&
      symbolResult.status === 'success' &&
      decimalsResult.status === 'success' &&
      supplyResult.status === 'success'
    ) {
      const decimals = decimalsResult.result as number
      const totalSupply = supplyResult.result as bigint
      metadata = {
        name: nameResult.result as string,
        symbol: symbolResult.result as string,
        decimals,
        totalSupply,
        formattedTotalSupply: formatUnits(totalSupply, decimals),
      }
    }
  }

  return { metadata, isLoading, error }
}

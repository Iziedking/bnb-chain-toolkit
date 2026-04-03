'use client'

import { useReadContracts, useAccount } from 'wagmi'
import { BEP721_ABI } from '@/lib/bep721-abi'

interface NFTCollectionInfo {
  name: string
  symbol: string
  balance: bigint
}

export function useNFTBalance(contractAddress: `0x${string}`) {
  const { address } = useAccount()
  const contract = { address: contractAddress, abi: BEP721_ABI } as const

  const { data, isLoading, error } = useReadContracts({
    contracts: [
      { ...contract, functionName: 'name' },
      { ...contract, functionName: 'symbol' },
      { ...contract, functionName: 'balanceOf', args: address ? [address] : undefined },
    ],
    query: { enabled: !!address },
  })

  let info: NFTCollectionInfo | undefined

  if (data) {
    const [nameRes, symbolRes, balanceRes] = data
    if (
      nameRes.status === 'success' &&
      symbolRes.status === 'success' &&
      balanceRes.status === 'success'
    ) {
      info = {
        name: nameRes.result as string,
        symbol: symbolRes.result as string,
        balance: balanceRes.result as bigint,
      }
    }
  }

  return { info, isLoading, error }
}

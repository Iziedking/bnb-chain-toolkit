'use client'

import { useReadContracts } from 'wagmi'
import { BEP721_ABI } from '@/lib/bep721-abi'

interface NFTMetadata {
  owner: `0x${string}`
  tokenURI: string
  /** Parsed JSON metadata if tokenURI returns a data URI or has been fetched */
  name?: string
  description?: string
  image?: string
}

export function useNFTMetadata(contractAddress: `0x${string}`, tokenId: bigint) {
  const contract = { address: contractAddress, abi: BEP721_ABI } as const

  const { data, isLoading, error } = useReadContracts({
    contracts: [
      { ...contract, functionName: 'ownerOf', args: [tokenId] },
      { ...contract, functionName: 'tokenURI', args: [tokenId] },
    ],
  })

  let metadata: NFTMetadata | undefined

  if (data) {
    const [ownerRes, uriRes] = data
    if (ownerRes.status === 'success' && uriRes.status === 'success') {
      const tokenURI = uriRes.result as string

      metadata = {
        owner: ownerRes.result as `0x${string}`,
        tokenURI,
        // Parse inline data URIs (e.g. on-chain SVG NFTs)
        ...parseDataUri(tokenURI),
      }
    }
  }

  return { metadata, isLoading, error }
}

function parseDataUri(uri: string): Partial<NFTMetadata> {
  if (!uri.startsWith('data:application/json')) return {}
  try {
    const base64 = uri.split(',')[1]
    const json = JSON.parse(atob(base64))
    return {
      name: json.name,
      description: json.description,
      image: json.image,
    }
  } catch {
    return {}
  }
}

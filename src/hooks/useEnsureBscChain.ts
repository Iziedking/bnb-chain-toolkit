'use client'

import { useChainId, useSwitchChain } from 'wagmi'
import { bsc, bscTestnet, opBNB, opBNBTestnet } from 'wagmi/chains'

export const BNB_CHAIN_IDS = [bsc.id, bscTestnet.id, opBNB.id, opBNBTestnet.id] as const
export type BnbChainId = (typeof BNB_CHAIN_IDS)[number]

export function useEnsureBscChain() {
  const chainId = useChainId()
  const { switchChain, isPending: isSwitching, error } = useSwitchChain()

  const isWrongChain = !BNB_CHAIN_IDS.includes(chainId as BnbChainId)

  const switchToBsc       = () => switchChain({ chainId: bsc.id })
  const switchToTestnet   = () => switchChain({ chainId: bscTestnet.id })
  const switchToOpBnb     = () => switchChain({ chainId: opBNB.id })
  const switchToOpBnbTestnet = () => switchChain({ chainId: opBNBTestnet.id })

  return {
    isWrongChain,
    isSwitching,
    currentChainId: chainId,
    switchToBsc,
    switchToTestnet,
    switchToOpBnb,
    switchToOpBnbTestnet,
    switchError: error,
  }
}

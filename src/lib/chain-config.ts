import { bsc, bscTestnet, opBNB, opBNBTestnet } from 'wagmi/chains'

export interface ChainMeta {
  label: string
  shortLabel: string
  explorer: string
  /** For NetworkBadge styling */
  dot: string
  badge: string
  /** opBNB chains have a two-component fee (L2 gas + L1 data fee) */
  isL2: boolean
}

export const CHAIN_META: Record<number, ChainMeta> = {
  [bsc.id]: {
    label: 'BSC Mainnet',
    shortLabel: 'BSC',
    explorer: 'https://bscscan.com',
    dot: 'bg-[#F0B90B]',
    badge: 'bg-[#F0B90B]/10 text-[#b88a00] border-[#F0B90B]/30 dark:text-[#F0B90B] dark:bg-[#F0B90B]/10',
    isL2: false,
  },
  [bscTestnet.id]: {
    label: 'BSC Testnet',
    shortLabel: 'BSC Testnet',
    explorer: 'https://testnet.bscscan.com',
    dot: 'bg-orange-400',
    badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950 dark:text-orange-300 dark:border-orange-800',
    isL2: false,
  },
  [opBNB.id]: {
    label: 'opBNB Mainnet',
    shortLabel: 'opBNB',
    explorer: 'https://opbnbscan.com',
    dot: 'bg-sky-500',
    badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950 dark:text-sky-300 dark:border-sky-800',
    isL2: true,
  },
  [opBNBTestnet.id]: {
    label: 'opBNB Testnet',
    shortLabel: 'opBNB Testnet',
    explorer: 'https://testnet.opbnbscan.com',
    dot: 'bg-sky-400',
    badge: 'bg-sky-50 text-sky-600 border-sky-200 dark:bg-sky-950 dark:text-sky-400 dark:border-sky-900',
    isL2: true,
  },
}

export function getChainMeta(chainId: number): ChainMeta | undefined {
  return CHAIN_META[chainId]
}

export function explorerTxUrl(chainId: number, hash: string): string {
  const meta = CHAIN_META[chainId]
  return meta ? `${meta.explorer}/tx/${hash}` : `#`
}

export function explorerAddressUrl(chainId: number, address: string): string {
  const meta = CHAIN_META[chainId]
  return meta ? `${meta.explorer}/address/${address}` : `#`
}

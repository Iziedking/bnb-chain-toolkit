'use client'

import { useChainId, useGasPrice, useEstimateGas, useReadContract } from 'wagmi'
import { opBNB, opBNBTestnet } from 'wagmi/chains'
import { formatEther } from 'viem'

// opBNB L1 Gas Price Oracle — same address on mainnet and testnet
// This contract exposes the L1 data fee component that wallets typically hide
const L1_GAS_PRICE_ORACLE = '0x420000000000000000000000000000000000000F' as const

const L1_ORACLE_ABI = [
  { name: 'l1BaseFee', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { name: 'scalar', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  { name: 'overhead', type: 'function', stateMutability: 'view', inputs: [], outputs: [{ type: 'uint256' }] },
  {
    name: 'getL1Fee',
    type: 'function',
    stateMutability: 'view',
    inputs: [{ name: '_data', type: 'bytes' }],
    outputs: [{ type: 'uint256' }],
  },
] as const

const OPBNB_CHAIN_IDS = [opBNB.id, opBNBTestnet.id] as const

export interface OpBnbFeeBreakdown {
  /** L2 execution fee in wei */
  l2FeeWei: bigint
  /** L1 data fee in wei (the part wallets often hide) */
  l1FeeWei: bigint
  /** Total fee in wei */
  totalFeeWei: bigint
  /** Human-readable total */
  totalFeeBnb: string
  /** Human-readable L2 portion */
  l2FeeBnb: string
  /** Human-readable L1 portion */
  l1FeeBnb: string
}

interface UseOpBnbFeeParams {
  /** Encoded calldata — used to calculate L1 data fee. Pass '0x' for BNB transfers */
  data?: `0x${string}`
  gasLimit?: bigint
  enabled?: boolean
}

/**
 * Fetches the full opBNB fee breakdown: L2 execution gas + L1 data fee.
 * On opBNB, wallets typically only display the L2 portion, misleading users
 * about actual cost. This hook exposes both components so your UI can
 * display an accurate total.
 *
 * Returns null if the current chain is not opBNB.
 */
export function useOpBnbFee({ data = '0x', gasLimit, enabled = true }: UseOpBnbFeeParams = {}) {
  const chainId = useChainId()
  const isOpBnb = (OPBNB_CHAIN_IDS as readonly number[]).includes(chainId)

  const { data: l2GasPrice } = useGasPrice({
    query: { enabled: isOpBnb && enabled },
  })

  const { data: estimatedGas } = useEstimateGas({
    query: { enabled: isOpBnb && enabled && !gasLimit },
  })

  const { data: l1Fee } = useReadContract({
    address: L1_GAS_PRICE_ORACLE,
    abi: L1_ORACLE_ABI,
    functionName: 'getL1Fee',
    args: [data],
    query: { enabled: isOpBnb && enabled },
  })

  if (!isOpBnb) return { breakdown: null, isOpBnb: false }

  if (!l2GasPrice) return { breakdown: null, isOpBnb: true }

  const gas = gasLimit ?? estimatedGas ?? 21000n
  const l2FeeWei = l2GasPrice * gas
  const l1FeeWei = (l1Fee as bigint | undefined) ?? 0n
  const totalFeeWei = l2FeeWei + l1FeeWei

  const breakdown: OpBnbFeeBreakdown = {
    l2FeeWei,
    l1FeeWei,
    totalFeeWei,
    totalFeeBnb: parseFloat(formatEther(totalFeeWei)).toFixed(8),
    l2FeeBnb: parseFloat(formatEther(l2FeeWei)).toFixed(8),
    l1FeeBnb: parseFloat(formatEther(l1FeeWei)).toFixed(8),
  }

  return { breakdown, isOpBnb: true }
}

import {
  createPublicClient,
  http,
  formatEther,
  formatUnits,
  type PublicClient,
  type Address,
} from 'viem'
import { bsc, bscTestnet } from 'viem/chains'
import { BEP20_ABI } from './bep20-abi'
import { parseBscError } from './error-parser'

interface BscMiddlewareOptions {
  testnet?: boolean
  rpcUrl?: string
}

interface GasEstimateResult {
  gasLimit: bigint
  gasPrice: bigint
  estimatedCostBnb: string
}

interface TokenInfo {
  address: Address
  name: string
  symbol: string
  decimals: number
  totalSupply: bigint
  formattedTotalSupply: string
}

const DEFAULT_RPCS = {
  mainnet: 'https://bsc-dataseed.binance.org',
  testnet: 'https://data-seed-prebsc-1-s1.binance.org:8545',
}

const GAS_PRICE_BUFFER = 10n   // 10% buffer on gas price
const GAS_LIMIT_BUFFER = 20n   // 20% buffer on gas limit

function addBuffer(value: bigint, pct: bigint): bigint {
  return value + (value * pct) / 100n
}

/**
 * BscMiddleware — a framework-agnostic viem-based client for BNB Smart Chain.
 * Handles BSC-specific quirks: legacy gas pricing, error classification, and
 * token interactions. Use this outside React components or for server-side logic.
 * Inside React, prefer the wagmi hooks in src/hooks/.
 */
export class BscMiddleware {
  public readonly publicClient: PublicClient
  private readonly chain: typeof bsc | typeof bscTestnet

  constructor({ testnet = false, rpcUrl }: BscMiddlewareOptions = {}) {
    this.chain = testnet ? bscTestnet : bsc
    const rpc = rpcUrl ?? (testnet ? DEFAULT_RPCS.testnet : DEFAULT_RPCS.mainnet)

    this.publicClient = createPublicClient({
      chain: this.chain,
      transport: http(rpc),
    })
  }

  get chainId(): number {
    return this.chain.id
  }

  get isTestnet(): boolean {
    return this.chain.id === bscTestnet.id
  }

  bscscanUrl(path: string): string {
    const base = this.isTestnet ? 'https://testnet.bscscan.com' : 'https://bscscan.com'
    return `${base}${path}`
  }

  /**
   * Fetches current gas price with optional buffer.
   * BSC uses legacy Type-0 transactions — no EIP-1559 base/priority fee.
   */
  async getGasPrice(bufferPercent: bigint = GAS_PRICE_BUFFER): Promise<bigint> {
    const gasPrice = await this.publicClient.getGasPrice()
    return addBuffer(gasPrice, bufferPercent)
  }

  /**
   * Estimates gas for a transaction with a safety buffer on both gas price and limit.
   * Catches and classifies errors via parseBscError instead of throwing raw viem errors.
   */
  async estimateGas(params: {
    to: Address
    data?: `0x${string}`
    value?: bigint
    from: Address
  }): Promise<GasEstimateResult> {
    const gasPrice = await this.getGasPrice()

    try {
      const rawEstimate = await this.publicClient.estimateGas({
        ...params,
        gasPrice,
      })

      const gasLimit = addBuffer(rawEstimate, GAS_LIMIT_BUFFER)
      const totalCostWei = gasLimit * gasPrice

      return {
        gasLimit,
        gasPrice,
        estimatedCostBnb: (Number(totalCostWei) / 1e18).toFixed(6),
      }
    } catch (err) {
      // Re-throw as structured ParsedBscError so callers always get human-readable errors
      throw parseBscError(err)
    }
  }

  /**
   * Reads all BEP-20 token metadata in parallel via Promise.all.
   * More efficient than sequential reads for initial token info display.
   */
  async getTokenInfo(tokenAddress: Address): Promise<TokenInfo> {
    const read = <T>(functionName: string) =>
      this.publicClient.readContract({
        address: tokenAddress,
        abi: BEP20_ABI,
        functionName: functionName as 'name',
      }) as Promise<T>

    const [name, symbol, decimals, totalSupply] = await Promise.all([
      read<string>('name'),
      read<string>('symbol'),
      read<number>('decimals'),
      read<bigint>('totalSupply'),
    ])

    return {
      address: tokenAddress,
      name,
      symbol,
      decimals,
      totalSupply,
      formattedTotalSupply: formatUnits(totalSupply, decimals),
    }
  }

  /**
   * Returns formatted BEP-20 token balance for an owner address.
   */
  async getTokenBalance(
    tokenAddress: Address,
    ownerAddress: Address
  ): Promise<{ raw: bigint; formatted: string; decimals: number }> {
    const [rawBalance, decimals] = await Promise.all([
      this.publicClient.readContract({
        address: tokenAddress,
        abi: BEP20_ABI,
        functionName: 'balanceOf',
        args: [ownerAddress],
      }) as Promise<bigint>,
      this.publicClient.readContract({
        address: tokenAddress,
        abi: BEP20_ABI,
        functionName: 'decimals',
      }) as Promise<number>,
    ])

    return {
      raw: rawBalance,
      formatted: formatUnits(rawBalance, decimals),
      decimals,
    }
  }

  /**
   * Returns native BNB balance formatted as a string.
   */
  async getBnbBalance(address: Address): Promise<{ raw: bigint; formatted: string }> {
    const raw = await this.publicClient.getBalance({ address })
    return { raw, formatted: formatEther(raw) }
  }
}

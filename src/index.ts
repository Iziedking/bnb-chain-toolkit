'use client'

// ─── Config helper ────────────────────────────────────────────────────────────
export { createBnbConfig } from './lib/create-config'
export type { CreateBnbConfigOptions } from './lib/create-config'

// ─── Providers ────────────────────────────────────────────────────────────────
export { Web3Provider } from './providers/Web3Provider'
export { BscMiddlewareProvider, useBscMiddleware } from './providers/BscMiddlewareProvider'
export { ChainPreferenceProvider, useChainPreference } from './providers/ChainPreferenceProvider'

// ─── Hooks — Chain ────────────────────────────────────────────────────────────
export { useEnsureBscChain, BNB_CHAIN_IDS } from './hooks/useEnsureBscChain'
export type { BnbChainId } from './hooks/useEnsureBscChain'

// ─── Hooks — Transactions ─────────────────────────────────────────────────────
export { useBscTransaction, useBscGasEstimate } from './hooks/useBscTransaction'
export type { TxStatus } from './hooks/useBscTransaction'

export { useGaslessTransaction } from './hooks/useGaslessTransaction'
export type {
  GaslessTxStatus,
  GaslessMode,
  GaslessSendParams,
  UseGaslessTransactionReturn,
} from './hooks/useGaslessTransaction'

// ─── Hooks — BEP-20 ───────────────────────────────────────────────────────────
export { useTokenBalance } from './hooks/useTokenBalance'
export { useTokenMetadata } from './hooks/useTokenMetadata'
export { useTokenApproval } from './hooks/useTokenApproval'
export { useTokenTransfer } from './hooks/useTokenTransfer'
export type { TransferStatus, UseTokenTransferReturn } from './hooks/useTokenTransfer'

// ─── Hooks — BEP-721 NFT ──────────────────────────────────────────────────────
export { useNFTBalance } from './hooks/useNFTBalance'
export { useNFTMetadata } from './hooks/useNFTMetadata'
export { useNFTTransfer } from './hooks/useNFTTransfer'
export type { NFTTransferStatus, UseNFTTransferReturn } from './hooks/useNFTTransfer'

// ─── Hooks — opBNB ────────────────────────────────────────────────────────────
export { useOpBnbFee } from './hooks/useOpBnbFee'
export type { OpBnbFeeBreakdown } from './hooks/useOpBnbFee'

// ─── Lib — Middleware class ───────────────────────────────────────────────────
export { BscMiddleware } from './lib/bsc-middleware'

// ─── Lib — Error handling ─────────────────────────────────────────────────────
export { parseBscError } from './lib/error-parser'
export type { ParsedBscError, BscErrorCode } from './lib/error-parser'

// ─── Lib — ABIs ───────────────────────────────────────────────────────────────
export { BEP20_ABI } from './lib/bep20-abi'
export { BEP721_ABI } from './lib/bep721-abi'

// ─── Lib — Chain config ───────────────────────────────────────────────────────
export { CHAIN_META, getChainMeta, explorerTxUrl, explorerAddressUrl } from './lib/chain-config'
export type { ChainMeta } from './lib/chain-config'

// ─── Lib — Paymaster ──────────────────────────────────────────────────────────
export { checkSponsorable, sendSponsoredTransaction, getPaymasterUrl } from './lib/paymaster'
export type { SponsorabilityResult, PaymasterTxParams } from './lib/paymaster'

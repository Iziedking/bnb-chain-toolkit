export type BscErrorCode =
  | 'INSUFFICIENT_FUNDS'
  | 'GAS_ESTIMATION_FAILED'
  | 'TX_UNDERPRICED'
  | 'NONCE_ERROR'
  | 'EXECUTION_REVERTED'
  | 'USER_REJECTED'
  | 'UNKNOWN_ERROR'

export interface ParsedBscError {
  code: BscErrorCode
  userMessage: string
  technicalDetail: string
  suggestion: string
}

export function parseBscError(error: unknown): ParsedBscError {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase()
  const raw = error instanceof Error ? error.message : String(error)

  if (message.includes('insufficient funds') || message.includes('insufficient balance')) {
    return {
      code: 'INSUFFICIENT_FUNDS',
      userMessage: "You don't have enough BNB to cover this transaction and gas fees.",
      technicalDetail: 'Account balance < gas * gasPrice + value',
      suggestion: 'Add more BNB to your wallet or reduce the transaction amount.',
    }
  }

  if (
    message.includes('gas estimation failed') ||
    message.includes('cannot estimate gas') ||
    message.includes('gas required exceeds allowance')
  ) {
    return {
      code: 'GAS_ESTIMATION_FAILED',
      userMessage: 'This transaction would likely fail on-chain.',
      technicalDetail: 'eth_estimateGas returned error — contract execution would revert',
      suggestion:
        'Check that you have approved the token, have sufficient token balance, and the contract is not paused.',
    }
  }

  if (message.includes('underpriced') || message.includes('transaction underpriced')) {
    return {
      code: 'TX_UNDERPRICED',
      userMessage: 'The gas price is too low for the network right now.',
      technicalDetail: 'gasPrice below node minimum (BSC uses legacy gas, not EIP-1559)',
      suggestion: 'The transaction will be retried with a higher gas price.',
    }
  }

  if (message.includes('nonce too low') || message.includes('nonce') && message.includes('mismatch')) {
    return {
      code: 'NONCE_ERROR',
      userMessage: "There's a pending transaction conflict.",
      technicalDetail: 'Nonce mismatch — likely a pending tx in the mempool',
      suggestion:
        "Wait for your pending transaction to confirm, or reset your wallet's transaction count.",
    }
  }

  if (message.includes('execution reverted') || message.includes('revert')) {
    const revertMatch =
      raw.match(/reason="([^"]+)"/) ||
      raw.match(/revert(?:ed)?(?:\s+with)?:?\s*(.+?)(?:\.|$)/i)
    const reason = revertMatch ? revertMatch[1].trim() : 'Unknown reason'

    return {
      code: 'EXECUTION_REVERTED',
      userMessage: `The smart contract rejected this transaction: ${reason}`,
      technicalDetail: `Contract execution reverted: ${reason}`,
      suggestion:
        "This usually means a condition in the contract wasn't met (e.g., insufficient allowance, transfer amount exceeds balance, or the function is paused).",
    }
  }

  if (
    message.includes('user rejected') ||
    message.includes('user denied') ||
    message.includes('rejected by user') ||
    message.includes('action_rejected')
  ) {
    return {
      code: 'USER_REJECTED',
      userMessage: 'You cancelled the transaction.',
      technicalDetail: 'User rejected the transaction in their wallet',
      suggestion: 'Click confirm in your wallet to proceed.',
    }
  }

  return {
    code: 'UNKNOWN_ERROR',
    userMessage: 'Something went wrong with this transaction.',
    technicalDetail: raw,
    suggestion:
      "Try again in a moment. If the problem persists, check your wallet connection and BNB balance.",
  }
}

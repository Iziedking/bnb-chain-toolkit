import { parseBscError } from './error-parser'

// Paymaster RPC endpoint — set NEXT_PUBLIC_PAYMASTER_RPC_URL in .env.local
// NodeReal Megafuel: https://bsc-mainnet.nodereal.io/v1/{API_KEY}
// BNB Chain Paymaster: any endpoint implementing pm_isSponsorable + eth_sendRawTransaction
export function getPaymasterUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_PAYMASTER_RPC_URL || undefined
}

export interface SponsorabilityResult {
  sponsorable: boolean
  sponsorPolicy?: string
  reason?: string
}

export interface PaymasterTxParams {
  to: `0x${string}`
  from: `0x${string}`
  value?: `0x${string}`
  data?: `0x${string}`
  gas?: `0x${string}`
}

/**
 * Checks whether a transaction is eligible for gas sponsorship.
 * Call this before signing with gasPrice=0 — avoids a failed submission
 * if the Paymaster won't cover the tx.
 */
export async function checkSponsorable(
  paymasterUrl: string,
  tx: PaymasterTxParams
): Promise<SponsorabilityResult> {
  const res = await fetch(paymasterUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'pm_isSponsorable',
      params: [tx],
    }),
  })

  if (!res.ok) {
    return { sponsorable: false, reason: `Paymaster returned HTTP ${res.status}` }
  }

  const json = await res.json()

  if (json.error) {
    return { sponsorable: false, reason: json.error.message ?? 'Paymaster error' }
  }

  const result = json.result
  return {
    sponsorable: result?.Sponsorable === true,
    sponsorPolicy: result?.SponsorPolicy,
  }
}

/**
 * Sends a signed raw transaction to the Paymaster for sponsored inclusion.
 * The transaction must have gasPrice=0 — the Paymaster bundles it with a
 * sponsor tx that covers the fee.
 */
export async function sendSponsoredTransaction(
  paymasterUrl: string,
  signedTx: `0x${string}`
): Promise<`0x${string}`> {
  const res = await fetch(paymasterUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_sendRawTransaction',
      params: [signedTx],
    }),
  })

  if (!res.ok) {
    throw parseBscError(new Error(`Paymaster submission failed: HTTP ${res.status}`))
  }

  const json = await res.json()

  if (json.error) {
    throw parseBscError(new Error(json.error.message ?? 'Paymaster rejected transaction'))
  }

  return json.result as `0x${string}`
}

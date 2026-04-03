'use client'

import { type ChangeEvent } from 'react'
import { formatUnits } from 'viem'

interface TokenInputProps {
  value: string
  onChange: (value: string) => void
  symbol: string
  decimals: number
  balance?: bigint
  /** If true, reserves gas buffer when MAX is clicked (for native BNB inputs) */
  reserveGasOnMax?: boolean
  gasReserveWei?: bigint
  disabled?: boolean
  placeholder?: string
}

export function TokenInput({
  value,
  onChange,
  symbol,
  decimals,
  balance,
  reserveGasOnMax = false,
  gasReserveWei = 0n,
  disabled = false,
  placeholder = '0.00',
}: TokenInputProps) {
  const formattedBalance =
    balance !== undefined ? parseFloat(formatUnits(balance, decimals)).toFixed(6) : undefined

  const validationError = (() => {
    if (!value || value === '0') return null
    const num = parseFloat(value)
    if (isNaN(num) || num <= 0) return 'Enter a valid amount'
    if (balance !== undefined) {
      try {
        // Parse input respecting token decimals
        const parts = value.split('.')
        const decimalsInInput = parts[1]?.length ?? 0
        if (decimalsInInput > decimals) return `Max ${decimals} decimal places`
        // Compare as BigInt to avoid float precision issues
        const factor = BigInt(10 ** decimals)
        const intPart = BigInt(parts[0] || '0') * factor
        const fracPart = parts[1]
          ? BigInt(parts[1].padEnd(decimals, '0').slice(0, decimals))
          : 0n
        const inputWei = intPart + fracPart
        const effectiveBalance = reserveGasOnMax ? balance - gasReserveWei : balance
        if (inputWei > effectiveBalance) return 'Exceeds balance'
      } catch {
        return 'Invalid amount'
      }
    }
    return null
  })()

  const handleMax = () => {
    if (balance === undefined) return
    const effective = reserveGasOnMax && balance > gasReserveWei
      ? balance - gasReserveWei
      : balance
    onChange(formatUnits(effective, decimals))
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    // Allow only valid numeric input with decimals
    const raw = e.target.value
    if (raw === '' || /^\d*\.?\d*$/.test(raw)) {
      onChange(raw)
    }
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className={[
          'flex items-center gap-2 rounded-xl border px-4 py-3 bg-white dark:bg-zinc-900',
          validationError
            ? 'border-red-300 dark:border-red-700'
            : 'border-zinc-200 dark:border-zinc-700',
        ].join(' ')}
      >
        <input
          type="text"
          inputMode="decimal"
          value={value}
          onChange={handleChange}
          placeholder={placeholder}
          disabled={disabled}
          className="flex-1 bg-transparent outline-none text-sm font-mono text-zinc-900 dark:text-zinc-100 placeholder-zinc-400 disabled:opacity-50"
        />
        <span className="text-sm font-semibold text-zinc-500 dark:text-zinc-400 shrink-0">
          {symbol}
        </span>
        {balance !== undefined && (
          <button
            type="button"
            onClick={handleMax}
            disabled={disabled}
            className="text-xs font-bold text-[#F0B90B] hover:text-[#d4a309] disabled:opacity-50 shrink-0"
          >
            MAX
          </button>
        )}
      </div>
      <div className="flex justify-between px-1">
        {validationError ? (
          <span className="text-xs text-red-500">{validationError}</span>
        ) : (
          <span />
        )}
        {formattedBalance !== undefined && (
          <span className="text-xs text-zinc-400 dark:text-zinc-500">
            Balance: {formattedBalance} {symbol}
          </span>
        )}
      </div>
    </div>
  )
}

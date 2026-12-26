import { useState } from 'react'
import { Link } from 'react-router'
import { Diamond, ArrowRight, Sparkles, Clock, ShieldCheck } from 'lucide-react'
import {
  COMMISSION_TIERS,
  COMMISSION_POLICY_SENTENCE,
  NO_EXTRA_FEES_SENTENCE,
  commissionBreakdown,
  formatUsd,
} from '@/lib/commission-policy'
import { usePageMeta } from '@/hooks/usePageMeta'

export default function Commission() {
  usePageMeta(
    'Commission & Fees | The Vault DFW',
    `${COMMISSION_POLICY_SENTENCE} ${NO_EXTRA_FEES_SENTENCE} Funds release within 48 hours.`,
  )

  const [value, setValue] = useState('')

  const numValue = parseFloat(value) || 0
  const { rate, commission, payout } = commissionBreakdown(numValue)
  const tiers = COMMISSION_TIERS.map((tier) => ({
    ...tier,
    active: tier.matches(numValue),
  }))

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 relative">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_40%_at_50%_20%,rgba(201,168,76,0.04),transparent)] pointer-events-none" />
      <div className="max-w-3xl mx-auto relative">
        <div className="text-center mb-12">
          <p className="text-[9px] tracking-[5px] uppercase text-[#C9A84C] font-medium mb-3">
            Transparent Pricing
          </p>
          <h1 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-bold text-[#F5EED8] tracking-[4px] mb-3">
            Commission Calculator
          </h1>
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-12 h-px bg-gradient-to-r from-transparent to-[#C9A84C]" />
            <Diamond className="w-1.5 h-1.5 text-[#C9A84C] rotate-45" />
            <div className="w-12 h-px bg-gradient-to-l from-transparent to-[#C9A84C]" />
          </div>
          <p className="font-cormorant italic text-base sm:text-lg text-[#C8BC98]">
            Know exactly what you keep before you list
          </p>
        </div>

        <div className="bg-[#161616] border border-[#C9A84C]/25 p-6 sm:p-10 relative shadow-[0_0_30px_rgba(201,168,76,0.05)]">
          {/* Corner accents */}
          <div className="absolute top-0 left-0 w-6 h-6 border-t-2 border-l-2 border-[#C9A84C]" />
          <div className="absolute bottom-0 right-0 w-6 h-6 border-b-2 border-r-2 border-[#C9A84C]" />

          {/* Input */}
          <div className="mb-8">
            <label htmlFor="commission-item-value" className="block text-[9px] tracking-[4px] uppercase text-[#C9A84C] mb-3">
              Item Value
            </label>
            <div className="relative">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 font-cinzel text-xl text-[#C9A84C]">$</span>
              <input
                id="commission-item-value"
                type="number"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="0"
                className="w-full bg-[#1E1E1E] border border-[#C9A84C]/25 border-b-2 border-b-[#C9A84C] text-[#F5EED8] font-cinzel text-3xl sm:text-4xl font-semibold py-5 pl-12 pr-6 outline-none focus:border-[#C9A84C] focus:shadow-[0_4px_20px_rgba(201,168,76,0.1)] transition-all placeholder:text-[#C9A84C]/20"
              />
            </div>
          </div>

          {/* Tier indicators */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
            {tiers.map((tier) => (
              <div
                key={tier.range}
                className={`p-4 border transition-all ${
                  tier.active
                    ? 'border-[#C9A84C] bg-[#C9A84C]/6 shadow-[0_0_15px_rgba(201,168,76,0.1)]'
                    : 'border-[#C9A84C]/20 bg-[#1E1E1E]'
                }`}
              >
                {tier.active && <div className="w-full h-0.5 bg-[#C9A84C] -mt-4 mb-3" />}
                <div className="font-cinzel text-lg font-bold text-[#C9A84C]">{tier.rate}%</div>
                <div className="text-[8px] tracking-[1px] text-[#C8BC98] uppercase mt-1 leading-relaxed">
                  {tier.range}<br />{tier.label}
                </div>
              </div>
            ))}
          </div>

          {/* Results */}
          <div className="bg-[#1E1E1E] border border-[#C9A84C]/60 p-4 sm:p-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="p-4 bg-[#161616] text-center">
                <div className="text-[8px] tracking-[3px] text-[#8A6E2F] uppercase mb-2">Item Value</div>
                <div className="font-cinzel text-base sm:text-lg font-bold text-[#E8CB7A]">
                  ${formatUsd(numValue)}
                </div>
              </div>
              <div className="p-4 bg-[#161616] text-center border border-[#C9A84C]/30">
                <div className="text-[8px] tracking-[3px] text-[#8A6E2F] uppercase mb-2">Commission ({rate}%)</div>
                <div className="font-cinzel text-lg sm:text-xl font-bold text-[#FFD97A]">
                  ${formatUsd(commission)}
                </div>
              </div>
              <div className="p-4 bg-[#161616] text-center">
                <div className="text-[8px] tracking-[3px] text-[#8A6E2F] uppercase mb-2">You Receive</div>
                <div className="font-cinzel text-base sm:text-lg font-bold text-[#E8CB7A]">
                  ${formatUsd(payout)}
                </div>
              </div>
            </div>
          </div>

          {/* Comparison */}
          {numValue > 0 && (
            <div className="mt-6 p-5 border border-[#C9A84C]/20 bg-[#1E1E1E]">
              <p className="text-[9px] tracking-[4px] uppercase text-[#C9A84C] text-center mb-4">
                Commission Comparison
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                <div>
                  <div className="text-[8px] tracking-[2px] text-[#C8BC98] uppercase mb-1">Christie's</div>
                  <div className="font-cinzel text-sm font-semibold text-red-400">
                    ${(numValue * 0.25).toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </div>
                </div>
                <div>
                  <div className="text-[8px] tracking-[2px] text-[#C8BC98] uppercase mb-1">Pawn Shop</div>
                  <div className="font-cinzel text-sm font-semibold text-red-400">
                    ${(numValue * 0.40).toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </div>
                </div>
                <div>
                  <div className="text-[8px] tracking-[2px] text-[#C8BC98] uppercase mb-1">eBay</div>
                  <div className="font-cinzel text-sm font-semibold text-red-400">
                    ${(numValue * 0.135).toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </div>
                </div>
                <div>
                  <div className="text-[8px] tracking-[2px] text-[#C8BC98] uppercase mb-1">The Vault</div>
                  <div className="font-cinzel text-sm font-semibold text-emerald-400">
                    ${commission.toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </div>
                </div>
              </div>
              <div className="mt-4 p-3 bg-emerald-500/5 border border-emerald-500/20 text-center">
                <p className="font-cormorant italic text-sm text-emerald-400">
                  You save an estimated{' '}
                  <strong className="font-cinzel font-bold">
                    ${(numValue * 0.25 - commission).toLocaleString('en-US', { minimumFractionDigits: 0 })}
                  </strong>{' '}
                  compared to auction houses
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Policy highlights */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-8">
          <div className="p-6 bg-[#161616] border border-[#C9A84C]/15">
            <ShieldCheck className="w-5 h-5 text-[#C9A84C] mb-3" />
            <h2 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#C9A84C] mb-2">
              No Listing Fee
            </h2>
            <p className="text-xs leading-relaxed text-[#C8BC98] font-light">
              {COMMISSION_POLICY_SENTENCE} {NO_EXTRA_FEES_SENTENCE}
            </p>
          </div>
          <div className="p-6 bg-[#161616] border border-[#C9A84C]/15">
            <Clock className="w-5 h-5 text-[#C9A84C] mb-3" />
            <h2 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#C9A84C] mb-2">
              48-Hour Payouts
            </h2>
            <p className="text-xs leading-relaxed text-[#C8BC98] font-light">
              Secure checkout with Stripe or crypto. Funds are released within 48 hours of completed verification.
            </p>
          </div>
        </div>

        {/* CTAs */}
        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/sell"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-br from-[#C9A84C] to-[#8A6E2F] text-[#080808] font-cinzel text-[10px] tracking-[3px] uppercase font-bold hover:shadow-[0_0_30px_rgba(201,168,76,0.35)] transition-all"
          >
            List an Item
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/appraisal"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[10px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Get AI Appraisal
          </Link>
        </div>
      </div>
    </div>
  )
}

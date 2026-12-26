import { Link } from 'react-router'
import {
  Diamond, Sparkles, ShieldCheck, TrendingUp, Clock, ArrowRight, CheckCircle2
} from 'lucide-react'
import { COMMISSION_POLICY_SENTENCE, NO_EXTRA_FEES_SENTENCE } from '@/lib/commission-policy'
import { usePageMeta } from '@/hooks/usePageMeta'

const steps = [
  {
    num: '01',
    icon: <Sparkles className="w-6 h-6" />,
    title: 'AI Appraisal',
    desc: 'Upload photos and describe your item. Our AI analyzes market data across the internet to give you an accurate price estimate.',
  },
  {
    num: '02',
    icon: <ShieldCheck className="w-6 h-6" />,
    title: 'List Your Item',
    desc: `Create your listing with no listing fee. ${COMMISSION_POLICY_SENTENCE}`,
  },
  {
    num: '03',
    icon: <TrendingUp className="w-6 h-6" />,
    title: 'AI Finds Buyers',
    desc: 'Our AI agents scan collector networks and marketplaces to find the ideal buyers for your rare item.',
  },
  {
    num: '04',
    icon: <Clock className="w-6 h-6" />,
    title: 'Close the Deal',
    desc: 'Secure checkout with Stripe. Funds released within 48 hours. You keep the majority, we take our fair commission.',
  },
]

export default function HowItWorks() {
  usePageMeta(
    'How The Vault Works | The Vault DFW',
    `Learn how to appraise, list, verify, and sell collectibles on The Vault DFW. ${NO_EXTRA_FEES_SENTENCE}`,
  )

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-[9px] tracking-[5px] uppercase text-[#C9A84C] font-medium mb-3">The Process</p>
          <h1 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-bold text-[#F5EED8] tracking-[4px]">
            How The Vault Works
          </h1>
          <div className="flex items-center justify-center gap-3 mt-4 mb-4">
            <div className="w-12 h-px bg-gradient-to-r from-transparent to-[#C9A84C]" />
            <Diamond className="w-1.5 h-1.5 text-[#C9A84C] rotate-45" />
            <div className="w-12 h-px bg-gradient-to-l from-transparent to-[#C9A84C]" />
          </div>
          <p className="font-cormorant italic text-base sm:text-lg text-[#C8BC98] max-w-xl mx-auto">
            From instant AI appraisal to verified buyer payout in four straightforward steps.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
          {steps.map((step) => (
            <div
              key={step.num}
              className="group p-8 border border-[#C9A84C]/15 bg-[#161616] hover:border-[#C9A84C] hover:bg-[#1E1E1E] hover:-translate-y-1 transition-all duration-300"
            >
              <div className="font-cinzel text-5xl font-black text-[#C9A84C]/10 mb-4 group-hover:text-[#C9A84C]/20 transition-colors">
                {step.num}
              </div>
              <div className="text-[#C9A84C] mb-4">{step.icon}</div>
              <h2 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#C9A84C] mb-3">
                {step.title}
              </h2>
              <p className="text-xs leading-relaxed text-[#C8BC98] font-light">
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Next steps & verification highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          <Link to="/commission" className="p-6 bg-[#161616] border border-[#C9A84C]/15 hover:border-[#C9A84C] transition-colors">
            <CheckCircle2 className="w-5 h-5 text-[#C9A84C] mb-3" />
            <h3 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#F5EED8] mb-2">
              Commission Calculator
            </h3>
            <p className="text-xs text-[#C8BC98] font-light mb-3">
              Estimate your exact payout across our 15% / 10% / 5% tiers before listing.
            </p>
            <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[2px] uppercase text-[#C9A84C] font-cinzel">
              Calculate Payout <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          <Link to="/proverify" className="p-6 bg-[#161616] border border-[#C9A84C]/15 hover:border-[#C9A84C] transition-colors">
            <ShieldCheck className="w-5 h-5 text-[#C9A84C] mb-3" />
            <h3 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#F5EED8] mb-2">
              ProVerify Authentication
            </h3>
            <p className="text-xs text-[#C8BC98] font-light mb-3">
              Verify collectible provenance and boost buyer confidence with inspection reports.
            </p>
            <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[2px] uppercase text-[#C9A84C] font-cinzel">
              Explore ProVerify <ArrowRight className="w-3 h-3" />
            </span>
          </Link>

          <Link to="/token-gallery" className="p-6 bg-[#161616] border border-[#C9A84C]/15 hover:border-[#C9A84C] transition-colors">
            <Diamond className="w-5 h-5 text-[#C9A84C] mb-3" />
            <h3 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#F5EED8] mb-2">
              On-Chain Certificates
            </h3>
            <p className="text-xs text-[#C8BC98] font-light mb-3">
              Mint permanent Solana provenance records for high-value vaulted collectibles.
            </p>
            <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[2px] uppercase text-[#C9A84C] font-cinzel">
              View Token Gallery <ArrowRight className="w-3 h-3" />
            </span>
          </Link>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/appraisal"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-gradient-to-br from-[#C9A84C] to-[#8A6E2F] text-[#080808] font-cinzel text-[11px] tracking-[3px] uppercase font-bold hover:shadow-[0_0_40px_rgba(201,168,76,0.4)] transition-all"
          >
            <Sparkles className="w-4 h-4" />
            Get AI Appraisal
          </Link>
          <Link
            to="/sell"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[11px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 transition-all"
          >
            List an Item
          </Link>
        </div>
      </div>
    </div>
  )
}

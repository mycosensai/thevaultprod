import { Link } from 'react-router'
import { useEffect, useRef } from 'react'
import { trpc } from '@/providers/trpc'
import { COMMISSION_TIERS, COMMISSION_POLICY_SENTENCE } from '@/lib/commission-policy'
import { usePageMeta } from '@/hooks/usePageMeta'
import {
  Diamond, ArrowRight, Sparkles, Calculator, Compass, LayoutGrid,
  Gem, Coins, Landmark, Palette, Watch, Trophy, ChevronRight, Loader2
} from 'lucide-react'

function HeroSection() {
  return (
    <section className="relative min-h-[78vh] flex items-center justify-center overflow-hidden pt-24 pb-16">
      {/* Background */}
      <div className="absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_30%,rgba(201,168,76,0.06)_0%,transparent_70%)]" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_40%_40%_at_80%_70%,rgba(201,168,76,0.04)_0%,transparent_60%)]" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#080808] via-[#0a0800] to-[#080808]" />
      </div>

      <Particles />

      {/* Corner Ornaments */}
      <div className="absolute top-20 left-10 w-28 h-28 border border-[#C9A84C]/15 border-r-0 border-b-0 hidden lg:block" />
      <div className="absolute top-20 right-10 w-28 h-28 border border-[#C9A84C]/15 border-l-0 border-b-0 hidden lg:block" />
      <div className="absolute bottom-12 left-10 w-28 h-28 border border-[#C9A84C]/15 border-r-0 border-t-0 hidden lg:block" />
      <div className="absolute bottom-12 right-10 w-28 h-28 border border-[#C9A84C]/15 border-l-0 border-t-0 hidden lg:block" />

      {/* Content */}
      <div className="relative z-10 text-center px-4 max-w-4xl mx-auto">
        <div className="inline-flex items-center gap-3 px-5 py-2 border border-[#C9A84C]/25 mb-6 animate-fadeIn">
          <span className="w-1.5 h-1.5 bg-[#C9A84C] rounded-full animate-pulse" />
          <span className="text-[9px] tracking-[4px] uppercase text-[#C9A84C] font-medium">
            Est. 2024 &middot; Elite Collector Exchange &middot; AI-Powered
          </span>
        </div>

        <h1 className="font-cinzel text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-black tracking-[10px] sm:tracking-[12px] uppercase leading-[0.9] mb-3 animate-fadeInUp"
          style={{ animationDelay: '0.2s' }}>
          <span className="bg-gradient-to-b from-[#FFD97A] via-[#C9A84C] to-[#8A6E2F] bg-clip-text text-transparent">
            The Vault
          </span>
        </h1>

        <p className="font-cinzel text-xs sm:text-sm tracking-[8px] sm:tracking-[10px] text-[#C8BC98] uppercase mb-5 animate-fadeInUp"
          style={{ animationDelay: '0.4s' }}>
          Elite Collector Exchange
        </p>

        <div className="flex items-center justify-center gap-4 mb-8 animate-fadeInUp" style={{ animationDelay: '0.5s' }}>
          <div className="w-16 h-px bg-gradient-to-r from-transparent to-[#C9A84C]" />
          <Diamond className="w-2 h-2 text-[#C9A84C] rotate-45" />
          <div className="w-16 h-px bg-gradient-to-l from-transparent to-[#C9A84C]" />
        </div>

        <p className="font-cormorant italic text-lg sm:text-xl md:text-2xl text-[#F5EED8] leading-relaxed max-w-2xl mx-auto mb-10 animate-fadeInUp"
          style={{ animationDelay: '0.6s' }}>
          Have you ever wondered what a pawn shop experience would be like{' '}
          <span className="text-[#E8CB7A] not-italic font-medium">
            without getting completely screwed over on fees and commissions?
          </span>{' '}
          Welcome to the exchange that puts collectors first.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fadeInUp" style={{ animationDelay: '0.8s' }}>
          <Link
            to="/sell"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-gradient-to-br from-[#C9A84C] to-[#8A6E2F] text-[#080808] font-cinzel text-[11px] tracking-[3px] uppercase font-bold hover:shadow-[0_0_40px_rgba(201,168,76,0.4)] hover:-translate-y-0.5 transition-all duration-300"
          >
            Start Selling
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/browse"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[11px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 hover:shadow-[0_0_20px_rgba(201,168,76,0.15)] hover:-translate-y-0.5 transition-all duration-300"
          >
            Find Treasures
          </Link>
        </div>
      </div>
    </section>
  )
}

function Particles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number
    const resize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const particles = Array.from({ length: 40 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 1.5 + 0.5,
      speedY: -Math.random() * 0.3 - 0.1,
      opacity: Math.random() * 0.4 + 0.1,
    }))

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      particles.forEach((p) => {
        ctx.fillStyle = `rgba(201, 168, 76, ${p.opacity})`
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2)
        ctx.fill()
        p.y += p.speedY
        if (p.y < -10) {
          p.y = canvas.height + 10
          p.x = Math.random() * canvas.width
        }
      })
      animId = requestAnimationFrame(draw)
    }
    draw()

    return () => {
      cancelAnimationFrame(animId)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return <canvas ref={canvasRef} className="absolute inset-0 pointer-events-none" />
}

function MarqueeSection() {
  const items = [
    ...COMMISSION_TIERS.map((tier) => `${tier.rate}% Commission ${tier.range}`),
    'No Listing Fee',
    '48-Hour Payouts',
    'AI-Powered Buyer Matching',
    'Verified Collectors Only',
  ]
  const doubled = [...items, ...items]

  return (
    <div className="bg-[#C9A84C] py-3 overflow-hidden">
      <div className="flex whitespace-nowrap animate-[marquee_40s_linear_infinite]">
        {doubled.map((item, i) => (
          <span key={i} className="inline-flex items-center gap-4 px-8">
            <span className="font-cinzel text-[10px] font-bold tracking-[3px] text-[#080808] uppercase">
              {item}
            </span>
            <Diamond className="w-1.5 h-1.5 text-[#080808] rotate-45 flex-shrink-0" />
          </span>
        ))}
      </div>
    </div>
  )
}

function ExploreHubSection() {
  const destinations = [
    {
      path: '/commission',
      icon: <Calculator className="w-6 h-6" />,
      eyebrow: 'Transparent Pricing',
      title: 'Commission Calculator',
      desc: '15% under $1,000, 10% from $1,000 to $10,000, and 5% over $10,000. Zero listing fee and 48-hour payouts.',
      cta: 'Calculate Payout',
    },
    {
      path: '/how-it-works',
      icon: <Compass className="w-6 h-6" />,
      eyebrow: '4-Step Process',
      title: 'How The Vault Works',
      desc: 'See how AI appraisal, listing, collector matching, and verified checkout work from start to payout.',
      cta: 'See The Process',
    },
    {
      path: '/categories',
      icon: <LayoutGrid className="w-6 h-6" />,
      eyebrow: 'Curated Collections',
      title: 'Collector Categories',
      desc: 'Explore fine jewelry, luxury watches, rare coins, fine art, antiques, and authenticated memorabilia.',
      cta: 'Browse Categories',
    },
    {
      path: '/appraisal',
      icon: <Sparkles className="w-6 h-6" />,
      eyebrow: 'Instant Valuation',
      title: 'AI Appraisal & ProVerify',
      desc: 'Upload photos for an instant market estimate and verify provenance before you list or buy.',
      cta: 'Start Appraisal',
    },
  ]

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-[9px] tracking-[5px] uppercase text-[#C9A84C] font-medium mb-2">
            Explore The Exchange
          </p>
          <h2 className="font-cinzel text-2xl sm:text-3xl font-bold text-[#F5EED8] tracking-[4px]">
            Everything In Its Place
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {destinations.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group p-6 bg-[#161616] border border-[#C9A84C]/15 hover:border-[#C9A84C] hover:bg-[#1E1E1E] transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="text-[#C9A84C] mb-4">{item.icon}</div>
                <p className="text-[8px] tracking-[3px] uppercase text-[#8A6E2F] mb-1.5">{item.eyebrow}</p>
                <h3 className="font-cinzel text-xs font-semibold tracking-[2px] uppercase text-[#F5EED8] mb-2.5">
                  {item.title}
                </h3>
                <p className="text-xs leading-relaxed text-[#C8BC98] font-light mb-5">
                  {item.desc}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-[10px] tracking-[2px] uppercase text-[#C9A84C] font-cinzel font-semibold">
                {item.cta}
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

function FeaturedListingsPreview() {
  const { data: listings, isLoading } = trpc.listings.featured.useQuery()

  const badgeStyles: Record<string, string> = {
    verified: 'border-[#C9A84C] text-[#C9A84C] bg-[#C9A84C]/10',
    new: 'border-emerald-500 text-emerald-400 bg-emerald-500/10',
    hot: 'border-red-500 text-red-400 bg-red-500/10',
    offer: 'border-orange-500 text-orange-400 bg-orange-500/10',
  }

  const categoryIcons: Record<string, React.ReactNode> = {
    'Fine Jewelry': <Gem className="w-14 h-14" />,
    'Rare Coins': <Coins className="w-14 h-14" />,
    'Luxury Watches': <Watch className="w-14 h-14" />,
    'Fine Art': <Palette className="w-14 h-14" />,
    'Antiques': <Landmark className="w-14 h-14" />,
    'Sports Memorabilia': <Trophy className="w-14 h-14" />,
  }

  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 bg-[#0F0F0F] border-t border-[#C9A84C]/15">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[9px] tracking-[5px] uppercase text-[#C9A84C] font-medium mb-2">
              Currently Available
            </p>
            <h2 className="font-cinzel text-2xl sm:text-3xl font-bold text-[#F5EED8] tracking-[4px]">
              Featured in The Vault
            </h2>
          </div>
          <Link
            to="/browse"
            className="inline-flex items-center gap-2 text-[10px] tracking-[3px] uppercase text-[#C9A84C] font-cinzel font-semibold hover:text-[#E8CB7A] transition-colors"
          >
            View All Listings
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="w-8 h-8 text-[#C9A84C] animate-spin" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(listings || []).slice(0, 3).map((listing) => (
              <Link
                key={listing.id}
                to={`/listing/${listing.id}`}
                className="group bg-[#161616] border border-[#C9A84C]/15 overflow-hidden hover:border-[#C9A84C] hover:-translate-y-1 transition-all duration-300"
              >
                <div className="h-40 bg-[#1E1E1E] flex items-center justify-center relative border-b border-[#C9A84C]/15">
                  <div className="text-[#C9A84C]/30 group-hover:text-[#C9A84C]/50 transition-colors">
                    {categoryIcons[listing.category?.name || ''] || <Diamond className="w-14 h-14" />}
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#080808]/60" />
                  {listing.badge && listing.badge !== 'none' && (
                    <span className={`absolute top-3 right-3 px-2.5 py-1 text-[7px] tracking-[2px] uppercase border ${badgeStyles[listing.badge] || badgeStyles.verified}`}>
                      {listing.badge}
                    </span>
                  )}
                </div>

                <div className="p-5">
                  <p className="text-[8px] tracking-[3px] text-[#8A6E2F] uppercase mb-1.5">
                    {listing.category?.name || 'Collection'}
                  </p>
                  <h3 className="font-cinzel text-xs font-semibold tracking-[1px] text-[#F5EED8] mb-3 leading-relaxed line-clamp-2">
                    {listing.title}
                  </h3>
                  <div className="flex items-end justify-between pt-3 border-t border-[#C9A84C]/15">
                    <div>
                      <div className="font-cinzel text-lg font-bold text-[#C9A84C]">
                        ${Number(listing.price).toLocaleString('en-US')}
                      </div>
                      <div className="text-[8px] tracking-[1px] text-[#8A6E2F] mt-0.5">
                        Commission: {listing.commissionRate}%
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-[#C9A84C] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

function CTASection() {
  return (
    <section className="py-16 px-4 sm:px-6 lg:px-8 border-t border-[#C9A84C]/15 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(201,168,76,0.06),transparent)]" />
      <div className="max-w-3xl mx-auto text-center relative z-10">
        <h2 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-black tracking-[5px] mb-3">
          <span className="bg-gradient-to-b from-[#FFD97A] via-[#C9A84C] to-[#8A6E2F] bg-clip-text text-transparent">
            READY TO ENTER THE VAULT?
          </span>
        </h2>
        <p className="font-cormorant italic text-base sm:text-lg text-[#C8BC98] mb-8">
          Join collectors who keep what they earn.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/appraisal"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 bg-gradient-to-br from-[#C9A84C] to-[#8A6E2F] text-[#080808] font-cinzel text-[11px] tracking-[3px] uppercase font-bold hover:shadow-[0_0_40px_rgba(201,168,76,0.4)] hover:-translate-y-0.5 transition-all duration-300"
          >
            <Sparkles className="w-4 h-4" />
            Get AI Appraisal
          </Link>
          <Link
            to="/sell"
            className="inline-flex items-center justify-center gap-2 px-10 py-4 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[11px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 transition-all duration-300"
          >
            List an Item
          </Link>
        </div>
      </div>
    </section>
  )
}

export default function Home() {
  usePageMeta(
    'The Vault DFW | Collector Marketplace',
    `The Vault DFW is a collector marketplace. ${COMMISSION_POLICY_SENTENCE} No listing fee.`,
  )

  return (
    <div>
      <HeroSection />
      <MarqueeSection />
      <ExploreHubSection />
      <FeaturedListingsPreview />
      <CTASection />
    </div>
  )
}

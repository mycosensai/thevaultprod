import { Link } from 'react-router'
import { trpc } from '@/providers/trpc'
import {
  Diamond, Gem, Coins, Landmark, Palette, Watch, Trophy, BookOpen,
  ArrowRight, Loader2
} from 'lucide-react'
import { usePageMeta } from '@/hooks/usePageMeta'

const iconMap: Record<string, React.ReactNode> = {
  diamond: <Gem className="w-10 h-10" />,
  coins: <Coins className="w-10 h-10" />,
  landmark: <Landmark className="w-10 h-10" />,
  palette: <Palette className="w-10 h-10" />,
  watch: <Watch className="w-10 h-10" />,
  trophy: <Trophy className="w-10 h-10" />,
  gem: <Diamond className="w-10 h-10" />,
  'book-open': <BookOpen className="w-10 h-10" />,
}

export default function Categories() {
  usePageMeta(
    'Collector Categories | The Vault DFW',
    'Browse rare collectibles by category: fine jewelry, rare coins, luxury watches, fine art, antiques, and memorabilia.',
  )

  const { data: categories, isLoading } = trpc.categories.list.useQuery()

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <p className="text-[9px] tracking-[5px] uppercase text-[#C9A84C] font-medium mb-3">
            Curated Collections
          </p>
          <h1 className="font-cinzel text-2xl sm:text-3xl md:text-4xl font-bold text-[#F5EED8] tracking-[4px]">
            Collector Categories
          </h1>
          <div className="flex items-center justify-center gap-3 mt-4 mb-4">
            <div className="w-12 h-px bg-gradient-to-r from-transparent to-[#C9A84C]" />
            <Diamond className="w-1.5 h-1.5 text-[#C9A84C] rotate-45" />
            <div className="w-12 h-px bg-gradient-to-l from-transparent to-[#C9A84C]" />
          </div>
          <p className="font-cormorant italic text-base sm:text-lg text-[#C8BC98] max-w-xl mx-auto">
            Select a category to explore verified listings across The Vault.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="w-8 h-8 text-[#C9A84C] animate-spin" />
          </div>
        ) : !categories || categories.length === 0 ? (
          <div className="bg-[#161616] border border-[#C9A84C]/15 p-12 text-center">
            <Diamond className="w-10 h-10 text-[#C9A84C]/30 mx-auto mb-4" />
            <p className="text-sm text-[#C8BC98] mb-6">Browse all active listings in the marketplace.</p>
            <Link
              to="/browse"
              className="inline-flex items-center gap-2 px-8 py-3 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[10px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 transition-all"
            >
              Browse Marketplace
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 mb-12">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                to={`/browse?category=${cat.slug}`}
                className="group relative h-48 sm:h-56 bg-[#161616] border border-[#C9A84C]/15 flex flex-col items-center justify-center p-6 hover:border-[#C9A84C] transition-all duration-300"
              >
                <div className="absolute inset-0 bg-gradient-to-b from-transparent to-[#C9A84C]/8 opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="text-[#C9A84C] mb-4 group-hover:scale-110 group-hover:-translate-y-1 transition-transform relative z-10">
                  {iconMap[cat.icon || ''] || <Gem className="w-10 h-10" />}
                </div>
                <h2 className="font-cinzel text-[10px] sm:text-xs font-semibold tracking-[3px] text-[#C9A84C] uppercase text-center mb-2 relative z-10">
                  {cat.name}
                </h2>
                <p className="text-[10px] text-[#C8BC98] tracking-[1px] relative z-10">
                  {cat.listingCount?.toLocaleString()} listings
                </p>
              </Link>
            ))}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            to="/browse"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 border border-[#C9A84C] text-[#C9A84C] font-cinzel text-[10px] tracking-[3px] uppercase font-semibold hover:bg-[#C9A84C]/8 transition-all"
          >
            View All Listings
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/sell"
            className="inline-flex items-center justify-center gap-2 px-8 py-3.5 bg-gradient-to-br from-[#C9A84C] to-[#8A6E2F] text-[#080808] font-cinzel text-[10px] tracking-[3px] uppercase font-bold hover:shadow-[0_0_30px_rgba(201,168,76,0.35)] transition-all"
          >
            List an Item
          </Link>
        </div>
      </div>
    </div>
  )
}

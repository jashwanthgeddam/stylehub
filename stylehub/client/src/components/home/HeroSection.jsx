import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const HeroSection = () => (
  <section className="relative w-full min-h-[78vh] lg:min-h-[84vh] bg-obsidian overflow-hidden flex items-center">
    <img
      src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=85"
      alt="STYLEHUB luxury fashion editorial banner"
      className="absolute inset-0 w-full h-full object-cover object-center opacity-70 animate-zoom-slow"
    />
    <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent" />

    <div className="container-editorial relative z-10 py-20">
      <div className="max-w-2xl space-y-6 animate-fade-in">
        <p className="text-[11px] sm:text-xs font-medium uppercase tracking-[0.35em] text-beige-200">
          Autumn / Winter &bull; Curated Essentials
        </p>
        <h1 className="font-serif text-4xl sm:text-6xl lg:text-7xl font-medium text-white leading-[1.06] tracking-tight">
          DISCOVER YOUR STYLE
        </h1>
        <p className="text-base sm:text-lg text-beige-100/90 font-light max-w-lg leading-relaxed">
          Redefine your wardrobe with the latest fashion trends.
        </p>
        <div className="flex flex-wrap items-center gap-4 pt-3">
          <Link to="/products" className="btn-beige px-8 py-4 text-xs">
            Shop Now <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/products?newArrival=true"
            className="inline-flex items-center justify-center gap-2 border border-white/70 text-white px-8 py-4 text-xs font-medium uppercase tracking-[0.18em] transition-all duration-300 hover:bg-white hover:text-obsidian"
          >
            New Arrivals
          </Link>
        </div>
      </div>
    </div>

    {/* Bottom Editorial Scroll Cue */}
    <div className="hidden sm:flex absolute bottom-7 right-10 items-center gap-3 text-white/70 text-[10px] uppercase tracking-[0.25em]">
      <span className="w-10 h-px bg-white/50" />
      Men &bull; Women &bull; Kids
    </div>
  </section>
);

export default HeroSection;

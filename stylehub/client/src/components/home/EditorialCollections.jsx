import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

const COLLECTIONS = [
  {
    key: 'men',
    title: "Men's Collection",
    subtitle: 'Tailored silhouettes, heavyweight cottons & modern heritage.',
    image: 'https://images.unsplash.com/photo-1617137968427-85924c800a22?auto=format&fit=crop&w=900&q=80',
    to: '/products?gender=men',
    tags: ['Shirts', 'Hoodies', 'Jackets', 'Traditional'],
  },
  {
    key: 'women',
    title: "Women's Collection",
    subtitle: 'Fluid silks, sculpted dresses, handloom sarees & city tailoring.',
    image: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80',
    to: '/products?gender=women',
    tags: ['Dresses', 'Kurtis', 'Sarees', 'Western'],
  },
  {
    key: 'kids',
    title: "Kids' Collection",
    subtitle: 'Organic cotton essentials and playful sets built for comfort.',
    image: 'https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?auto=format&fit=crop&w=900&q=80',
    to: '/products?gender=kids',
    tags: ['Boys', 'Girls', 'Dresses', 'Sets'],
  },
];

const EditorialCollections = () => (
  <section className="container-editorial py-16 sm:py-24">
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
      <div>
        <p className="section-eyebrow">Curated Departments</p>
        <h2 className="section-title">Shop by Collection</h2>
      </div>
      <Link
        to="/products"
        className="text-xs uppercase tracking-[0.2em] text-obsidian border-b border-obsidian pb-1 hover:text-beige-700 hover:border-beige-700 transition-colors self-start"
      >
        View Full Catalog
      </Link>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {COLLECTIONS.map((col) => (
        <Link
          key={col.key}
          to={col.to}
          className="group relative aspect-[3/4] overflow-hidden bg-beige-100 flex items-end"
        >
          <img
            src={col.image}
            alt={col.title}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <div className="relative z-10 p-7 w-full text-white">
            <div className="flex flex-wrap gap-1.5 mb-3">
              {col.tags.map((t) => (
                <span
                  key={t}
                  className="text-[10px] uppercase tracking-[0.14em] px-2 py-0.5 bg-white/15 backdrop-blur-sm border border-white/25"
                >
                  {t}
                </span>
              ))}
            </div>
            <div className="flex items-end justify-between gap-3">
              <div>
                <h3 className="font-serif text-2xl sm:text-3xl font-medium mb-1">{col.title}</h3>
                <p className="text-xs text-beige-100/90 leading-relaxed max-w-xs">{col.subtitle}</p>
              </div>
              <span className="w-10 h-10 rounded-full bg-white text-obsidian flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:rotate-45">
                <ArrowUpRight className="w-4 h-4" />
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  </section>
);

export default EditorialCollections;

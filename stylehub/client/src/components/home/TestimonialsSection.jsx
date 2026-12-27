import RatingStars from '../product/RatingStars.jsx';

const TESTIMONIALS = [
  {
    name: 'Meera Krishnan',
    city: 'Bengaluru',
    quote:
      'Every piece feels thoughtfully constructed—the tissue organza saree arrived draped in tissue paper and surpassed my expectations in person.',
    item: 'Handloom Tissue Organza Saree',
    rating: 5,
  },
  {
    name: 'Rohan Malhotra',
    city: 'New Delhi',
    quote:
      'Finally a minimalist Indian fashion label with heavyweight cotton tees and tailored trousers that actually hold their shape after washes.',
    item: 'Heavyweight Supima Crew T-Shirt',
    rating: 5,
  },
  {
    name: 'Priya Nair',
    city: 'Mumbai',
    quote:
      'The double-breasted beige blazer set is my go-to for client meetings. Checkout was seamless and delivery reached Bandra in three days.',
    item: 'Double-Breasted Tailored Blazer Set',
    rating: 5,
  },
];

const TestimonialsSection = () => (
  <section className="container-editorial py-16 sm:py-24">
    <div className="text-center max-w-xl mx-auto mb-12">
      <p className="section-eyebrow">Community Voices</p>
      <h2 className="section-title">What Our Customers Say</h2>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {TESTIMONIALS.map((t) => (
        <figure
          key={t.name}
          className="bg-ivory border border-beige-200 p-8 flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <RatingStars rating={t.rating} />
            <blockquote className="font-serif text-lg leading-relaxed text-obsidian italic">
              &ldquo;{t.quote}&rdquo;
            </blockquote>
          </div>
          <figcaption className="pt-4 border-t border-beige-200 flex items-end justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-obsidian">{t.name}</p>
              <p className="text-xs text-neutral-500">{t.city}</p>
            </div>
            <span className="text-[10px] uppercase tracking-[0.14em] text-beige-700 text-right max-w-[140px]">
              Verified: {t.item}
            </span>
          </figcaption>
        </figure>
      ))}
    </div>
  </section>
);

export default TestimonialsSection;

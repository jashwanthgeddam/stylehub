import { Link } from 'react-router-dom';
import Breadcrumb from '../../components/common/Breadcrumb.jsx';

const AboutPage = () => (
  <div className="page-transition">
    <div className="container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'About Us' }]} />
    </div>

    <section className="bg-ivory border-y border-beige-200 py-16 sm:py-24">
      <div className="container-editorial grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-6">
          <p className="section-eyebrow">Our Story</p>
          <h1 className="font-serif text-4xl sm:text-5xl text-obsidian leading-tight">
            Timeless Silhouettes, Thoughtfully Crafted.
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            Founded on the belief that everyday dressing should feel effortless and enduring,
            STYLEHUB brings together minimalist architectural cuts, natural breathable fabrics, and
            a refined palette of white, black, and warm neutrals.
          </p>
          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
            From heavyweight Supima essentials and European flax linen to handloom tissue organza
            sarees and organic kids&apos; wear, every garment in our collection is curated for
            lasting comfort and quiet confidence.
          </p>
          <Link to="/products" className="btn-primary">
            Explore Our Collections
          </Link>
        </div>
        <div className="aspect-[4/5] bg-beige-100 overflow-hidden">
          <img
            src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=1000&q=80"
            alt="STYLEHUB boutique interior"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </section>

    <section className="container-editorial py-16 sm:py-24 grid grid-cols-1 md:grid-cols-3 gap-8">
      {[
        {
          title: 'Natural Fabrics',
          desc: 'We prioritize Supima cotton, flax linen, Chanderi blends, and GOTS-certified organic cottons designed to breathe and age gracefully.',
        },
        {
          title: 'Modern Craft',
          desc: 'Each piece merges contemporary global tailoring with heritage Indian artistry across menswear, womenswear, and kids’ collections.',
        },
        {
          title: 'Responsible Pace',
          desc: 'Small-batch production runs minimize excess inventory while ensuring rigorous quality checks on every seam and button.',
        },
      ].map((pillar) => (
        <div key={pillar.title} className="border-t-2 border-obsidian pt-6 space-y-3">
          <h3 className="font-serif text-2xl text-obsidian">{pillar.title}</h3>
          <p className="text-sm text-neutral-600 leading-relaxed">{pillar.desc}</p>
        </div>
      ))}
    </section>
  </div>
);

export default AboutPage;

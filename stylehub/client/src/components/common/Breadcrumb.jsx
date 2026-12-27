import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

const Breadcrumb = ({ items = [] }) => (
  <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
    <Link to="/" className="hover:text-obsidian transition-colors">
      Home
    </Link>
    {items.map((item, idx) => (
      <span key={idx} className="inline-flex items-center gap-1.5">
        <ChevronRight className="w-3.5 h-3.5 text-neutral-300" />
        {item.to ? (
          <Link to={item.to} className="hover:text-obsidian transition-colors capitalize">
            {item.label}
          </Link>
        ) : (
          <span className="text-obsidian font-medium capitalize line-clamp-1">{item.label}</span>
        )}
      </span>
    ))}
  </nav>
);

export default Breadcrumb;

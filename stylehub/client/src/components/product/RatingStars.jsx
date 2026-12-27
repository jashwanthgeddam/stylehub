import { Star } from 'lucide-react';

const RatingStars = ({ rating = 0, count, size = 'sm', showValue = false }) => {
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  const rounded = Math.round(Number(rating) * 2) / 2;

  return (
    <div className="inline-flex items-center gap-1.5">
      <div className="flex items-center gap-0.5" aria-label={`Rated ${rating} out of 5`}>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${iconSize} ${
              star <= Math.round(rounded)
                ? 'fill-obsidian text-obsidian'
                : 'fill-beige-100 text-beige-300'
            }`}
            strokeWidth={1.5}
          />
        ))}
      </div>
      {showValue && (
        <span className="text-xs font-medium text-obsidian">{Number(rating).toFixed(1)}</span>
      )}
      {typeof count === 'number' && (
        <span className="text-[11px] text-neutral-500">({count})</span>
      )}
    </div>
  );
};

export default RatingStars;

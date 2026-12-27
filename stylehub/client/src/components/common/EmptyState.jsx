import { Link } from 'react-router-dom';

const EmptyState = ({ icon: Icon, title, description, actionLabel, actionTo, onAction }) => (
  <div className="flex flex-col items-center justify-center text-center py-20 px-4 bg-ivory border border-beige-200/70">
    {Icon && (
      <div className="w-14 h-14 rounded-full bg-white border border-beige-200 flex items-center justify-center mb-5">
        <Icon className="w-6 h-6 text-obsidian" strokeWidth={1.5} />
      </div>
    )}
    <h3 className="font-serif text-2xl text-obsidian mb-2">{title}</h3>
    {description && <p className="text-sm text-neutral-500 max-w-md mb-7">{description}</p>}
    {actionLabel && actionTo && (
      <Link to={actionTo} className="btn-primary">
        {actionLabel}
      </Link>
    )}
    {actionLabel && onAction && (
      <button type="button" onClick={onAction} className="btn-primary">
        {actionLabel}
      </button>
    )}
  </div>
);

export default EmptyState;

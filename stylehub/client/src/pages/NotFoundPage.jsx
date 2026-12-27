import { Link } from 'react-router-dom';

const NotFoundPage = () => (
  <div className="container-editorial py-24 sm:py-32 text-center space-y-5">
    <p className="font-serif text-7xl sm:text-8xl text-beige-300">404</p>
    <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">Page Not Found</h1>
    <p className="text-sm text-neutral-500 max-w-md mx-auto">
      The page you are looking for might have been moved or no longer exists.
    </p>
    <div className="pt-3">
      <Link to="/" className="btn-primary">
        Return to Home
      </Link>
    </div>
  </div>
);

export default NotFoundPage;

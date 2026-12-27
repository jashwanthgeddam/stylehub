import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

const NewsletterSection = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/contact/newsletter', { email: email.trim() });
      toast.success(data.message);
      setEmail('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-ivory border-t border-beige-200 py-16 sm:py-24">
      <div className="container-editorial max-w-2xl text-center">
        <p className="section-eyebrow">Private Access</p>
        <h2 className="section-title mb-3">Subscribe to STYLEHUB</h2>
        <p className="text-sm text-neutral-600 mb-8 leading-relaxed">
          Receive early access to seasonal lookbooks, limited-edition drops, and subscriber-only
          offers straight to your inbox.
        </p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 max-w-lg mx-auto">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Enter your email address"
            className="input-field flex-1"
            aria-label="Email address for newsletter"
          />
          <button type="submit" disabled={loading} className="btn-primary whitespace-nowrap">
            {loading ? 'Joining...' : 'Subscribe'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
};

export default NewsletterSection;

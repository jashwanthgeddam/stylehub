import { useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

const ForgotPasswordPage = () => {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [devLink, setDevLink] = useState('');
  const [sent, setSent] = useState(false);
  const { toast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (data.resetToken) {
        setDevLink(`/reset-password/${data.resetToken}`);
      }
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-transition min-h-[70vh] flex items-center justify-center bg-ivory px-4 py-14">
      <div className="w-full max-w-md bg-white border border-beige-200 p-8 sm:p-10 space-y-6">
        <div className="text-center">
          <p className="section-eyebrow">Account Recovery</p>
          <h1 className="font-serif text-3xl text-obsidian">Forgot Password</h1>
          <p className="text-sm text-neutral-500 mt-1.5">
            Enter your registered email to receive a secure password reset link.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="label-editorial">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input-field"
              placeholder="you@example.com"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3.5">
            {loading ? 'Sending...' : 'Send Reset Link'}
          </button>
        </form>

        {sent && devLink && (
          <div className="bg-beige-50 border border-beige-200 p-4 text-xs space-y-2">
            <p className="font-semibold text-obsidian">Development Reset Link:</p>
            <Link to={devLink} className="text-obsidian underline break-all">
              {devLink}
            </Link>
          </div>
        )}

        <p className="text-sm text-center text-neutral-600">
          Remembered your password?{' '}
          <Link to="/login" className="font-semibold text-obsidian underline underline-offset-4">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;

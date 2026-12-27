import { useState } from 'react';
import { Mail, Phone, MapPin, Clock } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import Breadcrumb from '../../components/common/Breadcrumb.jsx';

const ContactPage = () => {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    try {
      const { data } = await api.post('/contact/contact', form);
      toast.success(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'Contact Us' }]} />

      <div className="max-w-xl py-6 mb-10 border-b border-beige-200">
        <p className="section-eyebrow">Client Concierge</p>
        <h1 className="font-serif text-3xl sm:text-5xl text-obsidian mb-2">Contact Us</h1>
        <p className="text-sm text-neutral-600">
          Questions about sizing, styling, orders, or collaborations? Our team is here to assist.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5 space-y-6">
          {[
            { icon: Mail, label: 'Email', value: 'support@stylehub.example' },
            { icon: Phone, label: 'Phone', value: '+91 98765 43210' },
            { icon: MapPin, label: 'Flagship Studio', value: '42 Linking Road, Bandra West, Mumbai 400050' },
            { icon: Clock, label: 'Hours', value: 'Monday – Saturday, 10:00 AM – 7:00 PM IST' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="flex items-start gap-4 p-5 bg-ivory border border-beige-200">
              <Icon className="w-5 h-5 text-obsidian shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="label-editorial mb-1">{label}</p>
                <p className="text-sm text-obsidian">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 bg-white border border-beige-200 p-6 sm:p-10 space-y-5"
        >
          <h2 className="font-serif text-2xl text-obsidian mb-2">Send a Message</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-editorial">Full Name *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                className="input-field"
              />
            </div>
            <div>
              <label className="label-editorial">Email Address *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="input-field"
              />
            </div>
          </div>
          <div>
            <label className="label-editorial">Subject</label>
            <input
              type="text"
              maxLength={120}
              value={form.subject}
              onChange={(e) => setForm((f) => ({ ...f, subject: e.target.value }))}
              className="input-field"
              placeholder="Order inquiry, sizing help, etc."
            />
          </div>
          <div>
            <label className="label-editorial">Message *</label>
            <textarea
              rows={5}
              required
              minLength={10}
              maxLength={5000}
              value={form.message}
              onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
              className="input-field"
              placeholder="Tell us how we can help..."
            />
          </div>
          <button type="submit" disabled={sending} className="btn-primary py-3.5 px-8">
            {sending ? 'Sending...' : 'Send Message'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ContactPage;

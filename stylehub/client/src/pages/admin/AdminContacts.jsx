import { useCallback, useEffect, useState } from 'react';
import { Mail } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';
import { formatDate } from '../../utils/format.js';
import EmptyState from '../../components/common/EmptyState.jsx';
import Spinner from '../../components/common/Spinner.jsx';

const MESSAGE_STATUSES = ['New', 'In Progress', 'Resolved'];

const AdminContacts = () => {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('messages');
  const [messages, setMessages] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [messageResponse, subscriberResponse] = await Promise.all([
        api.get('/admin/contact-messages'),
        api.get('/admin/newsletter-subscribers'),
      ]);
      setMessages(messageResponse.data.messages || []);
      setSubscribers(subscriberResponse.data.subscribers || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateStatus = async (messageId, status) => {
    try {
      const { data } = await api.put(`/admin/contact-messages/${messageId}/status`, {
        status,
      });
      setMessages((current) =>
        current.map((message) =>
          message._id === messageId ? data.contactMessage : message
        )
      );
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6 page-transition">
      <div>
        <p className="section-eyebrow">Customer Relations</p>
        <h1 className="font-serif text-3xl text-obsidian">Contact &amp; Newsletter</h1>
      </div>

      <div className="flex gap-2 border-b border-beige-200">
        {[
          { id: 'messages', label: `Messages (${messages.length})` },
          { id: 'subscribers', label: `Subscribers (${subscribers.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-3 text-xs uppercase tracking-[0.14em] border-b-2 ${
              activeTab === tab.id
                ? 'border-obsidian text-obsidian font-semibold'
                : 'border-transparent text-neutral-500 hover:text-obsidian'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading customer messages..." />
      ) : activeTab === 'messages' ? (
        messages.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="No messages yet"
            description="New contact form submissions will appear here."
          />
        ) : (
          <div className="space-y-4">
            {messages.map((message) => (
              <article
                key={message._id}
                className="bg-white border border-beige-200 p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <h2 className="font-medium text-obsidian">
                      {message.subject || 'No subject'}
                    </h2>
                    <p className="text-sm text-neutral-600">
                      {message.name} ·{' '}
                      <a className="underline" href={`mailto:${message.email}`}>
                        {message.email}
                      </a>
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <time className="text-xs text-neutral-500">
                      {formatDate(message.createdAt)}
                    </time>
                    <select
                      aria-label={`Status for message from ${message.name}`}
                      value={message.status}
                      onChange={(event) => updateStatus(message._id, event.target.value)}
                      className="input-field py-2 text-xs w-auto"
                    >
                      {MESSAGE_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-sm text-neutral-700 whitespace-pre-wrap break-words">
                  {message.message}
                </p>
              </article>
            ))}
          </div>
        )
      ) : subscribers.length === 0 ? (
        <EmptyState
          icon={Mail}
          title="No subscribers yet"
          description="Newsletter signups will appear here."
        />
      ) : (
        <div className="bg-white border border-beige-200 overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[500px]">
            <thead className="bg-ivory border-b border-beige-200 text-[10px] uppercase tracking-[0.16em] text-neutral-500">
              <tr>
                <th className="py-3 px-5">Email</th>
                <th className="py-3 px-5">Subscribed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-beige-100">
              {subscribers.map((subscriber) => (
                <tr key={subscriber._id}>
                  <td className="py-3.5 px-5">{subscriber.email}</td>
                  <td className="py-3.5 px-5 text-neutral-500">
                    {formatDate(subscriber.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default AdminContacts;

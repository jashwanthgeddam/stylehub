import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Lock, Package, Heart, LogOut } from 'lucide-react';
import api, { getErrorMessage } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import Breadcrumb from '../components/common/Breadcrumb.jsx';

const ProfilePage = () => {
  const { user, updateUserLocal, logout } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('profile');
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    addressLine: user?.addresses?.[0]?.addressLine || '',
    city: user?.addresses?.[0]?.city || '',
    state: user?.addresses?.[0]?.state || '',
    pinCode: user?.addresses?.[0]?.pinCode || '',
  });
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const addresses = profile.addressLine
        ? [
            {
              fullName: profile.name,
              phone: profile.phone,
              addressLine: profile.addressLine,
              city: profile.city,
              state: profile.state,
              pinCode: profile.pinCode,
              isDefault: true,
            },
          ]
        : [];
      const { data } = await api.put('/auth/profile', {
        name: profile.name,
        phone: profile.phone,
        addresses,
      });
      updateUserLocal(data.user);
      toast.success(data.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 6) {
      toast.error('New password must be at least 6 characters.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setSaving(true);
    try {
      const { data } = await api.put('/auth/change-password', {
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      toast.success(data.message);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page-transition container-editorial py-10 sm:py-14">
      <Breadcrumb items={[{ label: 'My Profile' }]} />

      <div className="border-b border-beige-200 py-6 mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl sm:text-4xl text-obsidian">My Account</h1>
          <p className="text-sm text-neutral-500 mt-1">{user?.email}</p>
        </div>
        <button type="button" onClick={logout} className="btn-outline py-2.5 px-5">
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Sidebar */}
        <aside className="lg:col-span-3 space-y-2">
          <button
            type="button"
            onClick={() => setTab('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm border text-left transition-colors ${
              tab === 'profile'
                ? 'bg-obsidian text-white border-obsidian'
                : 'bg-white border-beige-200 text-obsidian hover:bg-ivory'
            }`}
          >
            <User className="w-4 h-4" /> Edit Profile &amp; Address
          </button>
          <button
            type="button"
            onClick={() => setTab('password')}
            className={`w-full flex items-center gap-3 px-4 py-3 text-sm border text-left transition-colors ${
              tab === 'password'
                ? 'bg-obsidian text-white border-obsidian'
                : 'bg-white border-beige-200 text-obsidian hover:bg-ivory'
            }`}
          >
            <Lock className="w-4 h-4" /> Change Password
          </button>
          <Link
            to="/orders"
            className="w-full flex items-center gap-3 px-4 py-3 text-sm border border-beige-200 bg-white text-obsidian hover:bg-ivory"
          >
            <Package className="w-4 h-4" /> Order History
          </Link>
          <Link
            to="/wishlist"
            className="w-full flex items-center gap-3 px-4 py-3 text-sm border border-beige-200 bg-white text-obsidian hover:bg-ivory"
          >
            <Heart className="w-4 h-4" /> Saved Wishlist
          </Link>
        </aside>

        {/* Content */}
        <div className="lg:col-span-9">
          {tab === 'profile' ? (
            <form
              onSubmit={handleSaveProfile}
              className="bg-ivory border border-beige-200 p-6 sm:p-8 space-y-6"
            >
              <h2 className="font-serif text-2xl text-obsidian">Personal Information</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label-editorial">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profile.name}
                    onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-editorial">Phone Number</label>
                  <input
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-editorial">Default Shipping Address</label>
                  <textarea
                    rows={2}
                    value={profile.addressLine}
                    onChange={(e) => setProfile((p) => ({ ...p, addressLine: e.target.value }))}
                    className="input-field"
                    placeholder="Street address, apartment, landmark"
                  />
                </div>
                <div>
                  <label className="label-editorial">City</label>
                  <input
                    type="text"
                    value={profile.city}
                    onChange={(e) => setProfile((p) => ({ ...p, city: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-editorial">State</label>
                  <input
                    type="text"
                    value={profile.state}
                    onChange={(e) => setProfile((p) => ({ ...p, state: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-editorial">PIN Code</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={profile.pinCode}
                    onChange={(e) =>
                      setProfile((p) => ({ ...p, pinCode: e.target.value.replace(/\D/g, '') }))
                    }
                    className="input-field"
                  />
                </div>
              </div>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleChangePassword}
              className="bg-ivory border border-beige-200 p-6 sm:p-8 space-y-5 max-w-xl"
            >
              <h2 className="font-serif text-2xl text-obsidian">Change Password</h2>
              <div>
                <label className="label-editorial">Current Password</label>
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) =>
                    setPwForm((f) => ({ ...f, currentPassword: e.target.value }))
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-editorial">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))}
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-editorial">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={pwForm.confirmPassword}
                  onChange={(e) =>
                    setPwForm((f) => ({ ...f, confirmPassword: e.target.value }))
                  }
                  className="input-field"
                />
              </div>
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;

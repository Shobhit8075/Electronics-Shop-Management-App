import { useState } from 'react';
import { LockKeyhole, Save, UserRound } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import { Spinner } from '../components/LoadingState';

const emptyPassword = { currentPassword: '', newPassword: '', confirmPassword: '' };

const Profile = ({ user, onUpdated }) => {
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    upiId: user.upiId || '',
    upiHandle: user.upiHandle || '',
    address: user.address || '',
  });
  const [password, setPassword] = useState(emptyPassword);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const updateForm = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    setError('');
    setSuccess('');
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.patch('/auth/profile', form);
      onUpdated(data.user);
      setSuccess('Profile saved successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Profile could not be saved.');
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setSavingPassword(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.patch('/auth/password', password);
      localStorage.setItem('chaurasia_electronics_token', data.token);
      setPassword(emptyPassword);
      setSuccess(data.message);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Password could not be changed.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="profile-layout">
      {error && <p className="form-error profile-message" role="alert">{error}</p>}
      {success && <p className="form-success profile-message" role="status">{success}</p>}

      <Panel title="Shop owner details" subtitle="Update your contact details and payment QR destination">
        <form className="panel-body profile-form" onSubmit={saveProfile}>
          <div className="field-grid">
            <div className="form-field">
              <label htmlFor="profile-name">Your name</label>
              <input id="profile-name" name="name" autoComplete="name" value={form.name} onChange={updateForm} required minLength="2" maxLength="100" />
            </div>
            <div className="form-field">
              <label htmlFor="profile-email">Email address</label>
              <input id="profile-email" name="email" type="email" autoComplete="email" value={form.email} onChange={updateForm} required />
            </div>
            <div className="form-field">
              <label htmlFor="profile-phone">Phone number</label>
              <input id="profile-phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={updateForm} placeholder="e.g. 98765 43210" />
            </div>
            <div className="form-field">
              <label htmlFor="profile-upi">UPI ID</label>
              <input id="profile-upi" name="upiId" autoComplete="off" value={form.upiId} onChange={updateForm} placeholder="name@bank" />
            </div>
            <div className="form-field">
              <label htmlFor="profile-upi-handle">UPI handle for phone QR</label>
              <div className="input-suffix">
                <span>{form.phone.replace(/\D/g, '').slice(-10) || 'phone'}</span>
                <span>@</span>
                <input id="profile-upi-handle" name="upiHandle" value={form.upiHandle} onChange={updateForm} placeholder="ybl" aria-describedby="profile-upi-hint" />
              </div>
              <small id="profile-upi-hint" className="field-hint">Enter only the handle, without @, for example ybl or okaxis.</small>
            </div>
            <div className="form-field full-width">
              <label htmlFor="profile-address">Shop address</label>
              <textarea id="profile-address" name="address" autoComplete="street-address" value={form.address} onChange={updateForm} rows="3" maxLength="500" />
            </div>
          </div>
          <div className="profile-actions">
            <span className="profile-note"><UserRound size={15} /> Used on your shop profile and invoice.</span>
            <button type="submit" className="button button-primary" disabled={savingProfile} aria-busy={savingProfile}>
              {savingProfile ? <><Spinner /> Saving...</> : <><Save size={15} /> Save profile</>}
            </button>
          </div>
        </form>
      </Panel>

      <Panel title="Change password" subtitle="Confirm your current password before choosing a new one">
        <form className="panel-body profile-form" onSubmit={changePassword}>
          <div className="form-field">
            <label htmlFor="current-password">Current password</label>
            <input id="current-password" type="password" autoComplete="current-password" value={password.currentPassword} onChange={(event) => setPassword((current) => ({ ...current, currentPassword: event.target.value }))} required />
          </div>
          <div className="form-field">
            <label htmlFor="new-password">New password</label>
            <input id="new-password" type="password" autoComplete="new-password" value={password.newPassword} onChange={(event) => setPassword((current) => ({ ...current, newPassword: event.target.value }))} required minLength="8" />
          </div>
          <div className="form-field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <input id="confirm-password" type="password" autoComplete="new-password" value={password.confirmPassword} onChange={(event) => setPassword((current) => ({ ...current, confirmPassword: event.target.value }))} required minLength="8" />
          </div>
          <div className="profile-actions">
            <span className="profile-note"><LockKeyhole size={15} /> At least 8 characters. Other sessions will be signed out.</span>
            <button type="submit" className="button button-primary" disabled={savingPassword} aria-busy={savingPassword}>
              {savingPassword ? <><Spinner /> Updating...</> : <><LockKeyhole size={15} /> Change password</>}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
};

export default Profile;

import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import { Spinner } from '../components/LoadingState';

const emptyContact = { name: '', phone: '', email: '', address: '' };

const ContactForm = ({ kind, onBack, onSaved }) => {
  const isCustomer = kind === 'customers';
  const label = isCustomer ? 'Customer' : 'Supplier';
  const endpoint = isCustomer ? '/customers' : '/suppliers';
  const [form, setForm] = useState(emptyContact);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      await api.post(endpoint, form);
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || `${label} could not be saved.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title={`Add ${label.toLowerCase()}`}
      subtitle="Save contact details for future transactions."
      action={<button type="button" className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button>}
    >
      <form className="panel-body field-grid form-page" onSubmit={submit}>
        {error && <p className="form-error full-width" role="alert">{error}</p>}
        <div className="form-field"><label htmlFor="contact-name">Name</label><input id="contact-name" name="name" required maxLength={120} value={form.name} onChange={updateField} placeholder={`${label} name`} /></div>
        <div className="form-field"><label htmlFor="contact-phone">Phone</label><input id="contact-phone" name="phone" type="tel" required={isCustomer} maxLength={20} value={form.phone} onChange={updateField} placeholder="Mobile number" /></div>
        <div className="form-field full-width"><label htmlFor="contact-email">Email (optional)</label><input id="contact-email" name="email" type="email" maxLength={160} value={form.email} onChange={updateField} placeholder="name@example.com" /></div>
        <div className="form-field full-width"><label htmlFor="contact-address">Address (optional)</label><textarea id="contact-address" name="address" maxLength={300} value={form.address} onChange={updateField} placeholder="Street, city" /></div>
        <div className="form-actions full-width">
          <button type="button" className="button button-secondary" onClick={onBack}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving} aria-busy={saving}>
            {saving ? <><Spinner /> Saving...</> : <><Save size={15} /> Save {label.toLowerCase()}</>}
          </button>
        </div>
      </form>
    </Panel>
  );
};

export default ContactForm;

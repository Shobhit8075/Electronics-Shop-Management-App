import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import { Spinner } from '../components/LoadingState';

const today = new Date().toISOString().slice(0, 10);
const emptyExpense = { title: '', category: 'Shop supplies', amount: '', note: '', spentAt: today };

const ExpenseForm = ({ onBack, onSaved }) => {
  const [form, setForm] = useState(emptyExpense);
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
      await api.post('/expenses', { ...form, amount: Number(form.amount) });
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Expense could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title="Record an expense"
      subtitle="Add a business cost to your monthly reports."
      action={<button type="button" className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button>}
    >
      <form className="panel-body field-grid form-page" onSubmit={submit}>
        {error && <p className="form-error full-width" role="alert">{error}</p>}
        <div className="form-field full-width"><label htmlFor="expense-title">What was the expense for?</label><input id="expense-title" name="title" required maxLength={160} value={form.title} onChange={updateField} placeholder="e.g. Delivery charge" /></div>
        <div className="form-field"><label htmlFor="expense-category">Category</label><select id="expense-category" name="category" value={form.category} onChange={updateField}><option>Shop supplies</option><option>Rent</option><option>Utilities</option><option>Transport</option><option>Repairs</option><option>Staff</option><option>Other</option></select></div>
        <div className="form-field"><label htmlFor="expense-amount">Amount (₹)</label><input id="expense-amount" name="amount" type="number" min="0.01" step="0.01" required value={form.amount} onChange={updateField} /></div>
        <div className="form-field"><label htmlFor="expense-date">Date</label><input id="expense-date" name="spentAt" type="date" required value={form.spentAt} onChange={updateField} /></div>
        <div className="form-field full-width"><label htmlFor="expense-note">Note (optional)</label><textarea id="expense-note" name="note" maxLength={500} value={form.note} onChange={updateField} /></div>
        <div className="form-actions full-width">
          <button type="button" className="button button-secondary" onClick={onBack}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving} aria-busy={saving}>
            {saving ? <><Spinner /> Saving expense...</> : <><Save size={15} /> Save expense</>}
          </button>
        </div>
      </form>
    </Panel>
  );
};

export default ExpenseForm;

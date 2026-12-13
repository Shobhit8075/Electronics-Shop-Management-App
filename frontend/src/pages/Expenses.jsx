import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch, money, dateLabel } from '../utils';

const Expenses = ({ onChanged, onNavigate }) => {
  const [expenses, setExpenses] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = async () => {
    try {
      const { data } = await api.get('/expenses');
      setExpenses(data.expenses);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Expenses could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    api.get('/expenses')
      .then(({ data }) => {
        if (!active) return;
        setExpenses(data.expenses);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Expenses could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => listenForSearch(setQuery), []);

  const filtered = useMemo(() => expenses.filter((expense) =>
    [expense.title, expense.category, expense.note].some((value) =>
      String(value || '').toLowerCase().includes(query.trim().toLowerCase())
    )
  ), [expenses, query]);
  const total = filtered.reduce((sum, expense) => sum + expense.amount, 0);

  const remove = async (expense) => {
    setDeletingId(expense._id);
    setError('');
    try {
      await api.delete(`/expenses/${expense._id}`);
      setConfirmingId(null);
      await load();
      onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Expense could not be deleted.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="toolbar">
        <div className="toolbar-left"><label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search expenses" /></label></div>
        <div className="toolbar-right"><button type="button" className="button button-primary" onClick={() => onNavigate('expense-form')}><Plus size={15} /> Add expense</button></div>
      </div>
      <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
        <article className="metric-card"><div className="metric-top">Expenses in this list</div><div className="metric-value">{filtered.length}</div><div className="metric-note">Recorded business costs</div></article>
        <article className="metric-card"><div className="metric-top">Total amount</div><div className="metric-value">{money(total)}</div><div className="metric-note">Based on current search</div></article>
      </div>
      <Panel title="Expense log" subtitle="Keep track of day-to-day shop costs">
        {loading ? <LoadingState message="Loading expenses..." /> : !filtered.length ? <EmptyState message={query ? 'No expenses match your search.' : 'Record your first shop expense.'} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Description</th><th>Category</th><th>Date</th><th>Amount</th><th>Actions</th></tr></thead>
              <tbody>{filtered.map((expense) => (
                <tr key={expense._id}>
                  <td data-label="Description">{expense.title}<span className="table-secondary">{expense.note || '—'}</span></td><td data-label="Category">{expense.category}</td><td data-label="Date">{dateLabel(expense.spentAt)}</td><td data-label="Amount" className="amount-cell">{money(expense.amount)}</td>
                  <td data-label="Actions">
                    {confirmingId === expense._id ? (
                      <div className="inline-confirm" role="group" aria-label={`Confirm deleting ${expense.title}`}>
                        <button type="button" className="button button-danger button-small" onClick={() => remove(expense)} disabled={deletingId === expense._id}>
                          {deletingId === expense._id ? <><Spinner size={13} /> Deleting</> : 'Delete'}
                        </button>
                        <button type="button" className="button button-secondary button-small" onClick={() => setConfirmingId(null)} disabled={deletingId === expense._id}>Cancel</button>
                      </div>
                    ) : (
                      <button type="button" className="icon-button" aria-label={`Delete ${expense.title}`} onClick={() => setConfirmingId(expense._id)}><Trash2 size={15} /></button>
                    )}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        )}
      </Panel>

    </>
  );
};

export default Expenses;

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch } from '../utils';

const Contacts = ({ kind, onNavigate }) => {
  const isCustomer = kind === 'customers';
  const label = isCustomer ? 'Customer' : 'Supplier';
  const endpoint = isCustomer ? '/customers' : '/suppliers';
  const [records, setRecords] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmingId, setConfirmingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get(endpoint);
      setRecords(data[isCustomer ? 'customers' : 'suppliers']);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || `${label}s could not be loaded.`);
    } finally {
      setLoading(false);
    }
  }, [endpoint, isCustomer, label]);

  useEffect(() => {
    let active = true;
    api.get(endpoint)
      .then(({ data }) => {
        if (!active) return;
        setRecords(data[isCustomer ? 'customers' : 'suppliers']);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || `${label}s could not be loaded.`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [endpoint, isCustomer, label]);
  useEffect(() => listenForSearch(setQuery), []);

  const filtered = useMemo(() => records.filter((record) =>
    [record.name, record.phone, record.email, record.address]
      .some((value) => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [records, query]);

  const remove = async (record) => {
    setDeletingId(record._id);
    setError('');
    try {
      await api.delete(`${endpoint}/${record._id}`);
      setConfirmingId(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || `${label} could not be removed.`);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="toolbar">
        <div className="toolbar-left"><label className="search-field"><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${label.toLowerCase()}s`} /></label></div>
        <div className="toolbar-right"><button type="button" className="button button-primary" onClick={() => onNavigate('contact-form', { kind })}><Plus size={15} /> Add {label.toLowerCase()}</button></div>
      </div>
      <Panel title={`${filtered.length} ${label.toLowerCase()}${filtered.length === 1 ? '' : 's'}`} subtitle={isCustomer ? 'Customer details are available at checkout.' : 'Keep supplier contacts ready for stock purchases.'}>
        {loading ? <LoadingState message={`Loading ${label.toLowerCase()}s...`} /> : filtered.length === 0 ? <EmptyState message={query ? `No ${label.toLowerCase()}s match your search.` : `Add your first ${label.toLowerCase()} to get started.`} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Address</th><th>Added</th><th>Actions</th></tr></thead>
              <tbody>{filtered.map((record) => (
                <tr key={record._id}>
                  <td data-label="Name">{record.name}</td><td data-label="Phone">{record.phone || '—'}</td><td data-label="Email">{record.email || '—'}</td><td data-label="Address">{record.address || '—'}</td><td data-label="Added">{new Date(record.createdAt).toLocaleDateString('en-IN')}</td>
                  <td data-label="Actions">
                    {confirmingId === record._id ? (
                      <div className="inline-confirm" role="group" aria-label={`Confirm deleting ${record.name}`}>
                        <button type="button" className="button button-danger button-small" onClick={() => remove(record)} disabled={deletingId === record._id}>
                          {deletingId === record._id ? <><Spinner size={13} /> Deleting</> : 'Delete'}
                        </button>
                        <button type="button" className="button button-secondary button-small" onClick={() => setConfirmingId(null)} disabled={deletingId === record._id}>Cancel</button>
                      </div>
                    ) : (
                      <button type="button" className="icon-button" aria-label={`Delete ${record.name}`} onClick={() => setConfirmingId(record._id)}><Trash2 size={15} /></button>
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

export default Contacts;

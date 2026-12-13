import { useEffect, useMemo, useState } from 'react';
import { Search, Wrench } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch, money, dateLabel } from '../utils';

const initialForm = {
  productId: '',
  customerName: '',
  customerPhone: '',
  productName: '',
  serialNumber: '',
  issue: '',
  estimatedCost: '0',
  warrantyClaim: false,
};
const statuses = ['Received', 'In progress', 'Ready for pickup', 'Completed'];
const statusClass = {
  Received: 'status-low',
  'In progress': 'status-progress',
  'Ready for pickup': 'status-ready',
  Completed: 'status-closed',
};

const Service = () => {
  const [jobs, setJobs] = useState([]);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    try {
      const { data } = await api.get('/service-jobs');
      setJobs(data.jobs);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Service records could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/service-jobs'), api.get('/products')])
      .then(([jobResult, productResult]) => {
        if (!active) return;
        setJobs(jobResult.data.jobs);
        setProducts(productResult.data.products);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Service records could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => listenForSearch(setQuery), []);

  const filtered = useMemo(() => jobs.filter((job) =>
    [job.jobNo, job.customerName, job.customerPhone, job.productName, job.serialNumber, job.issue]
      .some((value) => String(value || '').toLowerCase().includes(query.trim().toLowerCase()))
  ), [jobs, query]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/service-jobs', {
        ...form,
        estimatedCost: Number(form.estimatedCost),
      });
      setSuccess(`Service job ${data.job.jobNo} has been registered.`);
      setForm(initialForm);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Service job could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  const changeStatus = async (job, status) => {
    setError('');
    try {
      await api.patch(`/service-jobs/${job._id}`, { status });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Service status could not be updated.');
    }
  };

  const updateField = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({ ...current, [name]: type === 'checkbox' ? checked : value }));
  };

  const selectProduct = (event) => {
    const productId = event.target.value;
    const product = products.find((item) => item._id === productId);
    setForm((current) => ({
      ...current,
      productId,
      productName: product?.name || '',
    }));
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}
      <Panel title="Register a service job" subtitle="Log repairs, warranty claims and customer follow-ups">
        <form className="panel-body field-grid" onSubmit={submit}>
          <div className="form-field"><label htmlFor="service-customer">Customer name</label><input id="service-customer" name="customerName" required value={form.customerName} onChange={updateField} /></div>
          <div className="form-field"><label htmlFor="service-phone">Phone number</label><input id="service-phone" name="customerPhone" type="tel" required value={form.customerPhone} onChange={updateField} /></div>
          <div className="form-field"><label htmlFor="service-product-id">Product in stock (optional)</label><select id="service-product-id" value={form.productId} onChange={selectProduct}><option value="">Not listed in stock</option>{products.map((product) => <option key={product._id} value={product._id}>{product.name} · {product.sku}</option>)}</select></div>
          <div className="form-field"><label htmlFor="service-product">Product / model</label><input id="service-product" name="productName" required value={form.productName} onChange={updateField} placeholder="Brand and model" /></div>
          <div className="form-field"><label htmlFor="service-serial">Serial number</label><input id="service-serial" name="serialNumber" value={form.serialNumber} onChange={updateField} /></div>
          <div className="form-field full-width"><label htmlFor="service-issue">Reported issue</label><textarea id="service-issue" name="issue" required value={form.issue} onChange={updateField} placeholder="Describe the problem reported by the customer" /></div>
          <div className="form-field"><label htmlFor="service-cost">Estimated cost (₹)</label><input id="service-cost" name="estimatedCost" type="number" min="0" step="1" value={form.estimatedCost} onChange={updateField} /></div>
          <label className="warranty-check"><input type="checkbox" name="warrantyClaim" checked={form.warrantyClaim} onChange={updateField} /><span>Customer says this is under warranty</span></label>
          <div className="form-field full-width"><div className="toolbar-right" style={{ justifyContent: 'flex-end' }}><button type="submit" className="button button-primary" disabled={saving} aria-busy={saving}>{saving ? <><Spinner /> Saving job...</> : <><Wrench size={15} /> Create service job</>}</button></div></div>
        </form>
      </Panel>

      <Panel title="Service desk" subtitle="Track each product from drop-off to pickup" className="spaced-panel" action={<label className="search-field"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search jobs" /></label>}>
        {loading ? <LoadingState message="Loading service jobs..." /> : !filtered.length ? <EmptyState message={query ? 'No service jobs match your search.' : 'No service jobs have been registered.'} /> : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Job</th><th>Customer</th><th>Product / issue</th><th>Received</th><th>Estimate</th><th>Warranty</th><th>Status</th></tr></thead>
              <tbody>
                {filtered.map((job) => (
                  <tr key={job._id}>
                    <td data-label="Job">{job.jobNo}</td>
                    <td data-label="Customer">{job.customerName}<span className="table-secondary">{job.customerPhone}</span></td>
                    <td data-label="Product / issue">{job.productName}<span className="table-secondary">{job.issue}</span></td>
                    <td data-label="Received">{dateLabel(job.createdAt)}</td>
                    <td data-label="Estimate">{money(job.estimatedCost)}</td>
                    <td data-label="Warranty"><span className={`status-pill ${job.warrantyClaim ? 'status-ready' : 'status-closed'}`}>{job.warrantyClaim ? 'Claim' : 'Paid repair'}</span></td>
                    <td data-label="Status"><select className={`select-field inline-select ${statusClass[job.status] || ''}`} aria-label={`Update status for ${job.jobNo}`} value={job.status} onChange={(event) => changeStatus(job, event.target.value)}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
};

export default Service;

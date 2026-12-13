import { useState } from 'react';
import { ArrowLeft, Save } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import { Spinner } from '../components/LoadingState';

const blankProduct = {
  name: '',
  sku: '',
  category: 'Accessories',
  brand: '',
  costPrice: '',
  sellingPrice: '',
  stock: '0',
  reorderLevel: '3',
  warrantyMonths: '0',
  description: '',
};

const ProductForm = ({ mode, product, onBack, onSaved }) => {
  const editing = mode === 'edit' && product;
  const [form, setForm] = useState(() => editing
    ? Object.fromEntries(Object.keys(blankProduct).map((key) => [key, product[key] ?? blankProduct[key]]))
    : blankProduct);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const updateField = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  };

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    const payload = {
      ...form,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      stock: Number(form.stock),
      reorderLevel: Number(form.reorderLevel),
      warrantyMonths: Number(form.warrantyMonths),
    };
    try {
      if (editing) await api.put(`/products/${product._id}`, payload);
      else await api.post('/products', payload);
      onSaved();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Product could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel
      title={editing ? 'Edit product details' : 'Add a product'}
      subtitle="Product details are used on bills, stock alerts and reports."
      action={<button type="button" className="button button-secondary" onClick={onBack}><ArrowLeft size={15} /> Back</button>}
    >
      <form className="panel-body field-grid form-page " onSubmit={save}>
        {error && <p className="form-error full-width" role="alert">{error}</p>}
        <div className="form-field"><label htmlFor="product-name">Product name</label><input id="product-name" name="name" required maxLength={160} value={form.name} onChange={updateField} placeholder="e.g. Bluetooth speaker" /></div>
        <div className="form-field"><label htmlFor="product-sku">SKU / barcode</label><input id="product-sku" name="sku" required maxLength={40} value={form.sku} onChange={updateField} placeholder="e.g. CE-SPK-001" /></div>
        <div className="form-field"><label htmlFor="product-category">Category</label><select id="product-category" name="category" value={form.category} onChange={updateField}><option>Accessories</option><option>Smartphones</option><option>Audio</option><option>TV &amp; display</option><option>Home appliances</option><option>Computers</option><option>Other</option></select></div>
        <div className="form-field"><label htmlFor="product-brand">Brand</label><input id="product-brand" name="brand" value={form.brand} onChange={updateField} placeholder="e.g. Samsung" /></div>
        <div className="form-field"><label htmlFor="cost-price">Cost price (₹)</label><input id="cost-price" name="costPrice" type="number" min="0" step="0.01" required value={form.costPrice} onChange={updateField} /></div>
        <div className="form-field"><label htmlFor="selling-price">Selling price (₹)</label><input id="selling-price" name="sellingPrice" type="number" min="0" step="0.01" required value={form.sellingPrice} onChange={updateField} /></div>
        <div className="form-field"><label htmlFor="product-stock">Opening stock</label><input id="product-stock" name="stock" type="number" min="0" step="1" required value={form.stock} onChange={updateField} /></div>
        <div className="form-field"><label htmlFor="reorder-level">Low stock alert at</label><input id="reorder-level" name="reorderLevel" type="number" min="0" step="1" required value={form.reorderLevel} onChange={updateField} /></div>
        <div className="form-field"><label htmlFor="warranty-months">Warranty (months)</label><input id="warranty-months" name="warrantyMonths" type="number" min="0" step="1" required value={form.warrantyMonths} onChange={updateField} /></div>
        <div className="form-field full-width"><label htmlFor="product-description">Notes</label><textarea id="product-description" name="description" value={form.description} onChange={updateField} placeholder="Optional product details" /></div>
        <div className="form-actions full-width">
          <button type="button" className="button button-secondary" onClick={onBack}>Cancel</button>
          <button type="submit" className="button button-primary" disabled={saving} aria-busy={saving}>
            {saving ? <><Spinner /> Saving product...</> : <><Save size={15} /> Save product</>}
          </button>
        </div>
      </form>
    </Panel>
  );
};

export default ProductForm;

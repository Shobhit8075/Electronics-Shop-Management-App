import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, PackagePlus, Search } from 'lucide-react';
import api from '../api';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import Panel from '../components/Panel';
import { listenForSearch, money, dateLabel } from '../utils';

const Purchases = ({ onChanged }) => {
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [query, setQuery] = useState('');
  const [productId, setProductId] = useState('');
  const [supplierId, setSupplierId] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unitCost, setUnitCost] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    try {
      const [productResult, supplierResult, purchaseResult] = await Promise.all([
        api.get('/products'),
        api.get('/suppliers'),
        api.get('/purchases', { params: { page: 1, limit: 5 } }),
      ]);
      setProducts(productResult.data.products);
      setSuppliers(supplierResult.data.suppliers);
      setPurchases(purchaseResult.data.purchases);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Purchase records could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/products'),
      api.get('/suppliers'),
      api.get('/purchases', { params: { page: 1, limit: 5 } }),
    ])
      .then(([productResult, supplierResult, purchaseResult]) => {
        if (!active) return;
        setProducts(productResult.data.products);
        setSuppliers(supplierResult.data.suppliers);
        setPurchases(purchaseResult.data.purchases);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Purchase records could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => listenForSearch(setQuery), []);

  const filtered = useMemo(() => purchases.filter((purchase) =>
    `${purchase.referenceNo} ${purchase.supplierName} ${purchase.items.map((item) => item.name).join(' ')}`
      .toLowerCase().includes(query.trim().toLowerCase())
  ), [purchases, query]);

  const selectProduct = (id) => {
    setProductId(id);
    const product = products.find((item) => item._id === id);
    if (product) setUnitCost(String(product.costPrice));
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!productId) {
      setError('Choose a product to receive into stock.');
      return;
    }
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/purchases', {
        supplierId: supplierId || undefined,
        items: [{ productId, quantity: Number(quantity), unitCost: Number(unitCost) }],
      });
      setSuccess(`Purchase ${data.purchase.referenceNo} saved. Stock has been updated.`);
      setProductId('');
      setSupplierId('');
      setQuantity('1');
      setUnitCost('');
      await load();
      onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Purchase could not be saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}
      <Panel title="Receive stock" subtitle="Record a supplier purchase; available stock increases automatically">
        <form className="panel-body field-grid" onSubmit={submit}>
          <div className="form-field"><label htmlFor="purchase-supplier">Supplier</label><select id="purchase-supplier" value={supplierId} onChange={(event) => setSupplierId(event.target.value)}><option value="">Unspecified supplier</option>{suppliers.map((supplier) => <option key={supplier._id} value={supplier._id}>{supplier.name}</option>)}</select></div>
          <div className="form-field"><label htmlFor="purchase-product">Product</label><select id="purchase-product" required value={productId} onChange={(event) => selectProduct(event.target.value)}><option value="">Select a product</option>{products.map((product) => <option key={product._id} value={product._id}>{product.name} · {product.sku}</option>)}</select></div>
          <div className="form-field"><label htmlFor="purchase-quantity">Quantity received</label><input id="purchase-quantity" type="number" min="1" step="1" required value={quantity} onChange={(event) => setQuantity(event.target.value)} /></div>
          <div className="form-field"><label htmlFor="purchase-cost">Cost per item (₹)</label><input id="purchase-cost" type="number" min="0" step="0.01" required value={unitCost} onChange={(event) => setUnitCost(event.target.value)} /></div>
          <div className="form-field full-width">
            <div className="toolbar-right" style={{ justifyContent: 'flex-end' }}>
              <span className="metric-note">Purchase total: <strong>{money((Number(quantity) || 0) * (Number(unitCost) || 0))}</strong></span>
              <button type="submit" className="button button-primary" disabled={saving} aria-busy={saving}>{saving ? <><Spinner /> Saving purchase...</> : <><PackagePlus size={15} /> Record purchase</>}</button>
            </div>
          </div>
        </form>
      </Panel>

      <Panel
        title="Recent purchases"
        subtitle="Showing the last 5 stock receipts"
        className="spaced-panel recent-purchases-panel"
        action={(
          <div className="history-panel-actions">
            <label className="search-field"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search recent" /></label>
            <button type="button" className="button button-secondary" onClick={() => onNavigate('purchase-history')}>View all <ArrowRight size={14} /></button>
          </div>
        )}
      >
        {loading ? <LoadingState message="Loading purchases..." /> : !filtered.length ? <EmptyState message={query ? 'No purchases match your search.' : 'Your stock receipts will appear here.'} /> : (
          <div className="recent-list">
            {filtered.slice(0, 5).map((purchase) => {
              const quantity = purchase.items.reduce((sum, item) => sum + item.quantity, 0);
              return (
                <article className="recent-card" key={purchase._id}>
                  <div className="recent-card-top">
                    <div><strong>{purchase.referenceNo}</strong><small>{dateLabel(purchase.createdAt)}</small></div>
                    <strong className="history-amount">{money(purchase.total)}</strong>
                  </div>
                  <div className="recent-card-details">
                    <span>{purchase.supplierName || 'Unspecified supplier'}</span>
                    <span>{purchase.items.map((item) => item.name).join(', ')}</span>
                    <span>{quantity} {quantity === 1 ? 'unit' : 'units'}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </Panel>
    </>
  );
};

export default Purchases;

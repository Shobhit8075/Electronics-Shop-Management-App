import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Minus, Plus, Search } from 'lucide-react';
import api from '../api';
import Panel from '../components/Panel';
import EmptyState from '../components/EmptyState';
import LoadingState, { Spinner } from '../components/LoadingState';
import { listenForSearch, money, dateLabel } from '../utils';

const Sales = ({ onChanged, onNavigate }) => {
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [sales, setSales] = useState([]);
  const [cart, setCart] = useState({});
  const [query, setQuery] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [discount, setDiscount] = useState('0');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    try {
      const [productResult, customerResult, salesResult] = await Promise.all([
        api.get('/products'),
        api.get('/customers'),
        api.get('/sales', { params: { page: 1, limit: 5 } }),
      ]);
      setProducts(productResult.data.products);
      setCustomers(customerResult.data.customers);
      setSales(salesResult.data.sales);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Checkout data could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get('/products'),
      api.get('/customers'),
      api.get('/sales', { params: { page: 1, limit: 5 } }),
    ])
      .then(([productResult, customerResult, salesResult]) => {
        if (!active) return;
        setProducts(productResult.data.products);
        setCustomers(customerResult.data.customers);
        setSales(salesResult.data.sales);
        setError('');
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Checkout data could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => listenForSearch(setQuery), []);

  const filteredProducts = useMemo(() => {
    const search = query.trim().toLowerCase();
    return products.filter((product) =>
      product.stock > 0 &&
      [product.name, product.sku, product.brand].some((value) => String(value || '').toLowerCase().includes(search))
    );
  }, [products, query]);

  const cartItems = Object.entries(cart)
    .map(([productId, quantity]) => ({ product: products.find((item) => item._id === productId), quantity }))
    .filter((item) => item.product);
  const subtotal = cartItems.reduce((sum, item) => sum + item.product.sellingPrice * item.quantity, 0);
  const discountValue = Math.min(subtotal, Math.max(0, Number(discount) || 0));
  const total = subtotal - discountValue;

  const changeQuantity = (product, amount) => {
    setCart((current) => {
      const next = { ...current };
      const quantity = (next[product._id] || 0) + amount;
      if (quantity <= 0) delete next[product._id];
      else next[product._id] = Math.min(product.stock, quantity);
      return next;
    });
    setSuccess('');
  };

  const checkout = async () => {
    if (!cartItems.length) return;
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const { data } = await api.post('/sales', {
        items: cartItems.map(({ product, quantity }) => ({ productId: product._id, quantity })),
        customerId: customerId || undefined,
        discount: discountValue,
        paymentMethod,
      });
      setSuccess(`Bill ${data.sale.invoiceNo} saved — ${money(data.sale.total)} collected.`);
      setCart({});
      setDiscount('0');
      await load();
      onChanged();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Sale could not be completed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {error && <p className="form-error" role="alert">{error}</p>}
      {success && <p className="form-success" role="status">{success}</p>}
      <div className="pos-layout">
        <Panel title="Choose products" subtitle="Tap a product to add it to the bill">
          <div className="panel-body">
            <label className="search-field" style={{ width: '100%', marginBottom: 13 }}><Search size={15} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, SKU or brand" /></label>
            {loading ? <LoadingState message="Loading products..." /> : filteredProducts.length === 0 ? <EmptyState message={query ? 'No matching products in stock.' : 'Add stock to a product before selling.'} /> : (
              <div className="product-picker">
                {filteredProducts.map((product) => (
                  <button type="button" className="product-pick-card" key={product._id} onClick={() => changeQuantity(product, 1)}>
                    <span><strong>{product.name}</strong><small>{product.brand || product.category} · {product.stock} in stock</small></span>
                    <span className="product-pick-bottom">{money(product.sellingPrice)}<span className="pick-add"><Plus size={14} /></span></span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </Panel>

        <Panel title="Current bill" subtitle="Review items before completing payment" className="cart-panel">
          <div className="panel-body">
            {!cartItems.length ? <EmptyState message="Your bill is empty. Add a product to begin." /> : cartItems.map(({ product, quantity }) => (
              <div className="cart-line" key={product._id}>
                <div><strong>{product.name}</strong><small>{money(product.sellingPrice)} each · {money(product.sellingPrice * quantity)}</small></div>
                <div className="quantity-control">
                  <button type="button" aria-label={`Remove one ${product.name}`} onClick={() => changeQuantity(product, -1)}><Minus size={12} /></button>
                  <span>{quantity}</span>
                  <button type="button" aria-label={`Add one ${product.name}`} onClick={() => changeQuantity(product, 1)} disabled={quantity >= product.stock}><Plus size={12} /></button>
                </div>
              </div>
            ))}

            <div className="field-grid" style={{ marginTop: 13 }}>
              <div className="form-field full-width"><label htmlFor="sale-customer">Customer</label><select id="sale-customer" value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Walk-in customer</option>{customers.map((customer) => <option key={customer._id} value={customer._id}>{customer.name} · {customer.phone}</option>)}</select></div>
              <div className="form-field"><label htmlFor="sale-discount">Discount (₹)</label><input id="sale-discount" type="number" min="0" max={subtotal} step="1" value={discount} onChange={(event) => setDiscount(event.target.value)} /></div>
              <div className="form-field"><label htmlFor="sale-payment">Payment method</label><select id="sale-payment" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}><option>Cash</option><option>UPI</option><option>Card</option><option>Bank transfer</option></select></div>
            </div>
            <div className="cart-totals">
              <div className="cart-total-line"><span>Subtotal</span><strong>{money(subtotal)}</strong></div>
              <div className="cart-total-line"><span>Discount</span><strong>− {money(discountValue)}</strong></div>
              <div className="cart-total-line cart-grand-total"><span>Total due</span><strong>{money(total)}</strong></div>
            </div>
            <button type="button" className="button button-primary" style={{ width: '100%', marginTop: 15, minHeight: 40 }} onClick={checkout} disabled={saving || !cartItems.length} aria-busy={saving}>
              {saving ? <><Spinner /> Saving bill...</> : <><Check size={15} /> Complete sale · {money(total)}</>}
            </button>
          </div>
        </Panel>
      </div>

      <Panel
        title="Recent sales"
        subtitle="Showing the last 5 completed sales"
        className="spaced-panel recent-sales-panel"
        action={<button type="button" className="button button-secondary" onClick={() => onNavigate('sales-history')}>View all sales <ArrowRight size={14} /></button>}
      >
        {loading ? <LoadingState message="Loading recent sales..." /> : !sales.length ? <EmptyState message="Your completed sales will appear here." /> : (
          <div className="recent-list">
            {sales.slice(0, 5).map((sale) => (
              <article className="recent-card" key={sale._id}>
                <div className="recent-card-top">
                  <div><strong>{sale.invoiceNo}</strong><small>{dateLabel(sale.createdAt)}</small></div>
                  <strong className="history-amount">{money(sale.total)}</strong>
                </div>
                <div className="recent-card-details">
                  <span>{sale.customerName || 'Walk-in customer'}</span>
                  <span className="status-pill">{sale.paymentMethod}</span>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>
    </>
  );
};

export default Sales;

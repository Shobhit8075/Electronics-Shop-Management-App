import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Boxes,
  ClipboardList,
  CreditCard,
  FileText,
  Headphones,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  QrCode,
  Search,
  ShoppingBag,
  Users,
  UserRound,
} from 'lucide-react';
import api from './api';
import AuthScreen from './components/AuthScreen';
import { Spinner } from './components/LoadingState';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sales from './pages/Sales';
import Purchases from './pages/Purchases';
import Contacts from './pages/Contacts';
import Service from './pages/Service';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import ReceivePayment from './pages/ReceivePayment';
import Profile from './pages/Profile';
import SalesHistory from './pages/SalesHistory';
import PurchaseHistory from './pages/PurchaseHistory';
import ProductForm from './pages/ProductForm';
import ContactForm from './pages/ContactForm';
import ExpenseForm from './pages/ExpenseForm';
import SaleDetail from './pages/SaleDetail';
import More from './pages/More';
import './App.css';

const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'products', label: 'Products & stock', icon: Boxes },
  { id: 'sales', label: 'Sales & billing', icon: CreditCard },
  { id: 'sales-history', label: 'Sales history', icon: FileText },
  { id: 'purchases', label: 'Purchases', icon: PackagePlus },
  { id: 'purchase-history', label: 'Purchase history', icon: ClipboardList },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'suppliers', label: 'Suppliers', icon: ShoppingBag },
  { id: 'service', label: 'Warranty & service', icon: Headphones },
  { id: 'expenses', label: 'Expenses', icon: ClipboardList },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'receive-payment', label: 'Receive payment', icon: QrCode },
  { id: 'profile', label: 'Shop profile', icon: UserRound },
];

const mobileNavigation = [
  { id: 'dashboard', label: 'Home', icon: LayoutDashboard },
  { id: 'products', label: 'Stock', icon: Boxes },
  { id: 'sales', label: 'Billing', icon: CreditCard },
  { id: 'purchases', label: 'Purchases', icon: PackagePlus },
  { id: 'more', label: 'More', icon: ClipboardList },
];

const pageTitles = {
  dashboard: 'Dashboard',
  products: 'Products & stock',
  sales: 'Sales & billing',
  'sales-history': 'Sales history',
  purchases: 'Purchases',
  'purchase-history': 'Purchase history',
  customers: 'Customers',
  suppliers: 'Suppliers',
  service: 'Warranty & service',
  expenses: 'Expenses',
  reports: 'Reports',
  'receive-payment': 'Receive payment',
  profile: 'Shop profile',
  'product-form': 'Product',
  'contact-form': 'Contact',
  'expense-form': 'Expense',
  'sale-detail': 'Sale details',
  more: 'More',
};

const pageDescriptions = {
  dashboard: 'Your shop at a glance. Here is what is happening today.',
  'receive-payment': 'Enter an amount and create a QR code for your customer.',
  profile: 'Update your shop owner details and account password.',
  'sales-history': 'Find past bills, view sale details, and print invoices.',
  'purchase-history': 'Review all stock purchases recorded for your shop.',
  'sale-detail': 'Review every item and print or share the customer invoice.',
  more: 'More shop tools and account settings.',
  'product-form': 'Enter the product details for your catalogue.',
  'contact-form': 'Add a contact to use in future transactions.',
  'expense-form': 'Add a business cost to your monthly reports.',
};

const todayLabel = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' }).format(new Date());

const App = () => {
  const [user, setUser] = useState(null);
  const [setupComplete, setSetupComplete] = useState(false);
  const [booting, setBooting] = useState(true);
  const [authError, setAuthError] = useState('');
  const [page, setPage] = useState('dashboard');
  const [pageData, setPageData] = useState(null);
  const [returnPage, setReturnPage] = useState('dashboard');
  const [refreshKey, setRefreshKey] = useState(0);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    const loadSession = async () => {
      try {
        const status = await api.get('/auth/status');
        if (!active) return;
        setSetupComplete(status.data.setupComplete);

        const token = localStorage.getItem('chaurasia_electronics_token');
        if (token) {
          try {
            const response = await api.get('/auth/me');
            if (active) setUser(response.data.user);
          } catch {
            localStorage.removeItem('chaurasia_electronics_token');
          }
        }
      } catch (error) {
        if (active) setAuthError(error.response?.data?.message || 'Could not connect to the shop server.');
      } finally {
        if (active) setBooting(false);
      }
    };

    loadSession();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const focusSearch = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  const logout = () => {
    localStorage.removeItem('chaurasia_electronics_token');
    setUser(null);
  };

  const navigateTo = (nextPage, data = null) => {
    if (['product-form', 'contact-form', 'expense-form', 'sale-detail'].includes(nextPage)) {
      setReturnPage(page);
    }
    setPage(nextPage);
    setPageData(data);
  };

  const returnToPreviousPage = () => {
    setPage(returnPage);
    setPageData(null);
  };

  const renderPage = () => {
    const refresh = () => setRefreshKey((value) => value + 1);
    if (page === 'products') return <Products onChanged={refresh} onNavigate={navigateTo} />;
    if (page === 'product-form') {
      return <ProductForm mode={pageData?.mode} product={pageData?.product} onBack={returnToPreviousPage} onSaved={() => { refresh(); navigateTo('products'); }} />;
    }
    if (page === 'contact-form') {
      return <ContactForm kind={pageData?.kind} onBack={returnToPreviousPage} onSaved={() => navigateTo(pageData?.kind || 'customers')} />;
    }
    if (page === 'expense-form') {
      return <ExpenseForm onBack={returnToPreviousPage} onSaved={() => { refresh(); navigateTo('expenses'); }} />;
    }
    if (page === 'sales') return <Sales onChanged={refresh} onNavigate={navigateTo} />;
    if (page === 'sales-history') return <SalesHistory onNavigate={navigateTo} />;
    if (page === 'sale-detail' && pageData) return <SaleDetail sale={pageData} owner={user} onBack={returnToPreviousPage} />;
    if (page === 'receive-payment') return <ReceivePayment user={user} />;
    if (page === 'profile') return <Profile user={user} onUpdated={setUser} />;
    if (page === 'purchases') return <Purchases onChanged={refresh} onNavigate={navigateTo} />;
    if (page === 'purchase-history') return <PurchaseHistory />;
    if (page === 'customers' || page === 'suppliers') return <Contacts kind={page} onNavigate={navigateTo} />;
    if (page === 'service') return <Service />;
    if (page === 'expenses') return <Expenses onChanged={refresh} onNavigate={navigateTo} />;
    if (page === 'reports') return <Reports />;
    if (page === 'more') return <More onNavigate={navigateTo} />;
    return <Dashboard refreshKey={refreshKey} />;
  };

  if (booting) {
    return (
      <div className="boot-screen" role="status">
        <span className="brand-mark brand-mark-large"><ShoppingBag size={24} /></span>
        <Spinner size={22} />
        <span>Opening your shop...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        setupComplete={setupComplete}
        initialError={authError}
        onAuthenticated={(nextUser) => {
          setUser(nextUser);
          setSetupComplete(true);
          setAuthError('');
        }}
      />
    );
  }

  const selectedNavigationPage = page === 'product-form' ? 'products'
    : page === 'sales-history' || page === 'sale-detail' ? 'sales-history'
      : page === 'purchase-history' ? 'purchase-history'
        : page === 'contact-form' ? pageData?.kind
          : page === 'expense-form' ? 'expenses'
            : page;
  const currentTitle = page === 'product-form'
    ? pageData?.mode === 'edit' ? 'Edit product' : 'Add product'
    : page === 'contact-form'
      ? `Add ${pageData?.kind === 'suppliers' ? 'supplier' : 'customer'}`
      : page === 'expense-form'
        ? 'Add expense'
        : pageTitles[page];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <span className="brand-mark"><ShoppingBag size={21} strokeWidth={2.5} /></span>
          <span>
            <strong>Chaurasia</strong>
            <small>Electronics</small>
          </span>
        </div>

        <div className="sidebar-label">SHOP MANAGEMENT</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {navigation.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={`nav-item ${selectedNavigationPage === id ? 'nav-item-active' : ''}`}
              onClick={() => navigateTo(id)}
              aria-current={selectedNavigationPage === id ? 'page' : undefined}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === 'products' && <span className="nav-item-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="shop-status">
            <span className="status-dot" />
            <span><strong>Shop is open</strong><small>Inventory is up to date</small></span>
          </div>
          <div className="sidebar-user">
            <span className="avatar">{user.name?.slice(0, 1).toUpperCase()}</span>
            <span className="sidebar-user-copy"><strong>{user.name}</strong><small>Shop admin</small></span>
            <button type="button" className="icon-button logout-button" onClick={logout} aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Chaurasia Electronics</span><span className="crumb-slash">/</span><strong>{currentTitle}</strong></div>
          <div className="topbar-actions">
            <label className="global-search">
              <Search size={16} />
              <input ref={searchInputRef} aria-label="Search current page" placeholder="Search..." onChange={(event) => {
                window.dispatchEvent(new CustomEvent('shop-search', { detail: event.target.value }));
              }} />
              <kbd>Ctrl K</kbd>
            </label>
            <span className="today-label">{todayLabel}</span>
            <button type="button" className="icon-button mobile-logout" onClick={logout} aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </header>

        <section className="page-content" key={page}>
          <div className="page-heading">
            <div>
              <p className="eyebrow">CHAURASIA ELECTRONICS</p>
              <h1>{currentTitle}</h1>
              <p className="page-subtitle">{pageDescriptions[page] || `Manage your ${currentTitle.toLowerCase()} in one place.`}</p>
            </div>
            {page === 'sales' && (
              <div className="page-heading-badge"><FileText size={16} /> Quick checkout</div>
            )}
          </div>
          {renderPage()}
        </section>
      </main>
      <nav className="mobile-bottom-nav" aria-label="Primary navigation">
        {mobileNavigation.map(({ id, label, icon: Icon }) => {
          const isActive = id === 'more'
            ? !['dashboard', 'products', 'sales', 'purchases'].includes(page) && page !== 'product-form'
            : id === 'products'
              ? page === 'products' || page === 'product-form'
              : id === 'sales'
                ? page === 'sales' || page === 'sales-history' || page === 'sale-detail'
                : id === 'purchases'
                  ? page === 'purchases' || page === 'purchase-history'
                  : page === id;
          return (
            <button type="button" className={`mobile-nav-item ${isActive ? 'mobile-nav-item-active' : ''}`} key={id} onClick={() => navigateTo(id)} aria-current={isActive ? 'page' : undefined}>
              <Icon size={20} />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default App;

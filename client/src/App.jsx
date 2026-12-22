import React, { useEffect, useRef, useState } from 'react';
import { Eye, EyeOff, Plus, Search, MoreVertical, Pencil, PackagePlus, ShoppingCart, Trash2, LogOut, UserCircle, History, X, KeyRound, ArchiveRestore } from 'lucide-react';

const API = import.meta.env.VITE_API_URL || '/api';

async function api(path, options = {}) {
  const response = await fetch(API + path, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    credentials: 'include'
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'Request failed.');
  return data;
}

function Field({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      <input {...props} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base outline-none focus:border-brandPrimary focus:ring-2 focus:ring-blue-100" />
    </label>
  );
}

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="max-h-[92vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-md sm:rounded-xl">
        <div className="mb-5 flex items-center justify-between">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">{title}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function AuthScreen({ setupRequired, onAuthenticated }) {
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ username: '', email: '', password: '', setupToken: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api(setupRequired ? '/auth/setup' : '/auth/login', {
        method: 'POST',
        body: JSON.stringify(form)
      });
      onAuthenticated(data.user);
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }

  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }

  return (
    <main className="login-background flex min-h-screen items-center justify-center px-4 py-8">
      <form onSubmit={submit} className="login-card w-full max-w-sm rounded-3xl p-6 sm:p-8">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brandPrimary to-blue-900 text-sm font-bold text-white shadow-lg">RT</div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">RAO-TECH TRADINGS ENTERPRISES</h1>
          <p className="mt-1 text-sm text-slate-500">{setupRequired ? 'Initial administrator setup' : 'Stock Management Login'}</p>
        </div>
        {setupRequired && <Field label="Email" name="email" type="email" value={form.email} onChange={change} placeholder="Administrator email" />}
        <Field label={setupRequired ? 'Username' : 'Username or email'} name="username" value={form.username} onChange={change} autoComplete="username" required />
        {setupRequired && <Field label="One-time setup token" name="setupToken" type="password" value={form.setupToken} onChange={change} />}
        <div className="mt-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Password</span>
            <div className="relative">
              <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={change} autoComplete={setupRequired ? 'new-password' : 'current-password'} required className="w-full rounded-lg border border-slate-300 px-3 py-2.5 pr-11 text-base outline-none focus:border-brandPrimary focus:ring-2 focus:ring-blue-100" />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-2 text-slate-500" aria-label="Show or hide password">{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            </div>
          </label>
        </div>
        {error && <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">{error}</p>}
        <button disabled={loading} className="brand-button mt-5 w-full rounded-xl px-4 py-3 font-semibold disabled:opacity-60">{loading ? 'Please wait...' : setupRequired ? 'Create Administrator' : 'Login'}</button>
      </form>
    </main>
  );
}

function ProductModal({ product, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: product?.name || '',
    openingStock: product?.openingStock ?? '',
    price: product?.sellingPrice ?? '',
    receiptNumber: product?.receiptNumber || ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      const saved = await api(product ? `/products/${product._id}` : '/products', {
        method: product ? 'PUT' : 'POST',
        body: JSON.stringify(form)
      });
      onSaved(saved);
      onClose();
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  return (
    <Modal title={product ? 'Edit Item' : 'Add Item'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Item Name" name="name" value={form.name} onChange={change} required />
        <Field label="Opening Stock" name="openingStock" type="number" min="0" step="1" value={form.openingStock} onChange={change} required />
        <Field label="Price" name="price" type="number" min="0" step="0.01" value={form.price} onChange={change} />
        <Field label="Receipt Number" name="receiptNumber" value={form.receiptNumber} onChange={change} />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <div className="flex gap-3 pt-1">
          <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 font-medium">Cancel</button>
          <button disabled={loading} className="brand-button flex-1 rounded-lg px-4 py-2.5 font-semibold disabled:opacity-60">{loading ? 'Saving...' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

function StockModal({ product, mode, onClose, onSaved }) {
  const [form, setForm] = useState({
    quantity: '',
    price: mode === 'sale' ? product.sellingPrice ?? '' : '',
    receiptNumber: '',
    date: new Date().toISOString().slice(0, 10)
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setLoading(true); setError('');
    try {
      const saved = await api(mode === 'stock' ? '/stock/add' : '/stock/sale', {
        method: 'POST',
        body: JSON.stringify({ productId: product._id, quantity: form.quantity, price: form.price, receiptNumber: form.receiptNumber, date: form.date })
      });
      onSaved(saved); onClose();
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  return (
    <Modal title={mode === 'stock' ? 'Add Stock to Item' : 'Record Sale'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label={mode === 'stock' ? 'Adding stock to this existing item' : 'Product Name'} value={product.name} readOnly />
        {mode === 'sale' && <Field label="Available Stock" value={product.currentStock} readOnly />}
        <Field label={mode === 'stock' ? 'Quantity Received' : 'Quantity Sold'} name="quantity" type="number" min="1" step="1" value={form.quantity} onChange={change} required />
        <Field label="Unit Price" name="price" type="number" min="0" step="0.01" value={form.price} onChange={change} />
        <Field label="Receipt Number" name="receiptNumber" value={form.receiptNumber} onChange={change} />
        <Field label="Date" name="date" type="date" value={form.date} onChange={change} required />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={loading} className="brand-button w-full rounded-lg px-4 py-2.5 font-semibold disabled:opacity-60">{loading ? 'Saving...' : 'Save'}</button>
      </form>
    </Modal>
  );
}

function PasswordModal({ onClose, onChanged }) {
  const [form, setForm] = useState({ currentPassword: '', newPassword: '' });
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    try {
      await api('/auth/change-password', { method: 'POST', body: JSON.stringify(form) });
      onChanged();
    } catch (err) { setError(err.message); }
  }
  return (
    <Modal title="Change Password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Current Password" name="currentPassword" type="password" value={form.currentPassword} onChange={(e) => setForm({ ...form, currentPassword: e.target.value })} required />
        <Field label="New Password" name="newPassword" type="password" value={form.newPassword} onChange={(e) => setForm({ ...form, newPassword: e.target.value })} required />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button className="brand-button w-full rounded-lg px-4 py-2.5 font-semibold">Change Password</button>
      </form>
    </Modal>
  );
}

function Inventory() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null);
  const [menu, setMenu] = useState(null);
  const [menuPosition, setMenuPosition] = useState({ top: 0, left: 0 });
  const [profileMenu, setProfileMenu] = useState(false);
  const [toast, setToast] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [history, setHistory] = useState(null);
  const [archived, setArchived] = useState(null);
  const menuRef = useRef(null);

  async function load(query = '') {
    setLoading(true);
    try { setProducts(await api('/products' + (query ? `?search=${encodeURIComponent(query)}` : ''))); }
    catch (error) { setToast(error.message); } finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    const timer = setTimeout(() => load(search), 250);
    return () => clearTimeout(timer);
  }, [search]);
  useEffect(() => {
    function close(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setMenu(null);
    }
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  function saved(product) {
    if (modal?.type === 'product') {
      setToast('Item added.');
      load(search);
      return;
    }
    setProducts((current) => current.map((item) => item._id === product._id ? product : item));
    if (modal?.type === 'stock') setToast(`New stock added to ${product.name}.`);
    else if (modal?.type === 'sale') setToast(`Sale recorded for ${product.name}.`);
    else setToast('Item updated.');
  }

  async function removeProduct(product) {
    if (!window.confirm(`Archive "${product.name}"? Its transaction history will be preserved.`)) return;
    try { await api(`/products/${product._id}`, { method: 'DELETE' }); setMenu(null); setToast('Item archived.'); load(search); }
    catch (error) { setToast(error.message); }
  }

  async function openHistory() {
    setProfileMenu(false);
    try { setHistory(await api('/stock/transactions')); } catch (error) { setToast(error.message); }
  }

  async function openArchived() {
    setProfileMenu(false);
    try { setArchived(await api('/products/archived')); } catch (error) { setToast(error.message); }
  }

  async function restoreProduct(product) {
    try {
      await api(`/products/${product._id}/restore`, { method: 'POST', body: '{}' });
      setArchived((current) => current.filter((item) => item._id !== product._id));
      setToast('Item restored.');
      load(search);
    } catch (error) { setToast(error.message); }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST', body: '{}' }).catch(() => {});
    window.location.reload();
  }

  function openProductMenu(product, button) {
    if (menu === product._id) {
      setMenu(null);
      return;
    }
    const rect = button.getBoundingClientRect();
    const menuWidth = 176;
    const menuHeight = 176;
    const left = Math.max(8, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 8));
    const below = rect.bottom + 6;
    const top = below + menuHeight > window.innerHeight
      ? Math.max(8, rect.top - menuHeight - 6)
      : below;
    setMenuPosition({ top, left });
    setMenu(product._id);
  }

  const total = products.reduce((sum, product) => sum + product.currentStock, 0);
  const lowStockProducts = products.filter((product) => product.currentStock < 5);
  const lowStock = lowStockProducts.length;
  const displayedProducts = lowStockOnly ? lowStockProducts : products;

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold tracking-wide text-slate-500">RAO-TECH TRADINGS ENTERPRISES</p>
            <h1 className="mt-0.5 text-xl font-bold">Stock Inventory</h1>
          </div>
          <div className="relative" ref={profileMenu ? menuRef : null}>
            <button onClick={() => setProfileMenu(!profileMenu)} className="rounded-full p-2.5 text-slate-600 hover:bg-slate-100" aria-label="Account menu"><UserCircle size={24} /></button>
            {profileMenu && (
              <div className="absolute right-0 top-12 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                <button onClick={openHistory} className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"><History size={17} />Transaction History</button>
                <button onClick={openArchived} className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"><ArchiveRestore size={17} />Archived Items</button>
                <button onClick={() => { setProfileMenu(false); setModal({ type: 'password' }); }} className="flex w-full items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50"><KeyRound size={17} />Change Password</button>
                <button onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-sm text-red-700 hover:bg-red-50"><LogOut size={17} />Logout</button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 py-4 sm:px-4">
        <section className="mb-4 grid grid-cols-3 gap-2 sm:gap-3" aria-label="Inventory summary">
          <div className="rounded-xl bg-gradient-to-br from-brandPrimary to-blue-900 p-3 text-white shadow-sm sm:p-4">
            <PackagePlus className="mb-2" size={22} />
            <p className="text-[10px] uppercase tracking-wide opacity-80 sm:text-xs">Available stock</p>
            <strong className="text-lg sm:text-2xl">{total}</strong>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
            <ShoppingCart className="mb-2 text-brandPrimary" size={22} />
            <p className="text-[10px] uppercase tracking-wide text-slate-500 sm:text-xs">Items</p>
            <strong className="text-lg text-brandPrimary sm:text-2xl">{products.length}</strong>
          </div>
          <button
            type="button"
            onClick={() => setLowStockOnly((current) => !current)}
            aria-pressed={lowStockOnly}
            className={`rounded-xl border p-3 text-left shadow-sm transition sm:p-4 ${lowStockOnly ? 'border-brandPrimary bg-brandPrimary text-white ring-2 ring-blue-200' : 'border-slate-200 bg-white hover:bg-slate-50'}`}
          >
            <History className={`mb-2 ${lowStockOnly ? 'text-white' : 'text-brandPrimary'}`} size={22} />
            <p className={`text-[10px] uppercase tracking-wide sm:text-xs ${lowStockOnly ? 'text-blue-100' : 'text-slate-500'}`}>{lowStockOnly ? 'Showing low stock' : 'Low stock'}</p>
            <strong className={`text-lg sm:text-2xl ${lowStockOnly ? 'text-white' : 'text-brandPrimary'}`}>{lowStock}</strong>
          </button>
        </section>

        <div className="mb-3 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" className="h-11 w-full rounded-lg border border-slate-300 bg-white pl-10 pr-9 text-base outline-none focus:border-brandPrimary" />
            {search && <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400" aria-label="Clear search"><X size={17} /></button>}
          </div>
          <div className="hidden h-11 items-center rounded-lg border border-slate-200 bg-white px-3 text-sm sm:flex"><span className="mr-2 text-slate-500">Available</span><strong>{total}</strong></div>
          <button onClick={() => setModal({ type: 'product' })} className="brand-button hidden h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold sm:flex"><Plus size={18} />Add Item</button>
        </div>
        <div className="mb-3 flex items-center justify-between sm:hidden">
          <span className="text-sm text-slate-500">Total available stock</span>
          <strong className="rounded-full bg-blue-100 px-3 py-1 text-sm text-blue-700">{total}</strong>
        </div>

        <div className="space-y-2 sm:hidden">
          {loading ? (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">Loading inventory...</div>
          ) : displayedProducts.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">{lowStockOnly ? 'No items have low stock.' : search ? 'No products match your search.' : 'No inventory items yet.'}</div>
          ) : displayedProducts.map((product, index) => (
            <article key={product._id} className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{product.name}</p>
                  <p className="mt-0.5 text-xs text-slate-400">S/N {index + 1}</p>
                </div>
                <button onClick={(event) => openProductMenu(product, event.currentTarget)} className="shrink-0 rounded-full p-2 text-slate-500 hover:bg-slate-100" aria-label={`Options for ${product.name}`}>
                  <MoreVertical size={18} />
                </button>
              </div>
              <dl className="grid grid-cols-4 gap-2 text-center">
                <div><dt className="text-[10px] text-slate-500">Opening</dt><dd className="mt-0.5 text-sm font-medium">{product.openingStock}</dd></div>
                <div><dt className="text-[10px] text-slate-500">New</dt><dd className="mt-0.5 text-sm font-medium">{product.totalNewStock}</dd></div>
                <div><dt className="text-[10px] text-slate-500">Sales</dt><dd className="mt-0.5 text-sm font-medium">{product.totalSales}</dd></div>
                <div className="rounded-md bg-slate-100"><dt className="text-[10px] text-slate-500">Total</dt><dd className="mt-0.5 text-sm font-bold">{product.currentStock}</dd></div>
              </dl>
              <div className="mt-2 flex gap-4 border-t border-slate-100 pt-2 text-xs text-slate-600">
                <span><strong className="font-medium text-slate-500">Price:</strong> {product.sellingPrice == null ? '—' : product.sellingPrice}</span>
                <span className="truncate"><strong className="font-medium text-slate-500">Receipt:</strong> {product.receiptNumber || '—'}</span>
              </div>
            </article>
          ))}
        </div>

        <div className="hidden overflow-x-auto rounded-lg border border-slate-200 bg-white sm:block">
          <table className="w-full min-w-[680px] border-collapse text-left text-xs sm:text-sm">
            <thead className="bg-slate-100">
              <tr className="border-b border-slate-200">
                {['S/N','Items','Opening Stock','New Stock','Sales','Total Stock','Price','Receipt No.',''].map((heading, index) => <th key={index} className={`whitespace-nowrap px-2 py-2 font-semibold sm:px-2.5 ${heading === 'Total Stock' ? 'bg-slate-200' : ''} ${index === 1 ? 'min-w-[130px]' : ''}`}>{heading}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="9" className="px-3 py-8 text-center text-slate-500">Loading inventory...</td></tr>
              ) : displayedProducts.length === 0 ? (
                <tr><td colSpan="9" className="px-3 py-8 text-center text-slate-500">{lowStockOnly ? 'No items have low stock.' : search ? 'No products match your search.' : 'No inventory items yet.'}</td></tr>
              ) : displayedProducts.map((product, index) => (
                <tr key={product._id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                  <td className="px-2 py-1.5 text-slate-500 sm:px-2.5">{index + 1}</td>
                  <td className="max-w-[150px] truncate px-2 py-1.5 font-medium sm:px-2.5">{product.name}</td>
                  <td className="px-2 py-1.5 text-center sm:px-2.5">{product.openingStock}</td>
                  <td className="px-2 py-1.5 text-center sm:px-2.5">{product.totalNewStock}</td>
                  <td className="px-2 py-1.5 text-center sm:px-2.5">{product.totalSales}</td>
                  <td className="bg-slate-50 px-2 py-1.5 text-center font-bold sm:px-2.5">{product.currentStock}</td>
                  <td className="whitespace-nowrap px-2 py-1.5 sm:px-2.5">{product.sellingPrice == null ? '—' : product.sellingPrice}</td>
                  <td className="max-w-[100px] truncate whitespace-nowrap px-2 py-1.5 sm:px-2.5">{product.receiptNumber || '—'}</td>
                  <td className="px-1 py-1 text-right">
                    <button onClick={(event) => openProductMenu(product, event.currentTarget)} className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100" aria-label={`Options for ${product.name}`}><MoreVertical size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>

      <button onClick={() => setModal({ type: 'product' })} className="brand-button fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full shadow-lg sm:hidden" aria-label="Add item"><Plus size={26} /></button>

      {menu && (() => {
        const selected = products.find((product) => product._id === menu);
        if (!selected) return null;
        return (
          <>
            <button type="button" className="fixed inset-0 z-[55] cursor-default" onClick={() => setMenu(null)} aria-label="Close action menu" />
            <div style={{ top: menuPosition.top, left: menuPosition.left }} className="fixed z-[60] w-44 rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl">
              <button onClick={() => { setModal({ type: 'edit', product: selected }); setMenu(null); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"><Pencil size={16} />Edit Item</button>
              <button onClick={() => { setModal({ type: 'stock', product: selected }); setMenu(null); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"><PackagePlus size={16} />Add New Stock</button>
              <button onClick={() => { setModal({ type: 'sale', product: selected }); setMenu(null); }} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm hover:bg-slate-50"><ShoppingCart size={16} />Record Sale</button>
              <button onClick={() => removeProduct(selected)} className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-red-700 hover:bg-red-50"><Trash2 size={16} />Delete Item</button>
            </div>
          </>
        );
      })()}

      {modal?.type === 'product' && <ProductModal onClose={() => setModal(null)} onSaved={saved} />}
      {modal?.type === 'edit' && <ProductModal product={modal.product} onClose={() => setModal(null)} onSaved={saved} />}
      {(modal?.type === 'stock' || modal?.type === 'sale') && <StockModal product={modal.product} mode={modal.type} onClose={() => setModal(null)} onSaved={saved} />}
      {modal?.type === 'password' && <PasswordModal onClose={() => setModal(null)} onChanged={() => { setModal(null); setToast('Password changed. Logging out.'); setTimeout(logout, 500); }} />}

      {history && (
        <Modal title="Transaction History" onClose={() => setHistory(null)}>
          <div className="max-h-[65vh] space-y-2 overflow-y-auto">
            {history.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No transactions yet.</p> : history.map((item) => (
              <div key={item._id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex justify-between gap-3"><strong className="text-sm">{item.productNameSnapshot}</strong><span className="text-xs capitalize text-slate-500">{item.type.replace(/-/g, ' ')}</span></div>
                {item.quantity != null && <p className="mt-1 text-sm text-slate-600">Quantity: {item.quantity}{item.receiptNumber ? ` • Receipt: ${item.receiptNumber}` : ''}</p>}
                {item.details && <p className="mt-1 text-sm text-slate-600">{item.details}</p>}
                {item.actor && <p className="mt-1 text-xs text-slate-500">By {item.actor}</p>}
                <p className="mt-1 text-xs text-slate-400">{new Date(item.transactionDate).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {archived && (
        <Modal title="Archived Items" onClose={() => setArchived(null)}>
          <div className="max-h-[65vh] space-y-2 overflow-y-auto">
            {archived.length === 0 ? <p className="py-8 text-center text-sm text-slate-500">No archived items.</p> : archived.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{item.name}</p>
                  <p className="mt-1 text-xs text-slate-500">Available stock: {item.currentStock}</p>
                </div>
                <button onClick={() => restoreProduct(item)} className="flex shrink-0 items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">
                  <ArchiveRestore size={16} />Restore
                </button>
              </div>
            ))}
          </div>
        </Modal>
      )}
      {toast && <button onClick={() => setToast('')} className="brand-button fixed bottom-20 left-1/2 z-[60] -translate-x-1/2 rounded-lg px-4 py-2 text-sm shadow-lg sm:bottom-5">{toast}</button>}
    </div>
  );
}

export default function App() {
  const [auth, setAuth] = useState(null);
  const [setupRequired, setSetupRequired] = useState(null);
  const lastActivity = useRef(Date.now());

  useEffect(() => {
    async function check() {
      try {
        const status = await api('/auth/status');
        setSetupRequired(status.setupRequired);
        if (!status.setupRequired) {
          try { const me = await api('/auth/me'); setAuth(me.user); } catch { setAuth(null); }
        }
      } catch { setSetupRequired(false); }
    }
    check();
  }, []);

  useEffect(() => {
    if (!auth) return;
    lastActivity.current = Date.now();
    const update = () => { lastActivity.current = Date.now(); };
    ['mousedown','keydown','touchstart','scroll'].forEach((name) => window.addEventListener(name, update, { passive: true }));
    const timer = setInterval(() => {
      if (Date.now() - lastActivity.current >= 5 * 60 * 1000) {
        api('/auth/logout', { method: 'POST', body: '{}' }).catch(() => {});
        setAuth(null);
      }
    }, 1000);
    return () => {
      ['mousedown','keydown','touchstart','scroll'].forEach((name) => window.removeEventListener(name, update));
      clearInterval(timer);
    };
  }, [auth]);

  if (setupRequired === null) return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  if (!auth) return <AuthScreen setupRequired={setupRequired} onAuthenticated={(user) => { setAuth(user); setSetupRequired(false); }} />;
  return <Inventory />;
}

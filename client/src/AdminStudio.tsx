import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { io } from 'socket.io-client';
import { API_BASE, API_ORIGIN, SOCKET_URL } from './apiConfig';
import {
  LayoutDashboard,
  ShoppingBag,
  Coffee,
  FolderKanban,
  Tag,
  Truck,
  Store,
  UserCircle,
  Search,
  Sun,
  Moon,
  LogOut,
  Plus,
  Edit3,
  Trash2,
  Eye,
  MessageCircle,
  Printer,
  CheckCircle2,
  AlertCircle,
  Upload,
  X,
  Menu,
  ChevronRight,
  Phone,
  MapPin,
  Clock,
  Users,
  TrendingUp,
  ShieldCheck,
  Lock,
  Sparkles,
  Wifi,
  WifiOff,
  FileImage,
  PackageCheck,
  RefreshCw,
  LayoutGrid,
  List,
  Gift,
  BarChart3,
  Check,
  Ban,
  CalendarDays,
  Power,
  Image as ImageIcon,
} from 'lucide-react';

const ASSET_BASE = API_ORIGIN;

const resolveImg = (src?: string) => {
  if (!src) return '';
  if (src.startsWith('http') || src.startsWith('data:') || src.startsWith('blob:') || src.startsWith('/assets/') || src.startsWith('/images/')) {
    return src;
  }
  return `${ASSET_BASE}${src.startsWith('/') ? '' : '/'}${src}`;
};

const getAdminInitials = (name?: string, username?: string) => {
  const source = String(name || username || 'Admin').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? `${parts[0][0]}${parts[parts.length - 1][0]}` : source.slice(0, 2)).toUpperCase();
};

function AdminProfileAvatar({ name, username, avatar, size = 40 }: any) {
  const [imageFailed, setImageFailed] = useState(false);
  useEffect(() => setImageFailed(false), [avatar]);
  const imageUrl = resolveImg(avatar);

  return imageUrl && !imageFailed ? (
    <img src={imageUrl} alt={`${name || 'Administrator'} profile`} onError={() => setImageFailed(true)}
      style={{ width: size, height: size, borderRadius: 12, objectFit: 'cover', display: 'block', flexShrink: 0 }} />
  ) : (
    <span aria-hidden="true" style={{ width: size, height: size, borderRadius: 12, display: 'grid', placeItems: 'center', background: '#2B1D18', color: '#FAF5ED', fontWeight: 800, flexShrink: 0 }}>
      {getAdminInitials(name, username)}
    </span>
  );
}

const uploadedImageFileIds = new Map<string, string>();
const imageReferenceFields: Record<string, string> = {
  image: 'imageFileId',
  avatar: 'avatarFileId',
  logo: 'logoFileId',
  heroImage: 'heroImageFileId',
  storefrontImage: 'storefrontImageFileId',
  adminLogo: 'adminLogoFileId',
  favicon: 'faviconFileId',
};

const attachImageFileIds = (body: string) => {
  try {
    const data = JSON.parse(body);
    for (const [urlField, fileIdField] of Object.entries(imageReferenceFields)) {
      if (typeof data[urlField] !== 'string') continue;
      const pendingFileId = uploadedImageFileIds.get(data[urlField]);
      if (pendingFileId) data[fileIdField] = pendingFileId;
      else if (!data[urlField]) data[fileIdField] = '';
    }
    return JSON.stringify(data);
  } catch {
    return body;
  }
};

const adminRequest = async (endpoint: string, options: RequestInit = {}) => {
  const token = localStorage.getItem('sip-admin-token');
  const isForm = options.body instanceof FormData;
  const body = typeof options.body === 'string' ? attachImageFileIds(options.body) : options.body;
  const headers: Record<string, string> = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(!isForm ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers as Record<string, string>),
  };

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, body, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err: any = new Error(data.message || 'Request failed');
    err.status = res.status;
    throw err;
  }
  return data;
};

const SipTeaLogo = ({ size = 40 }: { size?: number }) => (
  <img src="/assets/sip-tea-logo.png" alt="SIP TEA" width={size} height={size} style={{ objectFit: 'contain' }} />
);

const OfferBadge = ({ status }: { status: string }) => {
  const styles: Record<string, React.CSSProperties> = {
    Active: { background: 'rgba(16, 185, 129, 0.14)', color: '#047857', borderColor: 'rgba(16, 185, 129, 0.3)' },
    Scheduled: { background: 'rgba(197, 139, 85, 0.18)', color: '#8A5A2B', borderColor: 'rgba(197, 139, 85, 0.4)' },
    Expired: { background: 'rgba(120, 113, 108, 0.14)', color: '#57534E', borderColor: 'rgba(120, 113, 108, 0.3)' },
    Disabled: { background: 'rgba(120, 113, 108, 0.14)', color: '#57534E', borderColor: 'rgba(120, 113, 108, 0.3)' },
  };
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        border: '1px solid',
        ...(styles[status] || styles.Expired),
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor' }} />
      {status}
    </span>
  );
};

export default function AdminStudio({ settings: initialSettings, onRefresh, toast: parentToast }: any) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('sip-admin-token'));
  const [me, setMe] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('sip-admin-theme') === 'dark');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [socketConnected, setSocketConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  const [orders, setOrders] = useState<any[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [businessSettings, setBusinessSettings] = useState<any>(initialSettings || {});

  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [productModal, setProductModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: any }>({
    open: false,
    mode: 'add',
    data: null,
  });
  const [categoryModal, setCategoryModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: any }>({
    open: false,
    mode: 'add',
    data: null,
  });
  const [offerModal, setOfferModal] = useState<{ open: boolean; mode: 'add' | 'edit'; data: any }>({
    open: false,
    mode: 'add',
    data: null,
  });
  const [confirmState, setConfirmState] = useState<any>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    danger: true,
    onConfirm: null,
  });

  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' }[]>([]);
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    if (parentToast) parentToast(message);
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 3400);
  };

  const toggleTheme = () => {
    setDarkMode((prev) => {
      const next = !prev;
      localStorage.setItem('sip-admin-theme', next ? 'dark' : 'light');
      document.documentElement.dataset.adminTheme = next ? 'dark' : 'light';
      return next;
    });
  };

  const logout = () => {
    localStorage.removeItem('sip-admin-token');
    setToken(null);
    setMe(null);
  };

  const loadAll = async () => {
    if (!token) return;
    try {
      const [meRes, ordersRes, productsRes, categoriesRes, offersRes, settingsRes] = await Promise.all([
        adminRequest('/auth/me'),
        adminRequest('/admin/orders'),
        adminRequest('/admin/products'),
        adminRequest('/admin/categories'),
        adminRequest('/admin/offers'),
        adminRequest('/public/settings'),
      ]);
      setMe(meRes.admin);
      setOrders(Array.isArray(ordersRes) ? ordersRes : []);
      setProducts(Array.isArray(productsRes) ? productsRes : []);
      setCategories(Array.isArray(categoriesRes) ? categoriesRes : []);
      setOffers(Array.isArray(offersRes) ? offersRes : []);
      setBusinessSettings(settingsRes || {});
    } catch (err: any) {
      if (err.status === 401) {
        logout();
      } else {
        notify(err.message || 'Unable to load admin studio data.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      loadAll();
      const socket = io(SOCKET_URL, { auth: { token } });
      socket.on('connect', () => setSocketConnected(true));
      socket.on('disconnect', () => setSocketConnected(false));
      ['order:created', 'order:updated', 'product:changed', 'category:changed', 'offer:changed', 'settings:changed', 'admin:updated'].forEach(
        (ev) => socket.on(ev, loadAll)
      );
      return () => {
        socket.disconnect();
      };
    } else {
      setLoading(false);
    }
  }, [token]);

  const uploadImage = async (file: File): Promise<string> => {
    const fd = new FormData();
    fd.append('image', file);
    const res = await adminRequest('/admin/upload', { method: 'POST', body: fd });
    if (res.fileId && res.url) uploadedImageFileIds.set(res.url, res.fileId);
    return res.url;
  };

  const deleteImage = async (fileId: string) => adminRequest('/admin/upload', {
    method: 'DELETE',
    body: JSON.stringify({ fileId }),
  });

  if (!token) {
    return (
      <AdminLoginScreen
        onSuccess={(newToken: string, adminUser: any) => {
          localStorage.setItem('sip-admin-token', newToken);
          setToken(newToken);
          setMe(adminUser);
        }}
      />
    );
  }

  const palette = darkMode
    ? {
        bg: '#1A110E',
        sidebar: '#221612',
        card: '#261914',
        cardAlt: '#1F1410',
        text: '#FAF5ED',
        muted: '#B5A498',
        border: '#493126',
        primary: '#C58B55',
        primaryText: '#2B1D18',
      }
    : {
        bg: '#FAF5ED',
        sidebar: '#FFFFFF',
        card: '#FFFFFF',
        cardAlt: '#FAF5ED',
        text: '#2B1D18',
        muted: '#82766D',
        border: '#E9DED2',
        primary: '#2B1D18',
        primaryText: '#FAF5ED',
      };

  const formatMoney = (val: any) => `$${Number(val || 0).toFixed(2)}`;
  const formatDateTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso || '';
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const openWhatsApp = (order: any) => {
    const phone = String(order.customer?.phone || '').replace(/[^\d]/g, '');
    const itemsText = (order.items || [])
      .map((i: any) => `• ${i.quantity}x ${i.name} (${i.size || 'medium'})`)
      .join('\n');
    const fulfillment =
      order.type === 'delivery'
        ? `Delivery (${order.deliveryMethod || 'Delivery'}) — ${order.deliveryAddress || ''}`
        : 'Counter Pickup';
    const text = encodeURIComponent(
      `Hello ${order.customer?.name || 'Customer'},\nGreetings from *${businessSettings.businessName || 'SIP TEA'}*!\n\nOrder *#${order.orderNumber}*\n${fulfillment}\n\n${itemsText}\n\nTotal: *${formatMoney(order.total)}*\nThank you for sipping with us!`
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  };

  const printOrderReceipt = (order: any) => {
    const win = window.open('', '_blank', 'width=420,height=650');
    if (!win) return notify('Allow popups to print order receipts.', 'error');
    const rows = (order.items || [])
      .map(
        (item: any) => `
      <tr>
        <td style="padding:6px 0;border-bottom:1px dashed #ccc;">
          <strong>${item.quantity}x ${item.name}</strong><br/>
          <span style="font-size:11px;color:#555;">${[item.size, item.sweetness, item.ice].filter(Boolean).join(' • ')}</span>
        </td>
        <td style="padding:6px 0;border-bottom:1px dashed #ccc;text-align:right;vertical-align:top;">
          ${formatMoney(item.lineTotal ?? item.unitPrice * item.quantity)}
        </td>
      </tr>`
      )
      .join('');

    win.document.write(`
      <html>
        <head><title>Receipt #${order.orderNumber}</title></head>
        <body style="font-family:monospace;padding:20px;color:#2B1D18;max-width:340px;margin:0 auto;">
          <div style="text-align:center;border-bottom:2px solid #2B1D18;padding-bottom:12px;margin-bottom:12px;">
            <h2 style="margin:0;letter-spacing:2px;">${businessSettings.businessName || 'SIP TEA'}</h2>
            <p style="margin:4px 0 0;font-size:11px;">${businessSettings.tagline || 'TEA & GOOD MOOD'}</p>
          </div>
          <p style="font-size:12px;margin:4px 0;"><strong>Order:</strong> #${order.orderNumber}</p>
          <p style="font-size:12px;margin:4px 0;"><strong>Date:</strong> ${formatDateTime(order.createdAt)}</p>
          <p style="font-size:12px;margin:4px 0;"><strong>Customer:</strong> ${order.customer?.name || ''}</p>
          <p style="font-size:12px;margin:4px 0;"><strong>Phone:</strong> ${order.customer?.phone || ''}</p>
          <p style="font-size:12px;margin:4px 0;"><strong>Type:</strong> ${order.type === 'delivery' ? `${order.deliveryMethod || 'Delivery'}` : 'Pickup'}</p>
          ${order.deliveryAddress ? `<p style="font-size:12px;margin:4px 0;"><strong>Address:</strong> ${order.deliveryAddress}</p>` : ''}
          <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:12px;">${rows}</table>
          <div style="font-size:12px;text-align:right;">
            <div>Subtotal: ${formatMoney(order.subtotal)}</div>
            ${Number(order.discount) > 0 ? `<div>Discount: -${formatMoney(order.discount)}</div>` : ''}
            <div>Delivery: ${formatMoney(order.deliveryFee || 0)}</div>
            <div style="font-size:15px;font-weight:bold;margin-top:6px;">TOTAL: ${formatMoney(order.total)}</div>
          </div>
          <p style="text-align:center;font-size:11px;margin-top:24px;">Thank you for sipping with us!</p>
          <script>window.onload = () => { window.print(); window.close(); };</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.length },
    { id: 'products', label: 'Menu Products', icon: Coffee },
    { id: 'categories', label: 'Categories', icon: FolderKanban },
    { id: 'offers', label: 'Offers', icon: Tag },
    { id: 'delivery', label: 'Delivery Settings', icon: Truck },
    { id: 'business', label: 'Business Settings', icon: Store },
    { id: 'profile', label: 'Profile & Account', icon: UserCircle },
  ];

  const currentNav = navItems.find((n) => n.id === activeTab) || navItems[0];

  const activeOffersCount = useMemo(() => {
    const now = new Date();
    return offers.filter((o) => {
      if (!o.active) return false;
      if (o.startsAt && now < new Date(o.startsAt)) return false;
      if (o.endsAt && now > new Date(o.endsAt)) return false;
      return true;
    }).length;
  }, [offers]);

  const handleGlobalSearch = (val: string) => {
    setGlobalSearch(val);
    if (val.trim() && !['orders', 'products', 'categories', 'offers'].includes(activeTab)) {
      if (val.toUpperCase().startsWith('SIP-') || /^\+?\d+$/.test(val.trim())) {
        setActiveTab('orders');
      } else {
        setActiveTab('products');
      }
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        backgroundColor: palette.bg,
        color: palette.text,
        fontFamily: "'Inter', system-ui, -apple-system, sans-serif",
      }}
    >
      <style>{`
        .siptea-studio * { box-sizing: border-box; }
        .siptea-btn { cursor: pointer; transition: all 0.16s ease; border: none; font-family: inherit; }
        .siptea-btn:hover { opacity: 0.92; }
        .siptea-input {
          width: 100%;
          padding: 10px 14px;
          border-radius: 12px;
          border: 1px solid ${palette.border};
          background: ${palette.card};
          color: ${palette.text};
          font-size: 14px;
          outline: none;
        }
        .siptea-input:focus { border-color: #C58B55; }
        .siptea-card {
          background: ${palette.card};
          border: 1px solid ${palette.border};
          border-radius: 18px;
        }
        @media (max-width: 1023px) {
          .siptea-sidebar {
            position: fixed !important;
            top: 0; left: 0; bottom: 0;
            z-index: 50;
            transform: translateX(${mobileMenuOpen ? '0' : '-100%'});
          }
          .siptea-mobile-btn { display: inline-flex !important; }
        }
        @media (max-width: 640px) {
          .siptea-studio > header { padding: 10px 12px !important; gap: 8px !important; }
          .siptea-studio > header > div:first-child { min-width: 0; flex: 1; }
          .siptea-studio > header > div:first-child h2 { font-size: 17px !important; }
          .siptea-studio > header > div:last-child { flex: 0 0 auto; gap: 7px !important; }
          .siptea-studio > header > div:last-child > div,
          .siptea-studio > header > div:last-child > a { display: none !important; }
          .siptea-studio > main { padding: 18px 14px !important; }
        }
        @media (max-width: 390px) {
          .siptea-studio .siptea-profile-chip { gap: 6px !important; padding: 4px 8px 4px 5px !important; font-size: 12px !important; }
          .siptea-studio .siptea-profile-chip > span:first-child { width: 34px !important; height: 34px !important; border-radius: 10px !important; }
        }
      `}</style>

      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(43, 29, 24, 0.6)',
            zIndex: 40,
          }}
        />
      )}

      {/* LEFT SIDEBAR */}
      <aside
        className={`siptea-sidebar siptea-studio ${activeTab === 'offers' ? 'offers-admin-sidebar' : ''}`}
        style={{
          width: 276,
          flexShrink: 0,
          position: 'sticky',
          top: 0,
          height: '100vh',
          display: 'flex',
          flexDirection: 'column',
          background: palette.sidebar,
          borderRight: `1px solid ${palette.border}`,
          transition: 'transform 0.2s ease',
        }}
      >
        <div
          style={{
            padding: '20px 22px',
            borderBottom: `1px solid ${palette.border}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {businessSettings.adminLogo || businessSettings.logo ? (
              <img
                src={resolveImg(businessSettings.adminLogo || businessSettings.logo)}
                alt="SIP TEA"
                style={{ width: 40, height: 40, borderRadius: 12, objectFit: 'cover' }}
              />
            ) : (
              <SipTeaLogo size={40} />
            )}
            <div>
              <div style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em' }}>SIP TEA</div>
              <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: '#C58B55', marginTop: 2 }}>
                ADMIN STUDIO
              </div>
            </div>
          </div>
          {mobileMenuOpen && (
            <button
              className="siptea-btn"
              onClick={() => setMobileMenuOpen(false)}
              style={{ background: 'transparent', color: palette.text, padding: 6 }}
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav style={{ flex: 1, overflowY: 'auto', padding: '16px 14px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                className={`siptea-btn ${active ? 'admin-nav-active' : ''}`}
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '11px 14px',
                  borderRadius: 12,
                  fontSize: 14,
                  fontWeight: active ? 700 : 500,
                  background: active ? '#2B1D18' : 'transparent',
                  color: active ? '#FAF5ED' : palette.text,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <Icon size={17} color={active ? '#C58B55' : '#82766D'} />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 11,
                      fontWeight: 700,
                      background: active ? '#C58B55' : 'rgba(197, 139, 85, 0.16)',
                      color: active ? '#2B1D18' : '#C58B55',
                    }}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div style={{ padding: 16, borderTop: `1px solid ${palette.border}` }}>
          <div
            onClick={() => setActiveTab('profile')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: 10,
              borderRadius: 12,
              cursor: 'pointer',
            }}
          >
            {me?.avatar ? (
              <img
                src={resolveImg(me.avatar)}
                alt={me.name}
                style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '1px solid #C58B55' }}
              />
            ) : (
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: '50%',
                  background: '#493126',
                  color: '#FAF5ED',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: 13,
                  flexShrink: 0,
                }}
              >
                {(me?.name || 'Admin')
                  .split(' ')
                  .map((n: string) => n[0])
                  .join('')
                  .slice(0, 2)
                  .toUpperCase()}
              </div>
            )}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: 13.5, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {me?.name || 'SIP TEA Admin'}
              </div>
              <div style={{ fontSize: 12, color: palette.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {me?.email || me?.username || 'admin@siptea.cafe'}
              </div>
            </div>
          </div>

          <button
            className="siptea-btn"
            onClick={() =>
              setConfirmState({
                open: true,
                title: 'Sign out of Admin Studio?',
                message: 'You will be logged out of your current SIP TEA administrator session.',
                confirmLabel: 'Logout',
                danger: true,
                onConfirm: () => {
                  setConfirmState((s: any) => ({ ...s, open: false }));
                  logout();
                },
              })
            }
            style={{
              marginTop: 8,
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              padding: '10px 14px',
              borderRadius: 12,
              border: `1px solid ${palette.border}`,
              background: 'transparent',
              color: palette.text,
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="siptea-studio" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <header
          style={{
            position: 'relative',
            zIndex: 20,
            flexShrink: 0,
            padding: '14px 28px',
            borderBottom: `1px solid ${palette.border}`,
            background: palette.bg,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button
              className="siptea-btn siptea-mobile-btn"
              aria-label="Open Admin navigation"
              onClick={() => setMobileMenuOpen(true)}
              style={{
                display: 'none',
                padding: 8,
                borderRadius: 10,
                border: `1px solid ${palette.border}`,
                background: palette.card,
                color: palette.text,
              }}
            >
              <Menu size={20} />
            </button>
            <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.02em' }}>{currentNav.label}</h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative', width: 260 }}>
              <Search
                size={15}
                color="#82766D"
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                className="siptea-input"
                value={globalSearch}
                onChange={(e) => handleGlobalSearch(e.target.value)}
                placeholder="Search drinks, orders, phones..."
                style={{ paddingLeft: 36 }}
              />
            </div>

            <div
              title={socketConnected ? 'Live backend connected' : 'Connecting...'}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 600,
                background: socketConnected ? 'rgba(16,185,129,0.12)' : 'rgba(120,113,108,0.12)',
                color: socketConnected ? '#059669' : '#78716C',
              }}
            >
              {socketConnected ? <Wifi size={14} /> : <WifiOff size={14} />}
              <span>Live</span>
            </div>

            <button
              className="siptea-btn"
              onClick={toggleTheme}
              title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              style={{
                padding: 10,
                borderRadius: 12,
                border: `1px solid ${palette.border}`,
                background: palette.card,
                color: darkMode ? '#C58B55' : '#493126',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              {darkMode ? <Sun size={17} /> : <Moon size={17} />}
            </button>

            <button
              type="button"
              className="siptea-btn siptea-profile-chip"
              aria-label={`Open ${(me?.name || me?.username || 'Admin')} profile and account settings`}
              onClick={() => setActiveTab('profile')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '5px 12px 5px 6px',
                borderRadius: 16,
                border: `1px solid ${palette.border}`,
                background: palette.card,
                color: palette.text,
                fontSize: 14,
                fontWeight: 600,
                whiteSpace: 'nowrap',
              }}
            >
              <AdminProfileAvatar name={me?.name} username={me?.username} avatar={me?.avatar} />
              <span className="siptea-profile-name">{me?.name || me?.username || 'Admin'}</span>
            </button>
          </div>
        </header>

        <main style={{ flex: 1, minWidth: 0, padding: '28px', maxWidth: 1400, width: '100%', margin: '0 auto', position: 'relative' }}>
          {loading ? (
            <div style={{ padding: 60, textAlign: 'center', color: palette.muted }}>Loading SIP TEA Studio...</div>
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewSection
                  orders={orders}
                  products={products}
                  categories={categories}
                  activeOffersCount={activeOffersCount}
                  palette={palette}
                  formatMoney={formatMoney}
                  formatDateTime={formatDateTime}
                  onOpenAddDrink={() =>
                    setProductModal({
                      open: true,
                      mode: 'add',
                      data: {
                        name: '',
                        category: categories[0]?._id || '',
                        description: '',
                        prices: { small: 0, medium: 0, large: 0 },
                        stockQuantity: null,
                        available: false,
                        active: true,
                        image: '',
                      },
                    })
                  }
                  onViewOrder={(ord: any) => setSelectedOrder(ord)}
                  onOpenWhatsApp={openWhatsApp}
                  onGoToOrders={() => setActiveTab('orders')}
                />
              )}

              {activeTab === 'orders' && (
                <OrdersSection
                  orders={orders}
                  globalSearch={globalSearch}
                  palette={palette}
                  formatMoney={formatMoney}
                  formatDateTime={formatDateTime}
                  onSelectOrder={(ord: any) => setSelectedOrder(ord)}
                  onOpenWhatsApp={openWhatsApp}
                  onPrintOrder={printOrderReceipt}
                  onRefresh={loadAll}
                />
              )}

              {activeTab === 'products' && (
                <ProductsSection
                  products={products}
                  categories={categories}
                  globalSearch={globalSearch}
                  palette={palette}
                  formatMoney={formatMoney}
                  notify={notify}
                  productModal={productModal}
                  setProductModal={setProductModal}
                  uploadImage={uploadImage}
                  deleteImage={deleteImage}
                  onReload={loadAll}
                  setConfirmState={setConfirmState}
                />
              )}

              {activeTab === 'categories' && (
                <CategoriesSection
                  categories={categories}
                  products={products}
                  palette={palette}
                  notify={notify}
                  categoryModal={categoryModal}
                  setCategoryModal={setCategoryModal}
                  uploadImage={uploadImage}
                  deleteImage={deleteImage}
                  onReload={loadAll}
                  setConfirmState={setConfirmState}
                />
              )}

              {activeTab === 'offers' && (
                <OffersSection
                  offers={offers}
                  products={products}
                  categories={categories}
                  loading={loading}
                  palette={palette}
                  formatMoney={formatMoney}
                  formatDateTime={formatDateTime}
                  notify={notify}
                  offerModal={offerModal}
                  setOfferModal={setOfferModal}
                  uploadImage={uploadImage}
                  deleteImage={deleteImage}
                  onReload={loadAll}
                  setConfirmState={setConfirmState}
                />
              )}

              {activeTab === 'delivery' && (
                <DeliverySection
                  settings={businessSettings}
                  palette={palette}
                  notify={notify}
                  onSaved={(updated: any) => {
                    setBusinessSettings(updated);
                    if (onRefresh) onRefresh();
                  }}
                />
              )}

              {activeTab === 'business' && (
                <BusinessSection
                  settings={businessSettings}
                  palette={palette}
                  notify={notify}
                  uploadImage={uploadImage}
                  onSaved={(updated: any) => {
                    setBusinessSettings(updated);
                    if (onRefresh) onRefresh();
                  }}
                />
              )}

              {activeTab === 'profile' && (
                <ProfileSection
                  me={me}
                  palette={palette}
                  notify={notify}
                  uploadImage={uploadImage}
                  onProfileUpdated={(updated: any) => setMe(updated)}
                  onLogout={logout}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* ORDER DETAILS DRAWER */}
      {selectedOrder && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedOrder(null);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(43, 29, 24, 0.6)',
            display: 'flex',
            justifyContent: 'flex-end',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 520,
              height: '100%',
              overflowY: 'auto',
              background: palette.card,
              borderLeft: `1px solid ${palette.border}`,
              padding: 26,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div
                style={{
                  paddingBottom: 16,
                  borderBottom: `1px solid ${palette.border}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.15em', color: '#C58B55' }}>
                    ORDER DETAILS
                  </span>
                  <h3 style={{ margin: '4px 0 0', fontSize: 21, fontWeight: 800 }}>#{selectedOrder.orderNumber}</h3>
                  <small style={{ color: palette.muted }}>{formatDateTime(selectedOrder.createdAt)}</small>
                </div>
                <button
                  className="siptea-btn"
                  onClick={() => setSelectedOrder(null)}
                  style={{
                    padding: 8,
                    borderRadius: 10,
                    border: `1px solid ${palette.border}`,
                    background: 'transparent',
                    color: palette.text,
                  }}
                >
                  <X size={18} />
                </button>
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 14,
                  background: palette.cardAlt,
                  border: `1px solid ${palette.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 11, fontWeight: 700, color: '#C58B55', textTransform: 'uppercase' }}>
                  Customer & Fulfillment
                </span>
                <strong style={{ fontSize: 16 }}>{selectedOrder.customer?.name}</strong>
                <span style={{ fontSize: 13.5, color: palette.muted, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Phone size={14} /> {selectedOrder.customer?.phone}
                </span>
                <span style={{ fontSize: 13.5, color: palette.muted, display: 'flex', alignItems: 'flex-start', gap: 6 }}>
                  <MapPin size={14} style={{ marginTop: 2 }} />
                  <span>
                    <strong style={{ color: palette.text }}>
                      {selectedOrder.type === 'delivery' ? selectedOrder.deliveryMethod || 'Delivery' : 'Pickup'}:
                    </strong>{' '}
                    {selectedOrder.type === 'delivery' ? selectedOrder.deliveryAddress : 'In-Store Counter Pickup'}
                  </span>
                </span>
                {selectedOrder.instructions && (
                  <span style={{ fontSize: 12.5, color: palette.muted }}>Note: {selectedOrder.instructions}</span>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#C58B55', textTransform: 'uppercase' }}>
                  Ordered Drinks ({selectedOrder.items?.length || 0})
                </span>
                {(selectedOrder.items || []).map((item: any, idx: number) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      gap: 14,
                      padding: 12,
                      borderRadius: 14,
                      border: `1px solid ${palette.border}`,
                      alignItems: 'center',
                    }}
                  >
                    <img
                      src={resolveImg(item.image || item.product?.image) || '/assets/drink-brown-sugar.jpg'}
                      alt={item.name}
                      style={{ width: 68, height: 68, borderRadius: 12, objectFit: 'cover', flexShrink: 0 }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <strong style={{ fontSize: 14 }}>{item.name}</strong>
                        <strong style={{ fontSize: 14 }}>
                          {formatMoney(item.lineTotal ?? item.unitPrice * item.quantity)}
                        </strong>
                      </div>
                      <div style={{ fontSize: 12, color: palette.muted, marginTop: 4 }}>
                        {[item.size, item.sweetness && `${item.sweetness} sweet`, item.ice && `${item.ice} ice`]
                          .filter(Boolean)
                          .join(' • ')}
                      </div>
                      {item.addons?.length > 0 && (
                        <div style={{ fontSize: 11.5, color: '#C58B55', marginTop: 2 }}>
                          + {item.addons.map((a: any) => a.name).join(', ')}
                        </div>
                      )}
                      <div style={{ fontSize: 12, color: palette.muted, marginTop: 4 }}>
                        Qty: {item.quantity} × {formatMoney(item.unitPrice)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div
                style={{
                  padding: 16,
                  borderRadius: 14,
                  border: `1px solid ${palette.border}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: 14,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: palette.muted }}>Subtotal</span>
                  <span>{formatMoney(selectedOrder.subtotal)}</span>
                </div>
                {Number(selectedOrder.discount) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#059669' }}>
                    <span>Discount</span>
                    <span>-{formatMoney(selectedOrder.discount)}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: palette.muted }}>Delivery Fee</span>
                  <span>{formatMoney(selectedOrder.deliveryFee || 0)}</span>
                </div>
                <div
                  style={{
                    paddingTop: 10,
                    borderTop: `1px solid ${palette.border}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 16,
                    fontWeight: 800,
                  }}
                >
                  <span>Total</span>
                  <span style={{ color: '#C58B55' }}>{formatMoney(selectedOrder.total)}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                paddingTop: 18,
                marginTop: 20,
                borderTop: `1px solid ${palette.border}`,
                display: 'flex',
                gap: 12,
              }}
            >
              <button
                className="siptea-btn"
                onClick={() => openWhatsApp(selectedOrder)}
                style={{
                  flex: 1,
                  padding: '12px 16px',
                  borderRadius: 12,
                  background: '#25D366',
                  color: '#112318',
                  fontWeight: 700,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                }}
              >
                <MessageCircle size={17} />
                Open in WhatsApp
              </button>
              <button
                className="siptea-btn"
                onClick={() => printOrderReceipt(selectedOrder)}
                style={{
                  padding: '12px 16px',
                  borderRadius: 12,
                  border: `1px solid ${palette.border}`,
                  background: 'transparent',
                  color: palette.text,
                  fontWeight: 600,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Printer size={16} />
                Print
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL */}
      {confirmState.open && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 70,
            background: 'rgba(43, 29, 24, 0.6)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <div className="siptea-card" style={{ maxWidth: 420, width: '100%', padding: 24 }}>
            <div style={{ display: 'flex', gap: 14 }}>
              <div
                style={{
                  padding: 10,
                  borderRadius: 12,
                  background: 'rgba(225, 29, 72, 0.14)',
                  color: '#E11D48',
                  height: 'fit-content',
                }}
              >
                <AlertCircle size={20} />
              </div>
              <div>
                <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{confirmState.title}</h4>
                <p style={{ margin: '6px 0 0', fontSize: 13.5, color: palette.muted, lineHeight: 1.5 }}>
                  {confirmState.message}
                </p>
              </div>
            </div>
            <div style={{ marginTop: 22, display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                className="siptea-btn"
                onClick={() => setConfirmState((s: any) => ({ ...s, open: false }))}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  border: `1px solid ${palette.border}`,
                  background: 'transparent',
                  color: palette.text,
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>
              <button
                className="siptea-btn"
                onClick={confirmState.onConfirm}
                style={{
                  padding: '9px 16px',
                  borderRadius: 10,
                  background: '#E11D48',
                  color: '#FFFFFF',
                  fontWeight: 700,
                }}
              >
                {confirmState.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOASTS */}
      <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 80, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {toasts.map((t) => (
          <div
            key={t.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '12px 16px',
              borderRadius: 12,
              background: t.type === 'error' ? '#881337' : '#2B1D18',
              color: '#FAF5ED',
              border: '1px solid rgba(197,139,85,0.4)',
              fontSize: 13.5,
              fontWeight: 600,
            }}
          >
            {t.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} color="#C58B55" />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   1. OVERVIEW DASHBOARD (WHATSAPP-FIRST — NO PENDING/PREPARING/COMPLETED)
============================================================================ */
function OverviewSection({
  orders,
  products,
  categories,
  activeOffersCount,
  palette,
  formatMoney,
  formatDateTime,
  onOpenAddDrink,
  onViewOrder,
  onOpenWhatsApp,
  onGoToOrders,
}: any) {
  const [range, setRange] = useState<'Daily' | 'Weekly' | 'Monthly'>('Daily');

  const todayCount = useMemo(() => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    return orders.filter((o: any) => new Date(o.createdAt) >= start).length;
  }, [orders]);

  const customersCount = useMemo(() => {
    const phones = new Set(orders.map((o: any) => o.customer?.phone).filter(Boolean));
    return phones.size;
  }, [orders]);

  const volumeSeries = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const count = range === 'Monthly' ? 6 : 7;
    const first = new Date(today);
    if (range === 'Daily') first.setDate(first.getDate() - 6);
    else if (range === 'Weekly') first.setDate(first.getDate() - ((first.getDay() + 6) % 7) - 42);
    else {
      first.setDate(1);
      first.setMonth(first.getMonth() - 5);
    }
    return Array.from({ length: count }, (_, idx) => {
      const from = new Date(first);
      if (range === 'Daily') from.setDate(first.getDate() + idx);
      else if (range === 'Weekly') from.setDate(first.getDate() + idx * 7);
      else from.setMonth(first.getMonth() + idx);
      const to = new Date(from);
      if (range === 'Daily') to.setDate(from.getDate() + 1);
      else if (range === 'Weekly') to.setDate(from.getDate() + 7);
      else to.setMonth(from.getMonth() + 1);
      const matching = orders.filter((o: any) => {
        const d = new Date(o.createdAt);
        return Number.isFinite(d.getTime()) && d >= from && d < to;
      });
      const label =
        range === 'Daily'
          ? from.toLocaleDateString(undefined, { weekday: 'short' })
          : from.toLocaleDateString(undefined, { month: 'short', day: range === 'Weekly' ? 'numeric' : undefined });
      return {
        label,
        orders: matching.length,
        cups: matching.reduce(
          (sum: number, o: any) => sum + (o.items || []).reduce((n: number, i: any) => n + (Number(i.quantity) || 0), 0),
          0
        ),
      };
    });
  }, [orders, range]);

  const maxOrders = Math.max(...volumeSeries.map((v) => v.orders), 1);

  const popularDrinks = useMemo(() => {
    const map = new Map<string, any>();
    orders.forEach((o: any) =>
      (o.items || []).forEach((item: any) => {
        const name = item.name || item.product?.name;
        if (!name) return;
        const prev = map.get(name) || { name, image: item.image || item.product?.image, count: 0 };
        prev.count += Number(item.quantity) || 0;
        map.set(name, prev);
      })
    );
    return [...map.values()].sort((a, b) => b.count - a.count).slice(0, 4);
  }, [orders]);

  const kpis = [
    { label: "Today's Orders", value: todayCount, sub: `${orders.length} total saved orders`, icon: ShoppingBag },
    {
      label: 'Total Products',
      value: products.length,
      sub: `${products.filter((p: any) => p.available).length} available in ${categories.length} categories`,
      icon: Coffee,
    },
    { label: 'Total Customers', value: customersCount, sub: 'Unique customer phone numbers', icon: Users },
    { label: 'Active Offers', value: activeOffersCount, sub: 'Live promotional campaigns', icon: Sparkles },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <div
        className="siptea-card"
        style={{
          padding: 26,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div>
          <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.2em', color: '#C58B55' }}>
            SIP TEA • TEA & GOOD MOOD
          </span>
          <h3 style={{ margin: '6px 0 0', fontSize: 26, fontWeight: 800 }}>Welcome back to SIP TEA Admin</h3>
          <p style={{ margin: '6px 0 0', fontSize: 14, color: palette.muted }}>
            Manage your business with ease and power.
          </p>
        </div>
        <button
          className="siptea-btn"
          onClick={onOpenAddDrink}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 20px',
            borderRadius: 12,
            background: '#2B1D18',
            color: '#FAF5ED',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          <Plus size={17} color="#C58B55" />
          Add Drink
        </button>
      </div>

      {/* 4 KPI CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
        {kpis.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="siptea-card" style={{ padding: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13.5, fontWeight: 600, color: palette.muted }}>{stat.label}</span>
                <div style={{ padding: 10, borderRadius: 12, background: 'rgba(197, 139, 85, 0.15)', color: '#C58B55' }}>
                  <Icon size={17} />
                </div>
              </div>
              <div style={{ marginTop: 12, fontSize: 30, fontWeight: 800 }}>{stat.value}</div>
              <div style={{ marginTop: 6, fontSize: 12, color: palette.muted }}>{stat.sub}</div>
            </div>
          );
        })}
      </div>

      {/* RECENT ORDERS (WHATSAPP-FIRST) */}
      <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h4 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>Recent Orders</h4>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: palette.muted }}>
              Manage customer orders directly in WhatsApp
            </p>
          </div>
          <button
            className="siptea-btn"
            onClick={onGoToOrders}
            style={{
              background: 'transparent',
              color: '#C58B55',
              fontWeight: 700,
              fontSize: 13.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            All Orders <ChevronRight size={16} />
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 18 }}>
          {orders.slice(0, 4).map((order: any) => {
            const firstItem = order.items?.[0];
            const totalQty = (order.items || []).reduce((acc: number, i: any) => acc + (Number(i.quantity) || 1), 0);
            return (
              <div key={order._id} className="siptea-card" style={{ padding: 18, display: 'flex', gap: 16 }}>
                <img
                  src={resolveImg(firstItem?.image || firstItem?.product?.image) || '/assets/drink-brown-sugar.jpg'}
                  alt={firstItem?.name || 'SIP TEA Drink'}
                  style={{ width: 124, height: 136, borderRadius: 14, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <span style={{ fontSize: 11, fontWeight: 700, color: '#C58B55' }}>#{order.orderNumber}</span>
                        <h5 style={{ margin: '2px 0 0', fontSize: 15.5, fontWeight: 700 }}>{order.customer?.name}</h5>
                      </div>
                      <strong style={{ fontSize: 16 }}>{formatMoney(order.total)}</strong>
                    </div>
                    <div style={{ fontSize: 12.5, color: palette.muted, marginTop: 4 }}>{order.customer?.phone}</div>
                    <div
                      style={{
                        marginTop: 10,
                        paddingTop: 10,
                        borderTop: `1px dashed ${palette.border}`,
                        fontSize: 12.5,
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 6,
                      }}
                    >
                      <span style={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {firstItem?.name}
                        {(order.items?.length || 0) > 1 ? ` +${order.items.length - 1} more` : ''}
                      </span>
                      <span style={{ color: '#C58B55', fontWeight: 700, flexShrink: 0 }}>
                        Qty {totalQty} • {order.type === 'delivery' ? order.deliveryMethod || 'Delivery' : 'Pickup'}
                      </span>
                    </div>
                    <div style={{ fontSize: 11.5, color: palette.muted, marginTop: 6 }}>{formatDateTime(order.createdAt)}</div>
                  </div>

                  <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                    <button
                      className="siptea-btn"
                      onClick={() => onViewOrder(order)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 10,
                        border: `1px solid ${palette.border}`,
                        background: 'transparent',
                        color: palette.text,
                        fontSize: 12.5,
                        fontWeight: 600,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <Eye size={14} /> View Details
                    </button>
                    <button
                      className="siptea-btn"
                      onClick={() => onOpenWhatsApp(order)}
                      style={{
                        flex: 1,
                        padding: '8px 12px',
                        borderRadius: 10,
                        background: '#25D366',
                        color: '#112318',
                        fontSize: 12.5,
                        fontWeight: 700,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                      }}
                    >
                      <MessageCircle size={14} /> WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ORDER VOLUME & POPULAR DRINKS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        <div className="siptea-card" style={{ padding: 22 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <div>
              <h4 style={{ margin: 0, fontSize: 17, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} color="#C58B55" /> Order Volume Overview
              </h4>
              <small style={{ color: palette.muted }}>Saved orders across {range.toLowerCase()} intervals</small>
            </div>
            <div style={{ display: 'flex', gap: 4, padding: 4, borderRadius: 10, background: palette.cardAlt }}>
              {(['Daily', 'Weekly', 'Monthly'] as const).map((r) => (
                <button
                  key={r}
                  className="siptea-btn"
                  onClick={() => setRange(r)}
                  style={{
                    padding: '6px 10px',
                    borderRadius: 8,
                    fontSize: 12,
                    fontWeight: 700,
                    background: range === r ? '#2B1D18' : 'transparent',
                    color: range === r ? '#FAF5ED' : palette.muted,
                  }}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div style={{ height: 220, display: 'flex', alignItems: 'flex-end', gap: 12, paddingTop: 20 }}>
            {volumeSeries.map((pt, i) => (
              <div key={i} style={{ flex: 1, height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: '#C58B55' }}>{pt.orders}</span>
                <div
                  style={{
                    width: '100%',
                    maxWidth: 40,
                    height: `${pt.orders ? Math.max(12, Math.round((pt.orders / maxOrders) * 100)) : 4}%`,
                    background: '#493126',
                    borderRadius: '10px 10px 0 0',
                    transition: 'height 0.25s ease',
                  }}
                />
                <span style={{ fontSize: 11.5, color: palette.muted }}>{pt.label}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="siptea-card" style={{ padding: 22 }}>
          <h4 style={{ margin: '0 0 4px', fontSize: 17, fontWeight: 800 }}>Popular Drinks</h4>
          <small style={{ color: palette.muted }}>Most ordered SIP TEA drinks</small>

          <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {popularDrinks.length === 0 ? (
              <div style={{ padding: 30, textAlign: 'center', color: palette.muted, fontSize: 13.5 }}>
                Popular drinks appear once customer orders are recorded.
              </div>
            ) : (
              popularDrinks.map((drink, idx) => (
                <div
                  key={drink.name}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: 10,
                    borderRadius: 12,
                    background: palette.cardAlt,
                    border: `1px solid ${palette.border}`,
                  }}
                >
                  <strong style={{ width: 24, textAlign: 'center', color: '#C58B55', fontSize: 13 }}>#{idx + 1}</strong>
                  <img
                    src={resolveImg(drink.image) || '/assets/drink-brown-sugar.jpg'}
                    alt={drink.name}
                    style={{ width: 52, height: 52, borderRadius: 10, objectFit: 'cover' }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {drink.name}
                    </div>
                    <small style={{ color: palette.muted }}>{drink.count} cups ordered</small>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   2. ORDERS MANAGEMENT (DELIVERY & PICKUP ONLY — WHATSAPP-FIRST)
============================================================================ */
function OrdersSection({
  orders,
  globalSearch,
  palette,
  formatMoney,
  formatDateTime,
  onSelectOrder,
  onOpenWhatsApp,
  onPrintOrder,
  onRefresh,
}: any) {
  const [typeFilter, setTypeFilter] = useState<'all' | 'delivery' | 'pickup'>('all');
  const [localSearch, setLocalSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return orders.filter((o: any) => {
      const matchType = typeFilter === 'all' || o.type === typeFilter;
      const itemText = (o.items || []).map((item: any) => item.name || '').join(' ');
      const matchQuery =
        !query ||
        String(o.orderNumber || '').toLowerCase().includes(query) ||
        String(o.customer?.name || '').toLowerCase().includes(query) ||
        String(o.customer?.phone || '').toLowerCase().includes(query) ||
        String(o.deliveryAddress || '').toLowerCase().includes(query) ||
        itemText.toLowerCase().includes(query);
      return matchType && matchQuery;
    });
  }, [orders, typeFilter, query]);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayCount = orders.filter((o: any) => {
    const createdAt = new Date(o.createdAt);
    return !Number.isNaN(createdAt.getTime()) && createdAt >= todayStart;
  }).length;
  const deliveryCount = orders.filter((o: any) => o.type === 'delivery').length;
  const pickupCount = orders.filter((o: any) => o.type === 'pickup').length;
  const cupCount = orders.reduce(
    (sum: number, order: any) => sum + (order.items || []).reduce((items: number, item: any) => items + (Number(item.quantity) || 0), 0),
    0,
  );
  const itemImage = (item: any) =>
    item.image || item.imageUrl || item.productImage || item.product?.image || item.product?.imageUrl || '';
  const itemUnitPrice = (item: any) => Number(item.unitPrice ?? item.price ?? 0);
  const orderTotalCups = (order: any) =>
    (order.items || []).reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 14 }}>
        {[
          { label: "Today's Orders", value: todayCount, note: 'Saved orders received today', icon: <ShoppingBag size={17} />, color: '#C58B55' },
          { label: 'All Saved Orders', value: orders.length, note: `${cupCount} total cups ordered`, icon: <Coffee size={17} />, color: palette.text },
          { label: 'Delivery Orders', value: deliveryCount, note: 'Dhaweeye and Moto deliveries', icon: <Truck size={17} />, color: '#C58B55' },
          { label: 'Pickup Orders', value: pickupCount, note: 'In-store counter pickup', icon: <Store size={17} />, color: '#16804A' },
        ].map((stat) => (
          <div key={stat.label} className="siptea-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 11, fontWeight: 800, color: palette.muted, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{stat.label}</span>
              <span style={{ padding: 9, borderRadius: 12, background: `${stat.color}18`, color: stat.color, display: 'inline-flex' }}>{stat.icon}</span>
            </div>
            <div style={{ fontSize: 28, fontWeight: 850, marginTop: 10, color: stat.color }}>{stat.value}</div>
            <div style={{ fontSize: 11.5, color: palette.muted, marginTop: 3 }}>{stat.note}</div>
          </div>
        ))}
      </div>

      <div
        className="siptea-card"
        style={{
          padding: 14,
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { key: 'all', label: 'All Orders', count: orders.length },
              { key: 'delivery', label: 'Delivery', count: deliveryCount },
              { key: 'pickup', label: 'Pickup', count: pickupCount },
            ].map(({ key, label, count }) => {
              const active = typeFilter === key;
              return (
                <button
                  key={key}
                  type="button"
                  className="siptea-btn"
                  onClick={() => setTypeFilter(key as any)}
                  style={{ padding: '8px 12px', borderRadius: 11, fontSize: 12.5, fontWeight: 750, display: 'inline-flex', alignItems: 'center', gap: 8, background: active ? '#2B1D18' : palette.cardAlt, color: active ? '#FAF5ED' : palette.text, border: `1px solid ${active ? '#2B1D18' : palette.border}` }}
                >
                  {label}
                  <span style={{ padding: '2px 7px', borderRadius: 999, fontSize: 10.5, background: active ? '#C58B55' : 'rgba(197,139,85,.15)', color: active ? '#2B1D18' : '#8A5A2B' }}>{count}</span>
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, width: 'min(100%, 720px)' }}>
            <div style={{ position: 'relative', flex: '1 1 220px', minWidth: 180 }}>
              <Search size={15} color={palette.muted} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
              <input
                className="siptea-input"
                value={localSearch || globalSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Order ID, name, phone, address..."
                style={{ paddingLeft: 36, paddingRight: 34 }}
              />
              {(localSearch || globalSearch) && (
                <button type="button" className="siptea-btn" aria-label="Clear order search" onClick={() => setLocalSearch('')} style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', padding: 4, color: palette.muted, background: 'transparent' }}>
                  <X size={15} />
                </button>
              )}
            </div>
            <div style={{ display: 'inline-flex', gap: 3, padding: 3, borderRadius: 11, border: `1px solid ${palette.border}`, background: palette.cardAlt }}>
              {([
                ['cards', 'Cards', <LayoutGrid size={14} />],
                ['table', 'Table', <List size={14} />],
              ] as const).map(([mode, label, icon]) => (
                <button key={mode} type="button" className="siptea-btn" onClick={() => setViewMode(mode)} aria-pressed={viewMode === mode} style={{ padding: '7px 9px', borderRadius: 8, display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 750, background: viewMode === mode ? '#2B1D18' : 'transparent', color: viewMode === mode ? '#FAF5ED' : palette.muted }}>
                  {icon}{label}
                </button>
              ))}
            </div>
            <button type="button" className="siptea-btn" onClick={onRefresh} style={{ padding: '9px 12px', borderRadius: 10, border: `1px solid ${palette.border}`, background: palette.card, color: palette.text, fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <RefreshCw size={14} color="#C58B55" /> Refresh
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="siptea-card" style={{ padding: 42, textAlign: 'center' }}>
          <ShoppingBag size={28} color="#C58B55" style={{ margin: '0 auto 10px' }} />
          <div style={{ fontWeight: 800, fontSize: 16 }}>{orders.length ? 'No matching orders found' : 'No orders yet'}</div>
          <div style={{ color: palette.muted, fontSize: 13, marginTop: 5 }}>{orders.length ? 'Try clearing your search or changing the order type filter.' : 'New customer orders will appear here when they are saved.'}</div>
          {orders.length > 0 && (query || typeFilter !== 'all') && (
            <button type="button" className="siptea-btn" onClick={() => { setLocalSearch(''); setTypeFilter('all'); }} style={{ marginTop: 14, padding: '9px 14px', borderRadius: 10, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}>Reset Filters</button>
          )}
        </div>
      ) : viewMode === 'cards' ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 305px), 1fr))', gap: 15 }}>
          {filtered.map((ord: any) => {
            const isDelivery = ord.type === 'delivery';
            const cups = orderTotalCups(ord);
            return (
              <article key={ord._id || ord.orderNumber} className="siptea-card" role="button" tabIndex={0} onClick={() => onSelectOrder(ord)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelectOrder(ord); } }} style={{ padding: 17, display: 'flex', flexDirection: 'column', gap: 13, cursor: 'pointer', transition: 'border-color .16s ease, transform .16s ease' }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 7 }}>
                      <span style={{ padding: '5px 9px', borderRadius: 8, background: 'rgba(197,139,85,.16)', color: '#8A5A2B', fontSize: 11.5, fontWeight: 800 }}>#{ord.orderNumber || 'Order'}</span>
                      <span style={{ padding: '5px 9px', borderRadius: 999, background: isDelivery ? '#2B1D18' : 'rgba(22,128,74,.12)', color: isDelivery ? '#FAF5ED' : '#16804A', fontSize: 10.5, fontWeight: 800 }}>{isDelivery ? ord.deliveryMethod || 'Delivery' : 'Pickup'}</span>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 800, marginTop: 10, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{ord.customer?.name || 'Customer'}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginTop: 3, fontSize: 11.5, color: palette.muted }}><Phone size={12} color="#C58B55" />{ord.customer?.phone || 'No phone provided'}</div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: 17, fontWeight: 850 }}>{formatMoney(ord.total)}</div>
                    <div style={{ fontSize: 10.5, color: palette.muted }}>{cups} {cups === 1 ? 'cup' : 'cups'}</div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, color: palette.muted, fontSize: 10.5 }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Clock size={12} color="#C58B55" />{formatDateTime(ord.createdAt)}</span>
                </div>

                {isDelivery && ord.deliveryAddress ? (
                  <div style={{ padding: '9px 10px', borderRadius: 10, background: palette.cardAlt, border: `1px solid ${palette.border}`, display: 'flex', alignItems: 'flex-start', gap: 7, fontSize: 11.5, color: palette.muted }}><MapPin size={14} color="#C58B55" style={{ flexShrink: 0 }} /><span>{ord.deliveryAddress}</span></div>
                ) : (
                  <div style={{ padding: '9px 10px', borderRadius: 10, background: palette.cardAlt, border: `1px dashed ${palette.border}`, display: 'flex', alignItems: 'center', gap: 7, fontSize: 11.5, color: palette.muted }}><Store size={14} color="#16804A" />In-store counter pickup · No delivery fee</div>
                )}
                {ord.instructions && <div style={{ padding: '8px 10px', borderRadius: 9, background: 'rgba(197,139,85,.1)', color: '#8A5A2B', fontSize: 11.5 }}>Note: “{ord.instructions}”</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9, paddingTop: 11, borderTop: `1px dashed ${palette.border}` }}>
                  {(ord.items || []).map((item: any, index: number) => {
                    const image = resolveImg(itemImage(item));
                    const quantity = Number(item.quantity) || 0;
                    const specs = [item.size, item.sweetness, item.ice, ...(item.addons || []).map((addon: any) => addon.name ? `+${addon.name}` : '')].filter(Boolean).join(' · ');
                    const lineTotal = Number(item.lineTotal ?? item.total ?? itemUnitPrice(item) * quantity);
                    return (
                      <div key={`${item.productId || item._id || item.name}-${index}`} style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        {image ? <img src={image} alt={item.name || 'Ordered drink'} loading="lazy" onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 10, objectFit: 'cover', background: palette.cardAlt, border: `1px solid ${palette.border}` }} /> : <span aria-label="Product image unavailable" style={{ width: 44, height: 44, flexShrink: 0, borderRadius: 10, display: 'grid', placeItems: 'center', color: '#C58B55', background: palette.cardAlt, border: `1px solid ${palette.border}` }}><Coffee size={18} /></span>}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontSize: 12, fontWeight: 750, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{quantity}× {item.name || 'Drink'}</div>
                          <div style={{ fontSize: 10.5, color: palette.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{specs || 'Options not recorded'}</div>
                        </div>
                        <div style={{ fontSize: 11.5, fontWeight: 750, flexShrink: 0 }}>{formatMoney(lineTotal)}</div>
                      </div>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', gap: 7, paddingTop: 11, borderTop: `1px solid ${palette.border}` }} onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="siptea-btn" onClick={() => onSelectOrder(ord)} style={{ flex: 1, padding: '8px 10px', borderRadius: 9, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text, fontSize: 11.5, fontWeight: 750, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}><Eye size={14} color="#C58B55" />Details</button>
                  <button type="button" className="siptea-btn" onClick={() => onOpenWhatsApp(ord)} style={{ flex: 1, padding: '8px 10px', borderRadius: 9, background: '#25D366', color: '#112318', fontSize: 11.5, fontWeight: 750, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}><MessageCircle size={14} />WhatsApp</button>
                  <button type="button" className="siptea-btn" aria-label={`Print order ${ord.orderNumber}`} onClick={() => onPrintOrder(ord)} style={{ padding: '8px 10px', borderRadius: 9, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text }}><Printer size={14} /></button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="siptea-card" style={{ overflow: 'hidden' }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', minWidth: 850, borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead><tr style={{ borderBottom: `1px solid ${palette.border}`, background: palette.cardAlt, fontSize: 10.5, color: palette.muted, textTransform: 'uppercase', letterSpacing: '.05em' }}>
                {['Order ID', 'Customer', 'Drinks', 'Items & Qty', 'Total', 'Type', 'Date', 'Actions'].map((label) => <th key={label} style={{ padding: '12px 14px', textAlign: label === 'Actions' ? 'right' : 'left' }}>{label}</th>)}
              </tr></thead>
              <tbody>{filtered.map((ord: any) => (
                <tr key={ord._id || ord.orderNumber} onClick={() => onSelectOrder(ord)} style={{ borderBottom: `1px solid ${palette.border}`, fontSize: 12.5, cursor: 'pointer' }}>
                  <td style={{ padding: '12px 14px', fontWeight: 800, color: '#C58B55', whiteSpace: 'nowrap' }}>#{ord.orderNumber}</td>
                  <td style={{ padding: '12px 14px' }}><div style={{ fontWeight: 750 }}>{ord.customer?.name || 'Customer'}</div><div style={{ color: palette.muted, fontSize: 11 }}>{ord.customer?.phone}</div></td>
                  <td style={{ padding: '12px 14px' }}><div style={{ display: 'flex', gap: 4 }}>{(ord.items || []).slice(0, 4).map((item: any, index: number) => { const image = resolveImg(itemImage(item)); return image ? <img key={`${item.name}-${index}`} src={image} alt={item.name || 'Ordered drink'} onError={(e) => { e.currentTarget.style.display = 'none'; }} style={{ width: 34, height: 34, borderRadius: 8, objectFit: 'cover', background: palette.cardAlt }} /> : <span key={index} style={{ width: 34, height: 34, borderRadius: 8, display: 'grid', placeItems: 'center', color: '#C58B55', background: palette.cardAlt }}><Coffee size={15} /></span>; })}</div></td>
                  <td style={{ padding: '12px 14px' }}>{(ord.items || []).map((item: any, index: number) => <div key={index} style={{ fontSize: 11.5 }}><b>{Number(item.quantity) || 0}×</b> {item.name || 'Drink'} {item.size ? <span style={{ color: palette.muted }}>({item.size})</span> : null}</div>)}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 800, whiteSpace: 'nowrap' }}>{formatMoney(ord.total)}</td>
                  <td style={{ padding: '12px 14px', whiteSpace: 'nowrap' }}>{ord.type === 'delivery' ? ord.deliveryMethod || 'Delivery' : 'Pickup'}</td>
                  <td style={{ padding: '12px 14px', color: palette.muted, fontSize: 11, whiteSpace: 'nowrap' }}>{formatDateTime(ord.createdAt)}</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', whiteSpace: 'nowrap' }} onClick={(e) => e.stopPropagation()}><div style={{ display: 'inline-flex', gap: 5 }}>
                    <button type="button" className="siptea-btn" aria-label="View order details" onClick={() => onSelectOrder(ord)} style={{ padding: 7, borderRadius: 8, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text }}><Eye size={14} /></button>
                    <button type="button" className="siptea-btn" aria-label="Open order in WhatsApp" onClick={() => onOpenWhatsApp(ord)} style={{ padding: 7, borderRadius: 8, background: '#25D366', color: '#112318' }}><MessageCircle size={14} /></button>
                    <button type="button" className="siptea-btn" aria-label="Print order receipt" onClick={() => onPrintOrder(ord)} style={{ padding: 7, borderRadius: 8, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text }}><Printer size={14} /></button>
                  </div></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   3. MENU PRODUCTS MANAGEMENT (CONNECTED TO /api/admin/products & /upload)
============================================================================ */
function ProductsSection({
  products,
  categories,
  globalSearch,
  palette,
  formatMoney,
  notify,
  productModal,
  setProductModal,
  uploadImage,
  deleteImage,
  onReload,
  setConfirmState,
}: any) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');
  const [sortBy, setSortBy] = useState('name-asc');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [localPreview, setLocalPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const query = (search || globalSearch).trim().toLowerCase();

  const visibleProducts = useMemo(() => {
    return products
      .filter((p: any) => {
        const catId = String(p.category?._id || p.category || '');
        const matchQ = !query || p.name?.toLowerCase().includes(query) || p.description?.toLowerCase().includes(query);
        const matchCat = catFilter === 'all' || catId === catFilter;
        const matchAvail =
          availFilter === 'all' || (availFilter === 'available' && p.available) || (availFilter === 'unavailable' && !p.available);
        return matchQ && matchCat && matchAvail;
      })
      .sort((a: any, b: any) => {
        const priceA = Number(a.prices?.medium || a.prices?.small || a.prices?.large || 0);
        const priceB = Number(b.prices?.medium || b.prices?.small || b.prices?.large || 0);
        if (sortBy === 'name-asc') return (a.name || '').localeCompare(b.name || '');
        if (sortBy === 'name-desc') return (b.name || '').localeCompare(a.name || '');
        if (sortBy === 'price-asc') return priceA - priceB;
        if (sortBy === 'price-desc') return priceB - priceA;
        return 0;
      });
  }, [products, query, catFilter, availFilter, sortBy]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setSelectedFile(f);
    setLocalPreview(URL.createObjectURL(f));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const d = productModal.data;
      let imageUrl = d.image || '';
      const oldImageFileId = d.imageFileId;
      if (selectedFile) {
        imageUrl = await uploadImage(selectedFile);
      }
      const payload = {
        name: d.name,
        description: d.description,
        category: d.category?._id || d.category,
        image: imageUrl,
        prices: {
          small: Number(d.prices?.small || 0),
          medium: Number(d.prices?.medium || 0),
          large: Number(d.prices?.large || 0),
        },
        stockQuantity: d.stockQuantity === '' || d.stockQuantity === null ? null : Number(d.stockQuantity),
        available: Boolean(d.available),
        active: true,
      };
      if (productModal.mode === 'edit') {
        await adminRequest(`/admin/products/${d._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify(`Updated "${payload.name}".`);
      } else {
        await adminRequest('/admin/products', { method: 'POST', body: JSON.stringify(payload) });
        notify(`Added "${payload.name}" to menu.`);
      }
      if (productModal.mode === 'edit' && oldImageFileId && (selectedFile || !imageUrl)) {
        try { await deleteImage(oldImageFileId); }
        catch (err: any) { if (err.status !== 409) notify('Product saved, but the previous image could not be removed from ImageKit.', 'error'); }
      }
      setSelectedFile(null);
      setLocalPreview('');
      setProductModal({ open: false, mode: 'add', data: null });
      onReload();
    } catch (err: any) {
      notify(err.message || 'Could not save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (prod: any) => {
    setConfirmState({
      open: true,
      title: `Delete "${prod.name}"?`,
      message: 'This drink will be permanently deleted from your database.',
      confirmLabel: 'Delete Product',
      danger: true,
      onConfirm: async () => {
        try {
          await adminRequest(`/admin/products/${prod._id}`, { method: 'DELETE' });
          notify(`Deleted "${prod.name}".`);
          onReload();
        } catch (err: any) {
          notify(err.message || 'Delete failed.', 'error');
        } finally {
          setConfirmState((s: any) => ({ ...s, open: false }));
        }
      },
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Menu Products</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: palette.muted }}>Manage all your SIP TEA drinks.</p>
        </div>
        <button
          className="siptea-btn"
          onClick={() => {
            setSelectedFile(null);
            setLocalPreview('');
            setProductModal({
              open: true,
              mode: 'add',
              data: {
                name: '',
                category: categories[0]?._id || '',
                description: '',
                prices: { small: 0, medium: 0, large: 0 },
                stockQuantity: null,
                available: false,
                image: '',
              },
            });
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#2B1D18',
            color: '#FAF5ED',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          <Plus size={16} color="#C58B55" /> Add Product
        </button>
      </div>

      <div
        className="siptea-card"
        style={{ padding: 16, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12 }}
      >
        <input
          className="siptea-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products..."
        />
        <select className="siptea-input" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="all">All Categories</option>
          {categories.map((c: any) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
        <select className="siptea-input" value={availFilter} onChange={(e) => setAvailFilter(e.target.value)}>
          <option value="all">All Availability</option>
          <option value="available">Available</option>
          <option value="unavailable">Unavailable</option>
        </select>
        <select className="siptea-input" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="name-asc">Sort: Name (A–Z)</option>
          <option value="name-desc">Sort: Name (Z–A)</option>
          <option value="price-asc">Sort: Price (Low to High)</option>
          <option value="price-desc">Sort: Price (High to Low)</option>
        </select>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 20 }}>
        {visibleProducts.map((prod: any) => {
          const catName =
            categories.find((c: any) => String(c._id) === String(prod.category?._id || prod.category))?.name ||
            'Signature Tea';
          const displayPrice = prod.prices?.medium || prod.prices?.small || prod.prices?.large || 0;
          return (
            <div
              key={prod._id}
              className="siptea-card"
              style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}
            >
              <div>
                <div style={{ aspectRatio: '4/3', background: palette.cardAlt, overflow: 'hidden', position: 'relative', display: 'grid', placeItems: 'center' }}>
                  <div className="siptea-image-placeholder" style={{ position: 'absolute', inset: 0, display: 'none', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 7, color: palette.muted, fontSize: 12 }}>
                    <FileImage size={28} color="#C58B55" />
                    Image unavailable
                  </div>
                  <img
                    src={resolveImg(prod.image)}
                    alt={prod.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    onError={(event) => {
                      event.currentTarget.style.display = 'none';
                      const fallback = event.currentTarget.parentElement?.querySelector('.siptea-image-placeholder') as HTMLElement | null;
                      if (fallback) fallback.style.display = 'flex';
                    }}
                  />
                </div>
                <div style={{ padding: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 11, fontWeight: 700, color: '#C58B55', textTransform: 'uppercase' }}>
                      {catName}
                    </span>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        background: prod.available ? 'rgba(16,185,129,0.14)' : 'rgba(225,29,72,0.14)',
                        color: prod.available ? '#059669' : '#E11D48',
                      }}
                    >
                      {prod.available ? 'Available' : 'Unavailable'}
                    </span>
                  </div>

                  <div style={{ marginTop: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                    <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{prod.name}</h4>
                    <strong style={{ fontSize: 17 }}>{formatMoney(displayPrice)}</strong>
                  </div>

                  <p style={{ margin: '8px 0 0', fontSize: 13, color: palette.muted, lineHeight: 1.5 }}>
                    {prod.description || 'Handcrafted SIP TEA specialty drink.'}
                  </p>
                  {prod.stockQuantity !== null && prod.stockQuantity !== undefined && (
                    <div style={{ marginTop: 8, fontSize: 12, color: palette.muted }}>
                      Stock: <strong style={{ color: palette.text }}>{prod.stockQuantity}</strong>
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  padding: '12px 18px',
                  borderTop: `1px solid ${palette.border}`,
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: 8,
                }}
              >
                <button
                  className="siptea-btn"
                  onClick={() => {
                    setSelectedFile(null);
                    setLocalPreview('');
                    setProductModal({
                      open: true,
                      mode: 'edit',
                      data: {
                        ...prod,
                        category: prod.category?._id || prod.category || categories[0]?._id || '',
                        prices: { small: 0, medium: 0, large: 0, ...(prod.prices || {}) },
                      },
                    });
                  }}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 10,
                    border: `1px solid ${palette.border}`,
                    background: 'transparent',
                    color: palette.text,
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Edit3 size={14} /> Edit
                </button>
                <button
                  className="siptea-btn"
                  onClick={() => handleDelete(prod)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 10,
                    background: 'rgba(225,29,72,0.12)',
                    color: '#E11D48',
                    fontSize: 12.5,
                    fontWeight: 600,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Trash2 size={14} /> Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ADD / EDIT PRODUCT MODAL */}
      {productModal.open && productModal.data && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(43, 29, 24, 0.65)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 16,
          }}
        >
          <form
            onSubmit={handleSave}
            className="siptea-card"
            style={{ width: '100%', maxWidth: 560, maxHeight: '92vh', overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 12, borderBottom: `1px solid ${palette.border}` }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {productModal.mode === 'edit' ? 'Edit Drink' : 'Add Product'}
              </h3>
              <button
                type="button"
                className="siptea-btn"
                onClick={() => setProductModal({ open: false, mode: 'add', data: null })}
                style={{ background: 'transparent', color: palette.text }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <div
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 14,
                  overflow: 'hidden',
                  border: `1px solid ${palette.border}`,
                  background: palette.cardAlt,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {localPreview || productModal.data.image ? (
                  <img
                    src={localPreview || resolveImg(productModal.data.image)}
                    alt="Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <FileImage size={28} color="#82766D" />
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} style={{ display: 'none' }} />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="siptea-btn"
                    onClick={() => fileRef.current?.click()}
                    style={{
                      padding: '8px 14px',
                      borderRadius: 10,
                      background: '#2B1D18',
                      color: '#FAF5ED',
                      fontSize: 12.5,
                      fontWeight: 600,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Upload size={14} color="#C58B55" />
                    {localPreview || productModal.data.image ? 'Change Image' : 'Upload Image'}
                  </button>
                  {(localPreview || productModal.data.image) && (
                    <button
                      type="button"
                      className="siptea-btn"
                      onClick={() => {
                        setSelectedFile(null);
                        setLocalPreview('');
                        setProductModal((p: any) => ({ ...p, data: { ...p.data, image: '' } }));
                      }}
                      style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(225,29,72,0.12)', color: '#E11D48', fontSize: 12.5, fontWeight: 600 }}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <small style={{ color: palette.muted }}>JPG, PNG, or WEBP (max 5MB)</small>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Product Name *</label>
              <input
                className="siptea-input"
                required
                value={productModal.data.name}
                onChange={(e) => setProductModal((p: any) => ({ ...p, data: { ...p.data, name: e.target.value } }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Category *</label>
                <select
                  className="siptea-input"
                  value={productModal.data.category}
                  onChange={(e) => setProductModal((p: any) => ({ ...p, data: { ...p.data, category: e.target.value } }))}
                >
                  {categories.map((c: any) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Stock Quantity (optional)</label>
                <input
                  className="siptea-input"
                  type="number"
                  min="0"
                  placeholder="Unlimited"
                  value={productModal.data.stockQuantity ?? ''}
                  onChange={(e) => setProductModal((p: any) => ({ ...p, data: { ...p.data, stockQuantity: e.target.value } }))}
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
              {(['small', 'medium', 'large'] as const).map((sz) => (
                <div key={sz}>
                  <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6, textTransform: 'capitalize' }}>
                    {sz} Price ($) {sz === 'medium' ? '*' : ''}
                  </label>
                  <input
                    className="siptea-input"
                    type="number"
                    step="0.01"
                    min="0"
                    required={sz === 'medium'}
                    value={productModal.data.prices?.[sz] ?? 0}
                    onChange={(e) =>
                      setProductModal((p: any) => ({
                        ...p,
                        data: { ...p.data, prices: { ...p.data.prices, [sz]: e.target.value } },
                      }))
                    }
                  />
                </div>
              ))}
            </div>

            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Description</label>
              <textarea
                className="siptea-input"
                rows={3}
                value={productModal.data.description || ''}
                onChange={(e) => setProductModal((p: any) => ({ ...p, data: { ...p.data, description: e.target.value } }))}
              />
            </div>

            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={Boolean(productModal.data.available)}
                onChange={(e) => setProductModal((p: any) => ({ ...p, data: { ...p.data, available: e.target.checked } }))}
              />
              Available for customer ordering
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 12, borderTop: `1px solid ${palette.border}` }}>
              <button
                type="button"
                className="siptea-btn"
                onClick={() => setProductModal({ open: false, mode: 'add', data: null })}
                style={{ padding: '10px 16px', borderRadius: 10, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text, fontWeight: 600 }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="siptea-btn"
                style={{ padding: '10px 20px', borderRadius: 10, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. CATEGORIES MANAGEMENT
============================================================================ */
function CategoriesSection({
  categories,
  products,
  palette,
  notify,
  categoryModal,
  setCategoryModal,
  uploadImage,
  deleteImage,
  onReload,
  setConfirmState,
}: any) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const d = categoryModal.data;
      let imageUrl = d.image || '';
      const oldImageFileId = d.imageFileId;
      if (file) imageUrl = await uploadImage(file);
      const payload = { name: d.name, description: d.description || '', image: imageUrl, visible: Boolean(d.visible) };
      if (categoryModal.mode === 'edit') {
        await adminRequest(`/admin/categories/${d._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify(`Updated "${payload.name}".`);
      } else {
        await adminRequest('/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
        notify(`Created category "${payload.name}".`);
      }
      if (categoryModal.mode === 'edit' && oldImageFileId && (file || !imageUrl)) {
        try { await deleteImage(oldImageFileId); }
        catch (err: any) { if (err.status !== 409) notify('Category saved, but the previous image could not be removed from ImageKit.', 'error'); }
      }
      setFile(null);
      setPreview('');
      setCategoryModal({ open: false, mode: 'add', data: null });
      onReload();
    } catch (err: any) {
      notify(err.message || 'Could not save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800 }}>Categories</h3>
          <p style={{ margin: '4px 0 0', fontSize: 13.5, color: palette.muted }}>Organize your SIP TEA drink menu.</p>
        </div>
        <button
          className="siptea-btn"
          onClick={() => {
            setFile(null);
            setPreview('');
            setCategoryModal({ open: true, mode: 'add', data: { name: '', description: '', image: '', visible: true } });
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 18px',
            borderRadius: 12,
            background: '#2B1D18',
            color: '#FAF5ED',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          <Plus size={16} color="#C58B55" /> Add Category
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 18 }}>
        {categories.map((cat: any) => {
          const count = products.filter((p: any) => String(p.category?._id || p.category) === String(cat._id)).length;
          return (
            <div key={cat._id} className="siptea-card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ height: 150, background: palette.cardAlt }}>
                  <img
                    src={resolveImg(cat.image) || '/assets/category-special.jpg'}
                    alt={cat.name}
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                </div>
                <div style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <h4 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{cat.name}</h4>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontSize: 11.5,
                        fontWeight: 700,
                        background: cat.visible ? 'rgba(16,185,129,0.14)' : 'rgba(120,113,108,0.14)',
                        color: cat.visible ? '#059669' : '#78716C',
                      }}
                    >
                      {cat.visible ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div style={{ marginTop: 8, fontSize: 12.5, color: palette.muted }}>{count} products</div>
                </div>
              </div>
              <div style={{ padding: '12px 16px', borderTop: `1px solid ${palette.border}`, display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button
                  className="siptea-btn"
                  onClick={() => {
                    setFile(null);
                    setPreview('');
                    setCategoryModal({ open: true, mode: 'edit', data: { ...cat } });
                  }}
                  style={{ padding: '6px 12px', borderRadius: 9, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text, fontSize: 12.5, fontWeight: 600 }}
                >
                  Edit
                </button>
                <button
                  className="siptea-btn"
                  onClick={() =>
                    setConfirmState({
                      open: true,
                      title: `Delete "${cat.name}"?`,
                      message: 'Categories containing products cannot be deleted until products are reassigned.',
                      confirmLabel: 'Delete Category',
                      danger: true,
                      onConfirm: async () => {
                        try {
                          await adminRequest(`/admin/categories/${cat._id}`, { method: 'DELETE' });
                          notify(`Deleted "${cat.name}".`);
                          onReload();
                        } catch (err: any) {
                          notify(err.message || 'Could not delete category.', 'error');
                        } finally {
                          setConfirmState((s: any) => ({ ...s, open: false }));
                        }
                      },
                    })
                  }
                  style={{ padding: '6px 12px', borderRadius: 9, background: 'rgba(225,29,72,0.12)', color: '#E11D48', fontSize: 12.5, fontWeight: 600 }}
                >
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {categoryModal.open && categoryModal.data && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(43,29,24,0.65)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
          <form onSubmit={handleSave} className="siptea-card" style={{ width: '100%', maxWidth: 440, padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800 }}>
                {categoryModal.mode === 'edit' ? 'Edit Category' : 'Add Category'}
              </h3>
              <button type="button" className="siptea-btn" onClick={() => setCategoryModal({ open: false, mode: 'add', data: null })} style={{ background: 'transparent', color: palette.text }}>
                <X size={20} />
              </button>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <img
                src={preview || resolveImg(categoryModal.data.image) || '/assets/category-special.jpg'}
                alt="Preview"
                style={{ width: 72, height: 72, borderRadius: 12, objectFit: 'cover' }}
              />
              <div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setFile(f);
                      setPreview(URL.createObjectURL(f));
                    }
                  }}
                  style={{ display: 'none' }}
                />
                <button
                  type="button"
                  className="siptea-btn"
                  onClick={() => fileRef.current?.click()}
                  style={{ padding: '8px 14px', borderRadius: 10, background: '#2B1D18', color: '#FAF5ED', fontSize: 12.5, fontWeight: 600 }}
                >
                  Upload Image
                </button>
                {(preview || categoryModal.data.image) && <button type="button" className="siptea-btn" onClick={() => { setFile(null); setPreview(''); setCategoryModal((p: any) => ({ ...p, data: { ...p.data, image: '' } })); if (fileRef.current) fileRef.current.value = ''; }} style={{ marginTop: 8, padding: '7px 12px', borderRadius: 9, background: 'rgba(225,29,72,0.12)', color: '#E11D48', fontSize: 12, fontWeight: 600 }}>Remove Image</button>}
              </div>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Category Name *</label>
              <input
                className="siptea-input"
                required
                value={categoryModal.data.name}
                onChange={(e) => setCategoryModal((p: any) => ({ ...p, data: { ...p.data, name: e.target.value } }))}
              />
            </div>
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600 }}>
              <input
                type="checkbox"
                checked={Boolean(categoryModal.data.visible)}
                onChange={(e) => setCategoryModal((p: any) => ({ ...p, data: { ...p.data, visible: e.target.checked } }))}
              />
              Active / Visible on menu
            </label>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, paddingTop: 10 }}>
              <button
                type="button"
                className="siptea-btn"
                onClick={() => setCategoryModal({ open: false, mode: 'add', data: null })}
                style={{ padding: '9px 14px', borderRadius: 10, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text }}
              >
                Cancel
              </button>
              <button type="submit" disabled={saving} className="siptea-btn" style={{ padding: '9px 18px', borderRadius: 10, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}>
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. OFFERS MANAGEMENT (TWO-COLUMN LIVE PREVIEW MODAL)
============================================================================ */
function OffersSection({
  offers,
  products = [],
  categories = [],
  loading = false,
  palette,
  formatMoney,
  formatDateTime,
  notify,
  offerModal,
  setOfferModal,
  uploadImage,
  deleteImage,
  onReload,
  setConfirmState,
}: any) {
  const [filter, setFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [offerScope, setOfferScope] = useState('all');
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const statusOf = (offer: any) => {
    const now = Date.now();
    if (offer.active === false) return 'Disabled';
    const start = offer.startsAt ? new Date(offer.startsAt).getTime() : 0;
    const end = offer.endsAt ? new Date(offer.endsAt).getTime() : Number.POSITIVE_INFINITY;
    if (start > now) return 'Scheduled';
    if (end < now) return 'Expired';
    return 'Active';
  };
  const idsOf = (items: any[] = []) => items.map((item: any) => String(item?._id || item));
  const categoryNames = (items: any[] = []) => items.map((item: any) => item?.name || categories.find((c: any) => String(c._id) === String(item?._id || item))?.name).filter(Boolean);
  const scopeOf = (offer: any) => idsOf(offer.products).length ? 'selected' : idsOf(offer.categories).length ? 'categories' : 'all';
  const enriched = useMemo(() => offers.map((o: any) => ({ ...o, status: statusOf(o) })), [offers]);
  const stats = useMemo(() => ({
    total: enriched.length,
    active: enriched.filter((o: any) => o.status === 'Active').length,
    scheduled: enriched.filter((o: any) => o.status === 'Scheduled').length,
    expired: enriched.filter((o: any) => o.status === 'Expired').length,
  }), [enriched]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = enriched.filter((o: any) => {
      const statusMatch = filter === 'All' || o.status === filter;
      const typeMatch = typeFilter === 'all' || o.type === typeFilter;
      const searchMatch = !q || `${o.name || ''} ${o.description || ''}`.toLowerCase().includes(q);
      return statusMatch && typeMatch && searchMatch;
    });
    return result.sort((a: any, b: any) => {
      if (sortBy === 'oldest') return new Date(a.createdAt || a.startsAt || 0).getTime() - new Date(b.createdAt || b.startsAt || 0).getTime();
      if (sortBy === 'name') return String(a.name || '').localeCompare(String(b.name || ''));
      if (sortBy === 'value') return Number(b.value || 0) - Number(a.value || 0);
      return new Date(b.createdAt || b.startsAt || 0).getTime() - new Date(a.createdAt || a.startsAt || 0).getTime();
    });
  }, [enriched, filter, typeFilter, sortBy, search]);

  const openNewOffer = () => {
    setFile(null); setPreview(''); setOfferScope('all'); setSelectedProductIds([]); setProductSearch('');
    setOfferModal({ open: true, mode: 'add', data: { name: '', description: '', image: '', type: 'percentage', value: 15, startsAt: '', endsAt: '', active: true, products: [], categories: [] } });
  };
  const openEditOffer = (off: any) => {
    setFile(null); setPreview(''); setProductSearch(''); setOfferScope(scopeOf(off));
    setSelectedProductIds(idsOf(off.products));
    setOfferModal({ open: true, mode: 'edit', data: { ...off, startsAt: toLocalInput(off.startsAt), endsAt: toLocalInput(off.endsAt) } });
  };
  const closeOfferModal = () => { setOfferModal({ open: false, mode: 'add', data: null }); setFile(null); setPreview(''); };
  const updateOffer = (patch: any) => setOfferModal((prev: any) => ({ ...prev, data: { ...prev.data, ...patch } }));

  const toggleOffer = async (off: any) => {
    try {
      await adminRequest(`/admin/offers/${off._id}`, { method: 'PATCH', body: JSON.stringify({ active: !off.active }) });
      notify(`${off.active ? 'Disabled' : 'Enabled'} offer "${off.name}".`);
      onReload();
    } catch (err: any) { notify(err.message || 'Could not update offer status.', 'error'); }
  };

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const d = offerModal.data;
      let imageUrl = d.image || '';
      const oldImageFileId = d.imageFileId;
      if (file) imageUrl = await uploadImage(file);
      const startsAt = d.startsAt ? new Date(d.startsAt) : null;
      const endsAt = d.endsAt ? new Date(d.endsAt) : null;
      if (startsAt && Number.isNaN(startsAt.getTime())) throw new Error('Enter a valid start date.');
      if (endsAt && Number.isNaN(endsAt.getTime())) throw new Error('Enter a valid end date.');
      if (startsAt && endsAt && endsAt < startsAt) throw new Error('End date must be after the start date.');
      if (offerScope === 'selected' && selectedProductIds.length === 0) throw new Error('Select at least one product for this offer.');
      const payload = {
        name: d.name,
        description: d.description || '',
        image: imageUrl,
        type: d.type,
        value: Number(d.value),
        startsAt: startsAt ? startsAt.toISOString() : null,
        endsAt: endsAt ? endsAt.toISOString() : null,
        active: Boolean(d.active),
        products: offerScope === 'selected' ? selectedProductIds : [],
        categories: offerScope === 'all' ? [] : idsOf(d.categories),
      };
      if (offerModal.mode === 'edit') {
        await adminRequest(`/admin/offers/${d._id}`, { method: 'PATCH', body: JSON.stringify(payload) });
        notify(`Updated offer "${payload.name}".`);
      } else {
        await adminRequest('/admin/offers', { method: 'POST', body: JSON.stringify(payload) });
        notify(`Created offer "${payload.name}".`);
      }
      if (offerModal.mode === 'edit' && oldImageFileId && (file || !imageUrl)) {
        try { await deleteImage(oldImageFileId); }
        catch (err: any) { if (err.status !== 409) notify('Offer saved, but the previous image could not be removed from ImageKit.', 'error'); }
      }
      setFile(null);
      setPreview('');
      setSelectedProductIds([]);
      setOfferModal({ open: false, mode: 'add', data: null });
      onReload();
    } catch (err: any) {
      notify(err.message || 'Could not save offer.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toLocalInput = (iso?: string) => {
    if (!iso) return '';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  return (
      <div className="offer-admin-page" style={{ '--offer-card': palette.card, '--offer-bg': palette.bg, '--offer-text': palette.text, '--offer-muted': palette.muted, '--offer-border': palette.border } as React.CSSProperties}>
        <section className="offer-admin-hero">
          <div className="offer-admin-hero-copy"><span className="offer-admin-kicker"><Gift size={15} /> SIP TEA PROMOTIONS</span><h1>Offers Management</h1><p>Create, manage and control your promotional offers.</p></div>
          <div className="offer-admin-hero-note"><span>Special Offers</span><strong>Better Sips.</strong><i /></div>
          <img src="/images/hero-slides/home-premium-slide-01.jpg" alt="SIP TEA drinks" />
          <button type="button" className="offer-admin-primary" onClick={openNewOffer}><Plus size={17} /> Add New Offer</button>
        </section>

        <div className="offer-admin-stats" aria-label="Offer summary">
          {[{ label: 'Total Offers', value: stats.total, icon: Gift, tone: 'brown' }, { label: 'Active Offers', value: stats.active, icon: Check, tone: 'green' }, { label: 'Scheduled Offers', value: stats.scheduled, icon: Clock, tone: 'orange' }, { label: 'Expired Offers', value: stats.expired, icon: Ban, tone: 'red' }].map(({ label, value, icon: Icon, tone }) => (
            <article className="offer-admin-stat" key={label}><span className={`offer-admin-stat-icon ${tone}`}><Icon size={21} /></span><div><strong>{value}</strong><small>{label}</small></div><BarChart3 size={31} className="offer-admin-stat-chart" /></article>
          ))}
        </div>

        <div className="offer-admin-toolbar">
          <label className="offer-admin-search"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search offers..." aria-label="Search offers" /></label>
          <div className="offer-admin-status-filters">{['All', 'Active', 'Scheduled', 'Expired', 'Disabled'].map((tab) => <button type="button" key={tab} onClick={() => setFilter(tab)} className={filter === tab ? 'selected' : ''}>{tab}</button>)}</div>
          <label className="offer-admin-select-label">Offer Type:<select aria-label="Filter by offer type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}><option value="all">All Types</option><option value="percentage">Percentage</option><option value="fixed">Fixed Amount</option></select></label>
          <label className="offer-admin-select-label">Sort by:<select aria-label="Sort offers" value={sortBy} onChange={(e) => setSortBy(e.target.value)}><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option><option value="value">Discount</option></select></label>
        </div>

        {loading ? <div className="offer-admin-grid">{[1, 2, 3, 4].map((n) => <div className="offer-admin-skeleton" key={n} />)}</div> : visible.length ? <div className="offer-admin-grid">
          {visible.map((off: any) => {
            const productIds = idsOf(off.products);
            const categoryIds = idsOf(off.categories);
            const targetCategoryNames = categoryNames(off.categories);
            const targetProduct = products.find((p: any) => productIds.includes(String(p._id))) || products.find((p: any) => categoryIds.includes(String(p.category?._id || p.category)));
            const cardImage = resolveImg(off.image || targetProduct?.image);
            const status = off.status;
            return <article className="offer-admin-card" key={off._id}>
              <div className="offer-admin-card-photo">{cardImage ? <img src={cardImage} alt={`${off.name} offer`} loading="lazy" /> : <div className="offer-admin-image-empty"><ImageIcon size={28} /><span>Offer image not set</span></div>}<span className="offer-admin-discount">{off.type === 'percentage' ? `${off.value}% OFF` : `${formatMoney(off.value)} OFF`}</span></div>
              <div className="offer-admin-card-main"><h2>{off.name}</h2><p>{off.description || 'No offer description.'}</p><div className="offer-admin-meta"><span><Tag size={14} /> {off.type === 'percentage' ? 'Percentage Discount' : 'Fixed Amount'}</span><span><PackageCheck size={14} /> {categoryIds.length ? `Selected Categories${targetCategoryNames.length ? ` · ${targetCategoryNames.join(', ')}` : ''}` : productIds.length ? `${productIds.length} Selected Product${productIds.length === 1 ? '' : 's'}` : 'All Products'}</span><span><CalendarDays size={14} /> {off.startsAt ? formatDateTime(off.startsAt) : 'Starts immediately'} – {off.endsAt ? formatDateTime(off.endsAt) : 'No end date'}</span></div><OfferBadge status={status} /></div>
              <div className="offer-admin-card-actions"><button type="button" onClick={() => openEditOffer(off)}><Edit3 size={14} /> Edit</button><button type="button" className="offer-admin-toggle" onClick={() => toggleOffer(off)}><Power size={14} /> {off.active ? 'Disable' : 'Enable'}</button><button type="button" className="offer-admin-delete" onClick={() => setConfirmState({ open: true, title: `Delete "${off.name}"?`, message: 'This offer will be permanently removed. Please confirm that this is the correct offer.', confirmLabel: 'Delete Offer', danger: true, onConfirm: async () => { try { await adminRequest(`/admin/offers/${off._id}`, { method: 'DELETE' }); notify(`Deleted "${off.name}".`); onReload(); } catch (err: any) { notify(err.message || 'Delete failed.', 'error'); } finally { setConfirmState((s: any) => ({ ...s, open: false })); } } })}><Trash2 size={14} /> Delete</button></div>
            </article>;
          })}
        </div> : <div className="offer-admin-empty"><Gift size={32} /><h2>{search || filter !== 'All' || typeFilter !== 'all' ? 'No matching offers' : 'No offers yet'}</h2><p>{search || filter !== 'All' || typeFilter !== 'all' ? 'Try another search or filter.' : 'Create an offer to share a real promotion with your customers.'}</p>{!search && filter === 'All' && typeFilter === 'all' && <button type="button" className="offer-admin-primary" onClick={openNewOffer}><Plus size={16} /> Add New Offer</button>}</div>}
        <div className="offer-admin-count">Showing {visible.length} {visible.length === 1 ? 'offer' : 'offers'}</div>

      {/* TWO-COLUMN CREATE / EDIT OFFER MODAL WITH LIVE PREVIEW */}
      {offerModal.open && offerModal.data && <div className="offer-admin-modal-backdrop" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) closeOfferModal(); }}><section className="offer-admin-modal" role="dialog" aria-modal="true" aria-labelledby="offer-modal-title" style={{ background: palette.card, color: palette.text }}>
        <header><span><Gift size={21} /><small>MENU MANAGEMENT</small><h2 id="offer-modal-title">{offerModal.mode === 'edit' ? 'Edit Offer' : 'Create New Offer'}</h2></span><button type="button" aria-label="Close offer form" onClick={closeOfferModal}><X size={22} /></button></header>
        <form onSubmit={handleSaveOffer}>
          <div className="offer-admin-modal-content"><div className="offer-admin-form-column">
            <label>Offer Name *<input required maxLength={120} value={offerModal.data.name} onChange={(e) => updateOffer({ name: e.target.value })} placeholder="e.g. Summer Sip" /></label>
            <label>Description<textarea rows={3} value={offerModal.data.description || ''} onChange={(e) => updateOffer({ description: e.target.value })} placeholder="Describe this offer" /></label>
            <label>Offer Image<input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFile(f); setPreview(URL.createObjectURL(f)); } }} /></label>
            {file && <div className="offer-admin-picked-file"><span>{file.name}</span><button type="button" onClick={() => { setFile(null); setPreview(''); if (fileRef.current) fileRef.current.value = ''; }}>Cancel replacement</button></div>}
            {!file && offerModal.data.image && <button type="button" className="offer-admin-cancel" onClick={() => updateOffer({ image: '' })}>Remove current image</button>}
            <div className="offer-admin-form-row"><label>Discount Type *<select value={offerModal.data.type} onChange={(e) => updateOffer({ type: e.target.value })}><option value="percentage">Percentage</option><option value="fixed">Fixed Amount</option></select></label><label>Discount Value *<span className="offer-admin-value-input"><input type="number" step="0.01" min="0.01" max={offerModal.data.type === 'percentage' ? 100 : undefined} required value={offerModal.data.value} onChange={(e) => updateOffer({ value: e.target.value })} />{offerModal.data.type === 'percentage' ? '%' : '$'}</span></label></div>
            <fieldset className="offer-admin-scope"><legend>Offer Applies To *</legend><label><input type="radio" name="offer-scope" checked={offerScope === 'all'} onChange={() => { setOfferScope('all'); setSelectedProductIds([]); }} /> All Products</label><label><input type="radio" name="offer-scope" checked={offerScope === 'selected'} onChange={() => { setOfferScope('selected'); if (!selectedProductIds.length) setSelectedProductIds([]); }} /> Selected Products</label>{offerScope === 'categories' && <label><input type="radio" name="offer-scope" checked readOnly /> Existing category scope <small>Current category targeting ({categoryNames(offerModal.data.categories).join(', ') || 'categories'}) will be preserved.</small></label>}</fieldset>
            {offerScope === 'selected' && idsOf(offerModal.data.categories).length > 0 && <small className="offer-admin-scope-note">Existing category targeting ({categoryNames(offerModal.data.categories).join(', ') || 'categories'}) will remain in effect along with the selected products.</small>}
            {offerScope === 'selected' && <div className="offer-admin-product-picker"><label className="offer-admin-search"><Search size={16} /><input value={productSearch} onChange={(e) => setProductSearch(e.target.value)} placeholder="Search products..." aria-label="Search products" /></label><div className="offer-admin-selected-products">{selectedProductIds.map((id) => { const p = products.find((item: any) => String(item._id) === id); return <button type="button" key={id} onClick={() => setSelectedProductIds((prev) => prev.filter((current) => current !== id))}>{p?.name || 'Selected product'} <X size={13} /></button>; })}{!selectedProductIds.length && <small>No products selected yet.</small>}</div><div className="offer-admin-product-options">{products.filter((p: any) => `${p.name} ${p.description || ''}`.toLowerCase().includes(productSearch.toLowerCase())).map((p: any) => <label key={p._id}><input type="checkbox" checked={selectedProductIds.includes(String(p._id))} onChange={(e) => setSelectedProductIds((prev) => e.target.checked ? [...prev, String(p._id)] : prev.filter((id) => id !== String(p._id)))} /><span>{p.name}</span><small>{Object.values(p.prices || {}).some((v: any) => Number(v) > 0) ? 'Priced' : 'Price needed'}</small></label>)}</div></div>}
            <div className="offer-admin-form-row"><label>Start Date<input type="datetime-local" value={offerModal.data.startsAt || ''} onChange={(e) => updateOffer({ startsAt: e.target.value })} /></label><label>End Date<input type="datetime-local" value={offerModal.data.endsAt || ''} onChange={(e) => updateOffer({ endsAt: e.target.value })} /></label></div>
            <label className="offer-admin-active-toggle"><input type="checkbox" checked={Boolean(offerModal.data.active)} onChange={(e) => updateOffer({ active: e.target.checked })} /> Enable Offer</label>
          </div><aside className="offer-admin-preview"><span><Eye size={16} /> Offer Preview</span><div className="offer-admin-preview-card"><div>{(preview || resolveImg(offerModal.data.image)) ? <img src={preview || resolveImg(offerModal.data.image)} alt="Selected offer preview" /> : <div className="offer-admin-image-empty"><ImageIcon size={32} /><span>Choose an image to preview</span></div>}<b>{offerModal.data.type === 'percentage' ? `${Number(offerModal.data.value) || 0}% OFF` : `${formatMoney(offerModal.data.value || 0)} OFF`}</b></div><section><strong>{offerModal.data.name || 'Offer title'}</strong><p>{offerModal.data.description || 'Offer description will appear here.'}</p><small>{offerScope === 'all' ? 'All Products' : offerScope === 'categories' ? 'Existing category scope' : `${selectedProductIds.length} selected product${selectedProductIds.length === 1 ? '' : 's'}`}</small></section></div></aside></div>
          <footer><button type="button" className="offer-admin-cancel" onClick={closeOfferModal}>Cancel</button><button type="submit" className="offer-admin-primary" disabled={saving}><Check size={16} /> {saving ? 'Saving...' : offerModal.mode === 'edit' ? 'Save Offer' : 'Create Offer'}</button></footer>
        </form>
      </section></div>}
    </div>
  );
}

/* ============================================================================
   6. DELIVERY SETTINGS (MAPPED TO EXISTING SETTINGS MODEL FIELDS)
============================================================================ */
function DeliverySection({ settings, palette, notify, onSaved }: any) {
  const [form, setForm] = useState({
    deliveryEnabled: settings.deliveryEnabled !== false,
    pickupEnabled: settings.pickupEnabled !== false,
    motoEnabled: settings.motoEnabled !== false,
    dhaweeyeEnabled: settings.dhaweeyeEnabled !== false,
    deliveryFee: settings.deliveryFee ?? 0,
    pickupInstructions: settings.pickupInstructions || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await adminRequest('/admin/settings', { method: 'PATCH', body: JSON.stringify(form) });
      notify('Delivery settings saved.');
      onSaved(updated);
    } catch (err: any) {
      notify(err.message || 'Could not save delivery settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="siptea-card" style={{ maxWidth: 680, padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Delivery Settings</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13.5, color: palette.muted }}>
          Configure delivery channels, fees, and pickup instructions.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {[
          ['deliveryEnabled', 'Delivery Availability'],
          ['pickupEnabled', 'Pickup Availability (Free)'],
          ['motoEnabled', 'Moto Delivery'],
          ['dhaweeyeEnabled', 'Dhaweeye Delivery'],
        ].map(([key, label]) => (
          <label
            key={key}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: 14,
              borderRadius: 12,
              border: `1px solid ${palette.border}`,
              fontSize: 13.5,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={Boolean((form as any)[key])}
              onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
            />
            {label}
          </label>
        ))}
      </div>

      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Delivery Fee ($)</label>
        <input
          className="siptea-input"
          type="number"
          step="0.01"
          min="0"
          value={form.deliveryFee}
          onChange={(e) => setForm((p) => ({ ...p, deliveryFee: Number(e.target.value) }))}
        />
      </div>

      <div>
        <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Delivery & Pickup Information</label>
        <textarea
          className="siptea-input"
          rows={3}
          value={form.pickupInstructions}
          onChange={(e) => setForm((p) => ({ ...p, pickupInstructions: e.target.value }))}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" disabled={saving} className="siptea-btn" style={{ padding: '11px 22px', borderRadius: 12, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}

/* ============================================================================
   7. BUSINESS SETTINGS
============================================================================ */
function BusinessSection({ settings, palette, notify, uploadImage, onSaved }: any) {
  const [form, setForm] = useState({
    businessName: settings.businessName || 'SIP TEA',
    tagline: settings.tagline || 'Good Tea, Good Mood.',
    phonePrimary: settings.phonePrimary || '',
    phoneSecondary: settings.phoneSecondary || '',
    whatsappNumber: settings.whatsappNumber || '',
    address: settings.address || '',
    openingHours: settings.openingHours || '',
    logo: settings.logo || '',
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [saving, setSaving] = useState(false);
  const logoRef = useRef<HTMLInputElement>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let logoUrl = form.logo;
      if (logoFile) logoUrl = await uploadImage(logoFile);
      const updated = await adminRequest('/admin/settings', {
        method: 'PATCH',
        body: JSON.stringify({ ...form, logo: logoUrl }),
      });
      notify('Business settings saved.');
      onSaved(updated);
    } catch (err: any) {
      notify(err.message || 'Could not save business settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="siptea-card" style={{ maxWidth: 760, padding: 26, display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div>
        <h3 style={{ margin: 0, fontSize: 20, fontWeight: 800 }}>Business Settings</h3>
        <p style={{ margin: '4px 0 0', fontSize: 13.5, color: palette.muted }}>Manage your SIP TEA store profile and contact channels.</p>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <img
          src={logoPreview || resolveImg(form.logo) || '/assets/sip-tea-logo.png'}
          alt="Business logo"
          style={{ width: 72, height: 72, borderRadius: 16, objectFit: 'cover', border: `1px solid ${palette.border}` }}
        />
        <div>
          <input
            ref={logoRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) {
                setLogoFile(f);
                setLogoPreview(URL.createObjectURL(f));
              }
            }}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="siptea-btn"
            onClick={() => logoRef.current?.click()}
            style={{ padding: '9px 14px', borderRadius: 10, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text, fontSize: 12.5, fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Upload size={14} color="#C58B55" /> Upload Business Logo
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Business Name</label>
          <input className="siptea-input" value={form.businessName} onChange={(e) => setForm((p) => ({ ...p, businessName: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>WhatsApp Business Number</label>
          <input className="siptea-input" value={form.whatsappNumber} onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Primary Phone</label>
          <input className="siptea-input" value={form.phonePrimary} onChange={(e) => setForm((p) => ({ ...p, phonePrimary: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Secondary Phone</label>
          <input className="siptea-input" value={form.phoneSecondary} onChange={(e) => setForm((p) => ({ ...p, phoneSecondary: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Opening Hours</label>
          <input className="siptea-input" value={form.openingHours} onChange={(e) => setForm((p) => ({ ...p, openingHours: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Business Address</label>
          <input className="siptea-input" value={form.address} onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))} />
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Tagline / Business Description</label>
          <textarea className="siptea-input" rows={2} value={form.tagline} onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))} />
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="submit" disabled={saving} className="siptea-btn" style={{ padding: '11px 22px', borderRadius: 12, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}>
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}

/* ============================================================================
   8. PROFILE & ACCOUNT
============================================================================ */
function ProfileSection({ me, palette, notify, uploadImage, onProfileUpdated, onLogout }: any) {
  const [profile, setProfile] = useState({ name: me?.name || '', email: me?.email || '', avatar: me?.avatar || '' });
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const avatarRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setProfile({ name: me?.name || '', email: me?.email || '', avatar: me?.avatar || '' });
  }, [me?.id, me?._id, me?.name, me?.email, me?.avatar]);

  useEffect(() => {
    if (!avatarPreview.startsWith('blob:')) return;
    return () => URL.revokeObjectURL(avatarPreview);
  }, [avatarPreview]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      let avatarUrl = profile.avatar;
      if (avatarFile) avatarUrl = await uploadImage(avatarFile);
      const res = await adminRequest('/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({ name: profile.name, email: profile.email, avatar: avatarUrl }),
      });
      const updatedAdmin = res.admin;
      setProfile({ name: updatedAdmin?.name || '', email: updatedAdmin?.email || '', avatar: updatedAdmin?.avatar || '' });
      setAvatarFile(null);
      setAvatarPreview('');
      if (avatarRef.current) avatarRef.current.value = '';
      onProfileUpdated(updatedAdmin);
      notify('Administrator profile updated.');
    } catch (err: any) {
      notify(err.message || 'Could not update profile.', 'error');
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.newPassword.length < 12) return notify('New password must be at least 12 characters.', 'error');
    if (passwords.newPassword !== passwords.confirm) return notify('Passwords do not match.', 'error');
    try {
      await adminRequest('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ currentPassword: passwords.currentPassword, newPassword: passwords.newPassword }),
      });
      setPasswords({ currentPassword: '', newPassword: '', confirm: '' });
      notify('Password updated successfully.');
    } catch (err: any) {
      notify(err.message || 'Could not update password.', 'error');
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20, maxWidth: 880 }}>
      <form onSubmit={saveProfile} className="siptea-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>Administrator Profile</h3>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img
            src={avatarPreview || resolveImg(profile.avatar) || '/assets/sip-tea-logo.png'}
            alt="Admin"
            style={{ width: 64, height: 64, borderRadius: 16, objectFit: 'cover', border: '1px solid #C58B55' }}
          />
          <div>
            <input
              ref={avatarRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  setAvatarFile(f);
                  setAvatarPreview(URL.createObjectURL(f));
                }
              }}
              style={{ display: 'none' }}
            />
            <button
              type="button"
              className="siptea-btn"
              onClick={() => avatarRef.current?.click()}
              style={{ padding: '8px 14px', borderRadius: 10, border: `1px solid ${palette.border}`, background: 'transparent', color: palette.text, fontSize: 12.5, fontWeight: 600 }}
            >
              Change Photo
            </button>
          </div>
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Administrator Name</label>
          <input className="siptea-input" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Email</label>
          <input className="siptea-input" type="email" value={profile.email} onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))} />
        </div>
        <div style={{ fontSize: 12.5, color: palette.muted, padding: 12, borderRadius: 10, background: palette.cardAlt }}>
          Username: <strong>{me?.username || 'admin'}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
          <button
            type="button"
            className="siptea-btn"
            onClick={onLogout}
            style={{ padding: '9px 14px', borderRadius: 10, background: 'rgba(225,29,72,0.12)', color: '#E11D48', fontWeight: 600, fontSize: 13 }}
          >
            Logout
          </button>
          <button type="submit" className="siptea-btn" style={{ padding: '10px 18px', borderRadius: 10, background: '#2B1D18', color: '#FAF5ED', fontWeight: 700 }}>
            Save Profile
          </button>
        </div>
      </form>

      <form onSubmit={changePassword} className="siptea-card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h3 style={{ margin: 0, fontSize: 19, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Lock size={18} color="#C58B55" /> Change Password
        </h3>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Current Password</label>
          <input
            className="siptea-input"
            type="password"
            value={passwords.currentPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>New Password (min 12 chars)</label>
          <input
            className="siptea-input"
            type="password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Confirm New Password</label>
          <input
            className="siptea-input"
            type="password"
            value={passwords.confirm}
            onChange={(e) => setPasswords((p) => ({ ...p, confirm: e.target.value }))}
          />
        </div>
        <button type="submit" className="siptea-btn" style={{ padding: '11px 18px', borderRadius: 10, background: '#493126', color: '#FAF5ED', fontWeight: 700 }}>
          Update Password
        </button>
      </form>
    </div>
  );
}

/* ============================================================================
   ADMIN LOGIN SCREEN
============================================================================ */
function AdminLoginScreen({ onSuccess }: { onSuccess: (token: string, admin: any) => void }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const data = await adminRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username: username.trim(), password }),
      });
      onSuccess(data.token, data.admin);
    } catch (err: any) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#FAF5ED',
        color: '#2B1D18',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      <form
        onSubmit={submit}
        style={{
          width: '100%',
          maxWidth: 420,
          background: '#FFFFFF',
          border: '1px solid #E9DED2',
          borderRadius: 22,
          padding: 32,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <SipTeaLogo size={42} />
          <div>
            <div style={{ fontSize: 18, fontWeight: 800 }}>SIP TEA</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: '0.2em', color: '#C58B55' }}>ADMIN STUDIO</div>
          </div>
        </div>
        <h2 style={{ margin: '8px 0 0', fontSize: 22, fontWeight: 800 }}>Sign in to Admin Studio</h2>
        {error && (
          <div style={{ padding: 12, borderRadius: 10, background: '#FFE4E6', color: '#9F1239', fontSize: 13 }}>{error}</div>
        )}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Username</label>
          <input
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={{ width: '100%', padding: '11px 14px', borderRadius: 12, border: '1px solid #E9DED2', fontSize: 14 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Password</label>
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{ width: '100%', padding: '11px 14px', borderRadius: 12, border: '1px solid #E9DED2', fontSize: 14 }}
          />
        </div>
        <button
          type="submit"
          disabled={busy}
          style={{
            marginTop: 6,
            padding: '12px 18px',
            borderRadius: 12,
            border: 'none',
            background: '#2B1D18',
            color: '#FAF5ED',
            fontWeight: 700,
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          {busy ? 'Signing in...' : 'Sign In'}
        </button>
        <Link to="/" style={{ textAlign: 'center', fontSize: 13, color: '#82766D', textDecoration: 'none' }}>
          ← Back to SIP TEA Storefront
        </Link>
      </form>
    </div>
  );
}

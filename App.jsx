import React, { useState, useEffect, useMemo } from 'react';
import { MotionConfig, motion, AnimatePresence } from 'motion/react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  LayoutDashboard,
  Pill,
  Layers,
  Users,
  Boxes,
  ShoppingCart,
  GitBranch,
  Clock,
  AlertTriangle,
  BarChart3,
  Settings,
  Menu,
  Bell,
  ChevronDown,
  Search,
  Plus,
  Minus,
  Pencil,
  Trash2,
  Hourglass,
  CheckCircle2,
  ArrowRight,
  User,
  Lock,
  Eye,
  EyeOff,
  X,
  RefreshCw,
  LogOut,
  FileDown,
  PackagePlus,
  Mail,
  Building2,
  ShieldCheck,
  Calendar,
  Sparkles,
  ArrowLeft,
  TrendingUp,
  Receipt,
  Check,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import emblemImg from './src/assets/images/smart_pharmacy_emblem_1794671480962.jpg';
import heroShowcaseImg from './src/assets/images/pharmacy_hero_showcase_1794671480688.jpg';

const EASE_OUT = [0.16, 1, 0.3, 1];

const CHART_COLORS = [
  '#0D9488',
  '#2563EB',
  '#7C3AED',
  '#EC4899',
  '#F59E0B',
  '#06B6D4',
  '#10B981',
  '#6366F1',
];

const TOP_MEDICINE_BAR_STYLES = [
  { bar: 'bg-gradient-to-r from-teal-500 to-cyan-500', dot: 'bg-teal-500' },
  { bar: 'bg-gradient-to-r from-blue-600 to-indigo-500', dot: 'bg-blue-600' },
  { bar: 'bg-gradient-to-r from-violet-600 to-fuchsia-500', dot: 'bg-violet-600' },
  { bar: 'bg-gradient-to-r from-rose-500 to-pink-500', dot: 'bg-rose-500' },
  { bar: 'bg-gradient-to-r from-amber-500 to-orange-500', dot: 'bg-amber-500' },
  { bar: 'bg-gradient-to-r from-emerald-500 to-teal-500', dot: 'bg-emerald-500' },
];

function BrandEmblem({ sizeClass = 'w-10 h-10' }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (imgFailed) {
    return (
      <div
        className={`${sizeClass} rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 flex items-center justify-center shrink-0 ring-1 ring-white/25 shadow-sm`}
      >
        <svg width="22" height="22" viewBox="0 0 48 48" fill="none" aria-hidden="true">
          <path d="M19 6H29V19H42V29H29V42H19V29H6V19H19V6Z" fill="#FFFFFF" />
          <path
            d="M27 38C27 30.8 32.8 25 40 25C40.5 25 41 25.03 41.5 25.08C41.15 32.15 35.4 37.8 28.3 38C27.86 38.01 27.43 38 27 38Z"
            fill="#5EEAD4"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src={emblemImg}
      alt="Smart Pharmacy emblem"
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} rounded-xl object-cover shrink-0 ring-1 ring-white/20 shadow-sm`}
    />
  );
}

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'sales', label: 'Sales & Billing', icon: ShoppingCart },
      { id: 'fefo', label: 'FEFO Processing', icon: GitBranch },
    ],
  },
  {
    title: 'Inventory & Stock',
    items: [
      { id: 'medicines', label: 'Medicines', icon: Pill },
      { id: 'batches', label: 'Batch Management', icon: Boxes },
      { id: 'categories', label: 'Categories', icon: Layers },
      { id: 'suppliers', label: 'Suppliers', icon: Users },
    ],
  },
  {
    title: 'Alerts & Reports',
    items: [
      { id: 'expiry', label: 'Expiry Management', icon: Clock },
      { id: 'low-stock', label: 'Low Stock', icon: AlertTriangle },
      { id: 'reports', label: 'Sales Reports', icon: BarChart3 },
      { id: 'settings', label: 'Settings', icon: Settings },
    ],
  },
];

const TAB_TITLES = {
  dashboard: 'Dashboard',
  medicines: 'Medicines Management',
  categories: 'Categories',
  suppliers: 'Suppliers Directory',
  batches: 'Batch Management',
  sales: 'Sales & Billing',
  fefo: 'FEFO Processing',
  expiry: 'Expiry Management',
  'low-stock': 'Low Stock Alert',
  reports: 'Sales Reports',
  settings: 'System Settings',
};

function computeUniqueBatchCode(medicineName, existingBatches, saltOffset = 0) {
  const cleanPrefix =
    (medicineName || 'MED').replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'MED';
  const existingSet = new Set((existingBatches || []).map((b) => b.batch_code));
  const matchingCount = (existingBatches || []).filter((b) =>
    (b.batch_code || '').startsWith(`B-${cleanPrefix}-`)
  ).length;

  let seq = matchingCount + 1 + saltOffset;
  while (true) {
    const candidate = `B-${cleanPrefix}-${String(seq).padStart(3, '0')}`;
    if (!existingSet.has(candidate)) {
      return candidate;
    }
    seq += 1;
  }
}

export default function App({ apiBaseUrl = 'http://127.0.0.1:5000' }) {
  // Public Starting Webpage & Account Auth State ('landing' | 'login' | 'register' | 'app')
  const [authScreen, setAuthScreen] = useState('landing');
  const [currentUser, setCurrentUser] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [registerForm, setRegisterForm] = useState({
    full_name: '',
    pharmacy_name: 'Smart Pharmacy',
    username: '',
    email: '',
    role: 'Pharmacist',
    password: '',
    confirmPassword: '',
  });
  const [showRegPassword, setShowRegPassword] = useState(false);

  // Main Application State
  const [activeTab, setActiveTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);

  const [medicines, setMedicines] = useState([]);
  const [batches, setBatches] = useState([]);
  const [dashboardData, setDashboardData] = useState({
    stats: {
      total_medicines: 0,
      total_stock: 0,
      today_sales: 0,
      low_stock: 0,
      expiring_soon: 0,
      expired: 0,
    },
    monthly_sales: [],
    recent_sales: [],
    top_selling: [],
  });

  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Search & pagination states
  const [globalSearch, setGlobalSearch] = useState('');
  const [medicineSearch, setMedicineSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Sales & Billing Cart state
  const [salesSearch, setSalesSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [billingBusy, setBillingBusy] = useState(false);
  const [billingMessage, setBillingMessage] = useState(null);
  const [lastFefoReceipt, setLastFefoReceipt] = useState([]);
  const [expandedSaleIds, setExpandedSaleIds] = useState({});
  const [expiryActionMsg, setExpiryActionMsg] = useState(null);
  const [expiryBusy, setExpiryBusy] = useState(false);

  // FEFO Processing tab state
  const [fefoMedicineId, setFefoMedicineId] = useState('');
  const [fefoQty, setFefoQty] = useState(120);
  const [fefoResult, setFefoResult] = useState(null);
  const [fefoError, setFefoError] = useState('');
  const [fefoLoading, setFefoLoading] = useState(false);

  // Expiry & Reports filters
  const [expiryFilter, setExpiryFilter] = useState('All');
  const [reportPeriod, setReportPeriod] = useState('monthly');
  const [reportYear, setReportYear] = useState(String(new Date().getFullYear()));
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 3);
    return d.toISOString().slice(0, 10);
  });
  const [reportEndDate, setReportEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reportData, setReportData] = useState({
    period: 'monthly',
    summary: { total_revenue: 0, total_orders: 0, total_units: 0, avg_order_value: 0 },
    series: [],
    top_selling: [],
    transactions: [],
  });
  const [reportLoading, setReportLoading] = useState(false);
  const [reportSalesSearch, setReportSalesSearch] = useState('');
  const [expandedReportSaleIds, setExpandedReportSaleIds] = useState({});

  // Modals (Add/Edit Medicine, Add Batch)
  const [medicineModalOpen, setMedicineModalOpen] = useState(false);
  const [editingMedicine, setEditingMedicine] = useState(null);
  const [medicineForm, setMedicineForm] = useState({
    name: '',
    category: 'Painkiller',
    manufacturer: '',
    selling_price: '',
    min_level: '20',
    batch_code: '',
    initial_quantity: '',
    expiry_date: '',
  });

  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchSalt, setBatchSalt] = useState(0);
  const [batchForm, setBatchForm] = useState({
    medicine_id: '',
    batch_code: '',
    quantity: '',
    expiry_date: '',
  });

  const [pharmacySettings, setPharmacySettings] = useState({
    pharmacyName: 'Smart Pharmacy',
    expiryWindowDays: 60,
    defaultMinStock: 20,
    currencySymbol: '₹',
  });
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const currency = pharmacySettings.currencySymbol;

  const userInitials = useMemo(() => {
    const name = currentUser?.full_name || 'Admin';
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('');
  }, [currentUser]);

  const fetchAllData = async () => {
    setLoading(true);
    setApiError('');
    try {
      const [invRes, batchRes, dashRes] = await Promise.all([
        fetch(`${apiBaseUrl}/api/inventory`),
        fetch(`${apiBaseUrl}/api/batches`),
        fetch(`${apiBaseUrl}/api/dashboard`),
      ]);

      if (!invRes.ok) {
        throw new Error(`Inventory API returned status ${invRes.status}`);
      }
      const invJson = await invRes.json();
      const invList = invJson.medicines || [];
      setMedicines(invList);

      if (invList.length > 0 && !fefoMedicineId) {
        setFefoMedicineId(String(invList[0].medicine_id));
      }

      if (batchRes.ok) {
        const batchJson = await batchRes.json();
        setBatches(batchJson.batches || []);
      }

      if (dashRes.ok) {
        const dashJson = await dashRes.json();
        setDashboardData(dashJson);
      } else {
        const dashErr = await dashRes.json().catch(() => ({}));
        setApiError(
          dashErr.error || `Dashboard API returned status ${dashRes.status}`
        );
      }
    } catch (err) {
      setApiError(
        err instanceof Error
          ? `Unable to connect to pharmacy API (${err.message}). Ensure the backend server is running.`
          : 'Unable to connect to pharmacy API.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchReports = async (
    period = reportPeriod,
    year = reportYear,
    startDate = reportStartDate,
    endDate = reportEndDate
  ) => {
    setReportLoading(true);
    try {
      const params = new URLSearchParams({ period, year });
      if (period === 'custom' && startDate && endDate) {
        params.set('start_date', startDate);
        params.set('end_date', endDate);
      }
      const res = await fetch(`${apiBaseUrl}/api/reports?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setReportData(data);
      }
    } catch (_err) {
      // Handled gracefully by apiError banner if backend is offline
    } finally {
      setReportLoading(false);
    }
  };

  useEffect(() => {
    if (authScreen === 'app') {
      fetchAllData();
      fetchReports();
    }
  }, [authScreen]);

  useEffect(() => {
    if (authScreen === 'app' && activeTab === 'reports') {
      fetchReports(reportPeriod, reportYear, reportStartDate, reportEndDate);
    }
  }, [reportPeriod, reportYear, activeTab]);

  // Auto-assign a unique batch number whenever the selected medicine changes in Add Batch modal
  const assignBatchCodeForMedicine = async (medicineId, salt = 0) => {
    const med = medicines.find((m) => String(m.medicine_id) === String(medicineId));
    if (!med) return;
    const localCandidate = computeUniqueBatchCode(med.name, batches, salt);
    setBatchForm((prev) => ({
      ...prev,
      medicine_id: String(medicineId),
      batch_code: localCandidate,
    }));

    if (salt === 0) {
      try {
        const res = await fetch(
          `${apiBaseUrl}/api/batches/next-code?medicine_id=${encodeURIComponent(medicineId)}`
        );
        if (res.ok) {
          const json = await res.json();
          if (json.batch_code) {
            setBatchForm((prev) =>
              prev.medicine_id === String(medicineId)
                ? { ...prev, batch_code: json.batch_code }
                : prev
            );
          }
        }
      } catch (_err) {
        // Local unique generator already populated a collision-free code
      }
    }
  };

  const openAddBatchModal = (preselectedMedicineId = '') => {
    const targetMedId =
      preselectedMedicineId || (medicines[0] ? String(medicines[0].medicine_id) : '');
    setBatchSalt(0);
    setBatchForm({
      medicine_id: targetMedId,
      batch_code: '',
      quantity: '',
      expiry_date: '',
    });
    setBatchModalOpen(true);
    if (targetMedId) {
      assignBatchCodeForMedicine(targetMedId, 0);
    }
  };

  // Auth Handlers
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: loginForm.username,
          password: loginForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Invalid credentials');
      }
      setCurrentUser(data.user);
      if (data.user?.pharmacy_name) {
        setPharmacySettings((prev) => ({ ...prev, pharmacyName: data.user.pharmacy_name }));
      }
      setAuthScreen('app');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (registerForm.password !== registerForm.confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    if (registerForm.password.length < 6) {
      setAuthError('Password must be at least 6 characters.');
      return;
    }

    setAuthBusy(true);
    try {
      const res = await fetch(`${apiBaseUrl}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: registerForm.full_name,
          pharmacy_name: registerForm.pharmacy_name,
          username: registerForm.username,
          email: registerForm.email,
          role: registerForm.role,
          password: registerForm.password,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }
      setCurrentUser(data.user);
      if (data.user?.pharmacy_name) {
        setPharmacySettings((prev) => ({ ...prev, pharmacyName: data.user.pharmacy_name }));
      }
      setAuthScreen('app');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to create account');
    } finally {
      setAuthBusy(false);
    }
  };

  // Derived collections from live API data
  const categoriesSummary = useMemo(() => {
    const map = new Map();
    medicines.forEach((m) => {
      const key = m.category || 'Uncategorized';
      const existing = map.get(key) || {
        category: key,
        count: 0,
        totalStock: 0,
        avgPrice: 0,
        sumPrice: 0,
      };
      existing.count += 1;
      existing.totalStock += Number(m.total_stock || 0);
      existing.sumPrice += Number(m.selling_price || 0);
      existing.avgPrice = existing.sumPrice / existing.count;
      map.set(key, existing);
    });
    return Array.from(map.values());
  }, [medicines]);

  const suppliersSummary = useMemo(() => {
    const map = new Map();
    medicines.forEach((m) => {
      const key = m.manufacturer || 'Unknown';
      const existing = map.get(key) || { manufacturer: key, medicines: [], totalStock: 0 };
      existing.medicines.push(m.name);
      existing.totalStock += Number(m.total_stock || 0);
      map.set(key, existing);
    });
    return Array.from(map.values());
  }, [medicines]);

  const filteredMedicines = useMemo(() => {
    const q = (medicineSearch || globalSearch).trim().toLowerCase();
    return medicines.filter((m) => {
      const matchesQuery =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q) ||
        m.manufacturer.toLowerCase().includes(q) ||
        (m.code && m.code.toLowerCase().includes(q));
      const matchesCat = categoryFilter === 'All' || m.category === categoryFilter;
      return matchesQuery && matchesCat;
    });
  }, [medicines, medicineSearch, globalSearch, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredMedicines.length / itemsPerPage));
  const paginatedMedicines = useMemo(() => {
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * itemsPerPage;
    return filteredMedicines.slice(start, start + itemsPerPage);
  }, [filteredMedicines, currentPage, totalPages]);

  const salesFilteredMedicines = useMemo(() => {
    const q = salesSearch.trim().toLowerCase();
    return medicines.filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.category.toLowerCase().includes(q)
    );
  }, [medicines, salesSearch]);

  const expiredBatches = useMemo(
    () => batches.filter((b) => b.expiry_status === 'Expired' && b.quantity > 0),
    [batches]
  );
  const expiringSoonBatches = useMemo(
    () => batches.filter((b) => b.expiry_status === 'Expiring Soon' && b.quantity > 0),
    [batches]
  );
  const safeBatches = useMemo(
    () => batches.filter((b) => b.expiry_status === 'Safe' && b.quantity > 0),
    [batches]
  );

  const visibleExpiryBatches = useMemo(() => {
    if (expiryFilter === 'Expired') return expiredBatches;
    if (expiryFilter === 'Expiring Soon') return expiringSoonBatches;
    if (expiryFilter === 'Safe') return safeBatches;
    return batches.filter((b) => b.quantity > 0);
  }, [batches, expiredBatches, expiringSoonBatches, safeBatches, expiryFilter]);

  const lowStockItems = useMemo(() => {
    return medicines
      .filter((m) => Number(m.total_stock || 0) < Number(m.min_level || 20))
      .map((m) => {
        const activeMedBatches = batches.filter(
          (b) =>
            b.medicine_id === m.medicine_id &&
            b.quantity > 0 &&
            b.expiry_status !== 'Expired'
        );
        return {
          ...m,
          batch_codes: activeMedBatches.map((b) => b.batch_code),
          active_batch_count: activeMedBatches.length,
        };
      });
  }, [medicines, batches]);

  // Cart Handlers
  const addToCart = (med) => {
    setBillingMessage(null);
    if (med.total_stock <= 0) {
      setBillingMessage({
        type: 'error',
        text: `${med.name} is currently out of non-expired stock.`,
      });
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.medicine_id === med.medicine_id);
      if (existing) {
        if (existing.quantity + 1 > med.total_stock) {
          setBillingMessage({
            type: 'error',
            text: `Cannot exceed available non-expired stock (${med.total_stock}) for ${med.name}.`,
          });
          return prev;
        }
        return prev.map((item) =>
          item.medicine_id === med.medicine_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [
        ...prev,
        {
          medicine_id: med.medicine_id,
          name: med.name,
          category: med.category,
          selling_price: Number(med.selling_price),
          max_stock: Number(med.total_stock),
          quantity: 1,
        },
      ];
    });
  };

  const updateCartQty = (medicineId, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.medicine_id !== medicineId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty > item.max_stock) return item;
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (medicineId) => {
    setCart((prev) => prev.filter((item) => item.medicine_id !== medicineId));
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.selling_price * item.quantity, 0),
    [cart]
  );

  const handleGenerateBill = async () => {
    if (cart.length === 0) return;
    setBillingBusy(true);
    setBillingMessage(null);

    try {
      const res = await fetch(`${apiBaseUrl}/api/sell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((item) => ({
            medicine_id: item.medicine_id,
            quantity: item.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to process combined bill');
      }

      const itemReceipts =
        Array.isArray(data.items) && data.items.length > 0
          ? data.items.map((it) => ({
              ...it,
              sale_id: data.sale_id,
              sale_total_amount: data.total_amount,
              total_amount: it.subtotal,
            }))
          : [data];

      setLastFefoReceipt(itemReceipts);
      setCart([]);
      setBillingMessage({
        type: 'success',
        text: `Bill #S${String(data.sale_id).padStart(5, '0')} (${currency}${Number(
          data.total_amount
        ).toLocaleString()}) generated & FEFO stock deducted across ${itemReceipts.length} medicine(s).`,
      });
      await fetchAllData();
      await fetchReports(reportPeriod, reportYear, reportStartDate, reportEndDate);
    } catch (err) {
      setBillingMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Billing failed.',
      });
    } finally {
      setBillingBusy(false);
    }
  };

  // FEFO Processing Simulator / Executor
  const fefoPreviewBatches = useMemo(() => {
    const idNum = Number(fefoMedicineId);
    if (!idNum) return [];
    const medBatches = batches
      .filter((b) => b.medicine_id === idNum && b.quantity > 0 && b.expiry_status !== 'Expired')
      .sort((a, b) => new Date(a.expiry_date).getTime() - new Date(b.expiry_date).getTime());

    let remaining = Math.max(0, Number(fefoQty || 0));
    return medBatches.map((b) => {
      const alloc = Math.min(b.quantity, remaining);
      remaining -= alloc;
      return {
        ...b,
        allocated: alloc,
      };
    });
  }, [batches, fefoMedicineId, fefoQty]);

  const handleExecuteFefoSale = async () => {
    if (!fefoMedicineId || Number(fefoQty) <= 0) return;
    setFefoLoading(true);
    setFefoError('');
    setFefoResult(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/sell`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicine_id: Number(fefoMedicineId),
          quantity: Number(fefoQty),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'FEFO deduction failed');
      setFefoResult(data);
      await fetchAllData();
      await fetchReports(reportPeriod, reportYear, reportStartDate, reportEndDate);
    } catch (err) {
      setFefoError(err instanceof Error ? err.message : 'FEFO deduction failed');
    } finally {
      setFefoLoading(false);
    }
  };

  // Medicine CRUD Handlers
  const openAddMedicineModal = () => {
    setEditingMedicine(null);
    setMedicineForm({
      name: '',
      category: 'Painkiller',
      manufacturer: '',
      selling_price: '',
      min_level: '20',
      batch_code: computeUniqueBatchCode('MED', batches, 0),
      initial_quantity: '',
      expiry_date: '',
    });
    setMedicineModalOpen(true);
  };

  const openEditMedicineModal = (med) => {
    setEditingMedicine(med);
    setMedicineForm({
      name: med.name,
      category: med.category,
      manufacturer: med.manufacturer,
      selling_price: String(med.selling_price),
      min_level: String(med.min_level || 20),
      batch_code: '',
      initial_quantity: '',
      expiry_date: '',
    });
    setMedicineModalOpen(true);
  };

  const handleSaveMedicine = async (e) => {
    e.preventDefault();
    try {
      const url = editingMedicine
        ? `${apiBaseUrl}/api/medicines/${editingMedicine.medicine_id}`
        : `${apiBaseUrl}/api/medicines`;
      const method = editingMedicine ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: medicineForm.name,
          category: medicineForm.category,
          manufacturer: medicineForm.manufacturer,
          selling_price: Number(medicineForm.selling_price),
          min_level: Number(medicineForm.min_level || 20),
          batch_code: medicineForm.batch_code,
          initial_quantity: medicineForm.initial_quantity
            ? Number(medicineForm.initial_quantity)
            : 0,
          expiry_date: medicineForm.expiry_date || null,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to save medicine');
      }
      setMedicineModalOpen(false);
      await fetchAllData();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error saving medicine');
    }
  };

  const handleDeleteMedicine = async (medicineId) => {
    try {
      const res = await fetch(`${apiBaseUrl}/api/medicines/${medicineId}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Cannot delete medicine with existing sales history');
      }
      await fetchAllData();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error deleting medicine');
    }
  };

  const handleSaveBatch = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${apiBaseUrl}/api/batches`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          medicine_id: Number(batchForm.medicine_id),
          batch_code: batchForm.batch_code,
          quantity: Number(batchForm.quantity),
          expiry_date: batchForm.expiry_date,
        }),
      });
      if (!res.ok) {
        const errJson = await res.json();
        throw new Error(errJson.error || 'Failed to add batch');
      }
      setBatchModalOpen(false);
      setBatchForm({ medicine_id: '', batch_code: '', quantity: '', expiry_date: '' });
      await fetchAllData();
    } catch (err) {
      setApiError(err instanceof Error ? err.message : 'Error adding batch');
    }
  };

  const handleRemoveExpiredBatch = async (batchId, batchCode) => {
    setExpiryBusy(true);
    setExpiryActionMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/batches/${batchId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove expired batch');
      }
      setExpiryActionMsg({
        type: 'success',
        text: data.message || `Expired batch ${batchCode} removed from stock.`,
      });
      await fetchAllData();
    } catch (err) {
      setExpiryActionMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove expired batch',
      });
    } finally {
      setExpiryBusy(false);
    }
  };

  const handleRemoveAllExpired = async () => {
    if (expiredBatches.length === 0) return;
    setExpiryBusy(true);
    setExpiryActionMsg(null);
    try {
      const res = await fetch(`${apiBaseUrl}/api/batches/expired`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to remove expired batches');
      }
      setExpiryActionMsg({
        type: 'success',
        text: data.message || 'All expired batches removed from active stock.',
      });
      await fetchAllData();
    } catch (err) {
      setExpiryActionMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to remove expired batches',
      });
    } finally {
      setExpiryBusy(false);
    }
  };

  // PDF Report Generation using jsPDF + jspdf-autotable
  const handleDownloadPdfReport = () => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const periodTitle =
      reportPeriod === 'all'
        ? 'All Time Sales History'
        : reportPeriod === 'custom'
        ? `Custom Date Range (${reportStartDate} to ${reportEndDate})`
        : reportPeriod === 'yearly'
        ? 'Yearly Sales Breakdown'
        : reportPeriod === 'quarterly'
        ? `Quarterly Sales Breakdown (${reportYear})`
        : `Monthly Sales Breakdown (${reportYear})`;

    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, pageWidth, 88, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(`${pharmacySettings.pharmacyName} — Sales & Inventory Report`, 40, 38);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Period: ${periodTitle}`, 40, 58);
    doc.text(
      `Generated on ${new Date().toLocaleString()} by ${currentUser?.full_name || 'Admin'}`,
      40,
      73
    );

    const summary = reportData.summary || {};
    const pdfCurrency = currency === '₹' ? 'INR ' : currency;

    autoTable(doc, {
      startY: 108,
      head: [['Total Revenue', 'Total Bills', 'Units Dispensed', 'Avg. Bill Value']],
      body: [
        [
          `${pdfCurrency}${Number(summary.total_revenue || 0).toLocaleString()}`,
          String(summary.total_orders || 0),
          String(summary.total_units || 0),
          `${pdfCurrency}${Number(summary.avg_order_value || 0).toLocaleString()}`,
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [13, 148, 136], textColor: 255, fontStyle: 'bold' },
      styles: { fontSize: 10, cellPadding: 8 },
    });

    const afterSummaryY = doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 22 : 185;
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Revenue Breakdown by Period', 40, afterSummaryY);

    autoTable(doc, {
      startY: afterSummaryY + 8,
      head: [['Period', 'Bills Count', 'Revenue']],
      body:
        (reportData.series || []).length > 0
          ? reportData.series.map((row) => [
              row.label,
              String(row.orders || 0),
              `${pdfCurrency}${Number(row.sales || 0).toLocaleString()}`,
            ])
          : [['No sales records found for this filter', '0', `${pdfCurrency}0`]],
      theme: 'striped',
      headStyles: { fillColor: [13, 148, 136], textColor: 255 },
      styles: { fontSize: 9.5, cellPadding: 6 },
    });

    const afterSeriesY = doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 22 : 340;
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('Top Selling Medicines (FEFO Dispensed)', 40, afterSeriesY);

    autoTable(doc, {
      startY: afterSeriesY + 8,
      head: [['Medicine', 'Category', 'Units Sold', 'Revenue']],
      body:
        (reportData.top_selling || []).length > 0
          ? reportData.top_selling.map((item) => [
              item.name,
              item.category || 'General',
              String(item.units_sold || 0),
              `${pdfCurrency}${Number(item.revenue || 0).toLocaleString()}`,
            ])
          : [['No dispensed line items in selected period', '-', '0', `${pdfCurrency}0`]],
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], textColor: 255 },
      styles: { fontSize: 9.5, cellPadding: 6 },
    });

    const afterTopY = doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 22 : 480;
    if ((reportData.transactions || []).length > 0) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Individual Sales Ledger (Medicine Breakup)', 40, afterTopY);

      autoTable(doc, {
        startY: afterTopY + 8,
        head: [['Sale ID', 'Date & Time', 'Medicines', 'Medicine Breakup', 'Total Amount']],
        body: reportData.transactions.map((tx) => {
          const txItems = Array.isArray(tx.items) ? tx.items : [];
          const medCount = Number(tx.medicine_count ?? txItems.length);
          const breakupText =
            txItems.length > 0
              ? txItems
                  .map(
                    (it) =>
                      `${it.medicine_name} x${it.quantity} (${pdfCurrency}${Number(
                        it.subtotal || 0
                      ).toLocaleString()})`
                  )
                  .join(', ')
              : 'Historical summary sale';
          return [
            `#S${String(tx.sale_id).padStart(5, '0')}`,
            new Date(tx.date).toLocaleString(),
            medCount > 0 ? `${medCount}` : '-',
            breakupText,
            `${pdfCurrency}${Number(tx.total_amount || 0).toLocaleString()}`,
          ];
        }),
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], textColor: 255 },
        styles: { fontSize: 8.5, cellPadding: 5 },
      });
    }

    const fileSuffix =
      reportPeriod === 'all'
        ? 'all-sales'
        : reportPeriod === 'custom'
        ? `${reportStartDate}_to_${reportEndDate}`
        : `${reportPeriod}_${reportYear}`;
    doc.save(`smart-pharmacy-report-${fileSuffix}.pdf`);
  };

  const formatExpiryMonthYear = (isoDate) => {
    if (!isoDate) return '—';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d
      .toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })
      .replace(/\//g, '-');
  };

  const formatShortMonthYear = (isoDate) => {
    if (!isoDate) return '—';
    const d = new Date(isoDate);
    if (Number.isNaN(d.getTime())) return isoDate;
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  const formatRelativeTime = (isoTimestamp) => {
    if (!isoTimestamp) return 'just now';
    const diffMs = Date.now() - new Date(isoTimestamp).getTime();
    const mins = Math.max(1, Math.floor(diffMs / 60000));
    if (mins < 60) return `${mins} min ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours} hr ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
  };

  const renderScreen = () => {
    // ============================================================================
    // 1. STARTING WEBPAGE (EDITORIAL LANDING PAGE — MIDNIGHT SLATE & LUMINOUS TEAL)
    // ============================================================================
    if (authScreen === 'landing') {
      return (
        <motion.div
          key="landing-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col"
        >
          <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80">
            <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
              <a
                href="#overview"
                className="flex items-center gap-3 whitespace-nowrap shrink-0"
              >
                <BrandEmblem sizeClass="w-9 h-9" />
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Smart Pharmacy
                </span>
              </a>

              <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
                <a
                  href="#overview"
                  className="hover:text-teal-600 transition-colors whitespace-nowrap shrink-0"
                >
                  Overview
                </a>
                <a
                  href="#fefo-engine"
                  className="hover:text-teal-600 transition-colors whitespace-nowrap shrink-0"
                >
                  FEFO Engine
                </a>
                <a
                  href="#capabilities"
                  className="hover:text-teal-600 transition-colors whitespace-nowrap shrink-0"
                >
                  Capabilities
                </a>
                <a
                  href="#reporting"
                  className="hover:text-teal-600 transition-colors whitespace-nowrap shrink-0"
                >
                  PDF Reporting
                </a>
              </nav>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthScreen('login');
                  }}
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-teal-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthScreen('register');
                  }}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-xl transition-colors whitespace-nowrap shrink-0 shadow-xs cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </div>
          </header>

          {/* Hero Section */}
          <section
            id="overview"
            className="relative overflow-hidden border-b border-slate-200/80 bg-[radial-gradient(ellipse_at_top_right,_rgba(20,184,166,0.12),_transparent_55%),linear-gradient(to_bottom,_#FFFFFF,_#F0FDFA_55%,_#F8FAFC)]"
          >
            <div className="max-w-7xl mx-auto px-6 py-14 lg:py-20 w-full">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, ease: EASE_OUT }}
                  className="lg:col-span-6 flex flex-col justify-center space-y-6"
                >
                  <p className="text-xs font-semibold tracking-wide text-teal-700">
                    Clinical Dispensary Operations · First-Expiry-First-Out
                  </p>
                  <h1
                    className="text-4xl lg:text-[52px] font-extrabold text-slate-900 tracking-tight leading-[1.08]"
                    style={{ textWrap: 'balance' }}
                  >
                    Every batch tracked by expiry. Zero wasted stock at the counter.
                  </h1>
                  <p className="text-base lg:text-lg text-slate-600 leading-relaxed max-w-xl">
                    Smart Pharmacy automates First-Expiry-First-Out dispensing, assigns unique batch
                    codes automatically per medicine, isolates near-expiry stock before write-offs,
                    and exports audit-ready PDF sales reports.
                  </p>

                  <div className="flex flex-wrap items-center gap-3.5 pt-2">
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setAuthScreen('register');
                      }}
                      className="px-6 py-3 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-sm whitespace-nowrap cursor-pointer"
                    >
                      <span>Create Free Account</span>
                      <ArrowRight className="w-4 h-4" />
                    </motion.button>
                    <motion.button
                      whileHover={{ y: -1 }}
                      whileTap={{ scale: 0.98 }}
                      type="button"
                      onClick={() => {
                        setAuthError('');
                        setAuthScreen('login');
                      }}
                      className="px-6 py-3 bg-white border border-slate-300 hover:border-teal-600 text-slate-800 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Login to Console
                    </motion.button>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: EASE_OUT }}
                  className="lg:col-span-6"
                >
                  <div className="h-full min-h-[340px] rounded-2xl overflow-hidden border border-slate-200/90 shadow-xl bg-slate-900 flex flex-col">
                    {heroImgFailed ? (
                      <div className="w-full h-full min-h-[340px] bg-gradient-to-br from-slate-900 via-teal-950 to-slate-950 flex flex-col items-center justify-center p-10 text-center text-white">
                        <BrandEmblem sizeClass="w-16 h-16 mb-4" />
                        <p className="text-xl font-bold">Smart Pharmacy Dispensary Suite</p>
                        <p className="text-sm text-teal-200/80 mt-2">
                          First-Expiry-First-Out Batch Allocation &amp; Expiry Control
                        </p>
                      </div>
                    ) : (
                      <img
                        src={heroShowcaseImg}
                        alt="Modern Smart Pharmacy clinical dispensary interior"
                        referrerPolicy="no-referrer"
                        onError={() => setHeroImgFailed(true)}
                        className="w-full h-full object-cover flex-1"
                      />
                    )}
                  </div>
                </motion.div>
              </div>

              {/* 4-Column Operational Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-12">
                {[
                  {
                    metric: '100%',
                    accent: 'text-teal-600',
                    title: 'FEFO Batch Compliance',
                    desc: 'Earliest non-expired batch always allocated first at billing.',
                  },
                  {
                    metric: 'Auto-Unique',
                    accent: 'text-slate-900',
                    title: 'Batch Code Generator',
                    desc: 'Generates collision-free codes automatically per medicine.',
                  },
                  {
                    metric: '60-Day',
                    accent: 'text-slate-900',
                    title: 'Expiry Early Warning',
                    desc: 'Separates Expired, Expiring Soon, and Safe stock instantly.',
                  },
                  {
                    metric: '4 Modes',
                    accent: 'text-slate-900',
                    title: 'PDF Sales Reporting',
                    desc: 'Monthly, Quarterly, Yearly, and Custom Date Range PDF exports.',
                  },
                ].map((item, idx) => (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.14 + idx * 0.05, ease: EASE_OUT }}
                    className="bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs hover:border-teal-300 transition-colors"
                  >
                    <div className={`text-2xl font-bold tabular-nums ${item.accent}`}>
                      {item.metric}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 mt-1">{item.title}</div>
                    <p className="text-xs text-slate-500 mt-1">{item.desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* Visual FEFO Mechanism Walkthrough */}
          <section id="fefo-engine" className="bg-white border-b border-slate-200/80 py-16">
            <div className="max-w-7xl mx-auto px-6 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5 space-y-4">
                  <p className="text-xs font-bold text-teal-700 tracking-wide">
                    How First-Expiry-First-Out Works
                  </p>
                  <h2 className="text-2xl lg:text-3xl font-bold text-slate-900 tracking-tight">
                    Automatic batch splitting at every counter bill
                  </h2>
                  <p className="text-sm lg:text-base text-slate-600 leading-relaxed">
                    Instead of guessing which shelf carton expires soonest, Smart Pharmacy queries
                    active batches sorted chronologically by expiry date and deducts exact units
                    automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthScreen('login');
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:underline cursor-pointer"
                  >
                    <span>Try the live FEFO engine in the console</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div>
                      <span className="text-xs font-medium text-slate-500">Example Dispense</span>
                      <h3 className="text-base font-bold text-slate-900">
                        Paracetamol 500mg · Requested: 120 units
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 px-3 py-1 rounded-lg">
                      Sorted by Expiry ASC
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="bg-white border border-teal-200 rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-mono text-sm font-bold text-slate-900">B-PAR-001</div>
                        <div className="text-xs text-slate-500">Expires soonest · 100 available</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-teal-700 tabular-nums">
                          100 allocated
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">0 remaining</div>
                      </div>
                    </div>

                    <div className="bg-white border border-teal-200 rounded-xl p-4 flex items-center justify-between gap-4">
                      <div>
                        <div className="font-mono text-sm font-bold text-slate-900">B-PAR-002</div>
                        <div className="text-xs text-slate-500">Next expiry · 150 available</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-bold text-teal-700 tabular-nums">
                          20 allocated
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">130 remaining</div>
                      </div>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-4 opacity-70">
                      <div>
                        <div className="font-mono text-sm font-bold text-slate-700">B-PAR-003</div>
                        <div className="text-xs text-slate-500">Furthest expiry · 250 available</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-slate-500 tabular-nums">
                          0 allocated
                        </div>
                        <div className="text-xs text-slate-400 tabular-nums">250 untouched</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div id="capabilities" className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4">
                <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 hover:border-teal-300 transition-colors">
                  <div className="text-xs font-bold text-teal-700 tabular-nums">
                    01. Automated FEFO Deduction
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Zero manual batch picking errors
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Expired batches are strictly excluded from billing while nearest-expiry active
                    stock is consumed first across multiple cartons.
                  </p>
                </div>

                <div className="p-6 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 hover:border-teal-300 transition-colors">
                  <div className="text-xs font-bold text-teal-700 tabular-nums">
                    02. Smart Batch Code Generator
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Unique identifiers on every receipt
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Selecting a medicine automatically generates its next sequential batch code
                    (such as B-PAR-004), preventing duplicate batch numbers.
                  </p>
                </div>

                <div
                  id="reporting"
                  className="p-6 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 hover:border-teal-300 transition-colors"
                >
                  <div className="text-xs font-bold text-teal-700 tabular-nums">
                    03. Audit-Ready PDF Reports
                  </div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Monthly, Quarterly, Yearly &amp; Date Range
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Filter revenue trends, top-selling medicines, and dispensed unit counts across
                    any timeframe and download formatted PDF statements in one click.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Quiet Footer */}
          <footer className="max-w-7xl mx-auto px-6 py-10 w-full flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500">
            <div className="flex items-center gap-3">
              <BrandEmblem sizeClass="w-8 h-8" />
              <span className="font-semibold text-slate-800">Smart Pharmacy</span>
              <span>·</span>
              <span>Inventory &amp; FEFO Expiry Management</span>
            </div>
            <div className="flex items-center gap-6">
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthScreen('login');
                }}
                className="hover:text-teal-700 font-medium cursor-pointer"
              >
                Login Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthError('');
                  setAuthScreen('register');
                }}
                className="hover:text-teal-700 font-medium cursor-pointer"
              >
                Create Account
              </button>
            </div>
          </footer>
        </motion.div>
      );
    }

    // ============================================================================
    // 2. LOGIN ACCOUNT & CREATE ACCOUNT SCREENS
    // ============================================================================
    if (authScreen === 'login' || authScreen === 'register') {
      const isRegister = authScreen === 'register';
      return (
        <motion.div
          key="auth-screen"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
          className="min-h-screen bg-[#0B1320] flex items-center justify-center p-4 lg:p-10"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.32, ease: EASE_OUT }}
            className="w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-800/30"
          >
            {/* Left Midnight Teal Brand Panel */}
            <div className="lg:col-span-5 bg-gradient-to-br from-[#0F172A] via-[#0D3B3E] to-[#091521] text-white p-10 flex flex-col justify-between">
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthError('');
                    setAuthScreen('landing');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-200 hover:text-white transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Home</span>
                </button>
              </div>

              <div className="py-8 flex flex-col items-center text-center">
                <BrandEmblem sizeClass="w-20 h-20 mb-5" />
                <h1 className="text-3xl font-bold tracking-tight mb-2">Smart Pharmacy</h1>
                <p className="text-teal-200 text-sm font-medium mb-3">
                  Inventory &amp; Expiry Management
                </p>
                <p className="text-slate-300 text-xs max-w-xs leading-relaxed">
                  Better Stock. Healthier Tomorrow. Sign in or register your dispensary account to
                  manage batches with FEFO precision.
                </p>
              </div>

              <div className="text-xs text-slate-400 text-center">
                Protected FEFO Batch &amp; Billing Console
              </div>
            </div>

            {/* Right Form Card */}
            <div className="lg:col-span-7 p-8 sm:p-12 flex flex-col justify-center bg-white">
              <div className="max-w-md w-full mx-auto">
                <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl mb-6">
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthScreen('login');
                    }}
                    className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      !isRegister
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Login Account
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAuthError('');
                      setAuthScreen('register');
                    }}
                    className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${
                      isRegister
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Create Account
                  </button>
                </div>

                {authError && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mb-4 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 px-3.5 py-2.5 text-xs font-medium flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{authError}</span>
                  </motion.div>
                )}

                <AnimatePresence mode="wait">
                  {!isRegister ? (
                    <motion.form
                      key="login-form"
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      onSubmit={handleLoginSubmit}
                      className="space-y-4"
                    >
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Welcome back</h2>
                        <p className="text-sm text-slate-500 mt-1">
                          Sign in with your username or email address.
                        </p>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Username or Email
                        </label>
                        <div className="relative">
                          <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={loginForm.username}
                            onChange={(e) =>
                              setLoginForm({ ...loginForm, username: e.target.value })
                            }
                            placeholder="admin or pharmacist@pharmacy.com"
                            className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Password
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showLoginPassword ? 'text' : 'password'}
                            required
                            value={loginForm.password}
                            onChange={(e) =>
                              setLoginForm({ ...loginForm, password: e.target.value })
                            }
                            placeholder="Enter password"
                            className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPassword((v) => !v)}
                            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            aria-label="Toggle password visibility"
                          >
                            {showLoginPassword ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={authBusy}
                        className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors shadow-xs cursor-pointer"
                      >
                        {authBusy ? 'Signing In...' : 'Login to Dashboard'}
                      </button>

                      <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>Default admin: admin / admin123</span>
                        <button
                          type="button"
                          onClick={() =>
                            setLoginForm({ username: 'admin', password: 'admin123' })
                          }
                          className="text-teal-700 font-semibold hover:underline cursor-pointer"
                        >
                          Fill Demo Admin
                        </button>
                      </div>
                    </motion.form>
                  ) : (
                    <motion.form
                      key="register-form"
                      initial={{ opacity: 0, x: 8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -8 }}
                      transition={{ duration: 0.2, ease: EASE_OUT }}
                      onSubmit={handleRegisterSubmit}
                      className="space-y-3.5"
                    >
                      <div>
                        <h2 className="text-2xl font-bold text-slate-900">Create your account</h2>
                        <p className="text-sm text-slate-500 mt-1">
                          Set up your pharmacy profile to start managing batches.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Full Name
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={registerForm.full_name}
                              onChange={(e) =>
                                setRegisterForm({ ...registerForm, full_name: e.target.value })
                              }
                              placeholder="Dr. Meera Nair"
                              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Pharmacy Name
                          </label>
                          <div className="relative">
                            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={registerForm.pharmacy_name}
                              onChange={(e) =>
                                setRegisterForm({
                                  ...registerForm,
                                  pharmacy_name: e.target.value,
                                })
                              }
                              placeholder="GreenCross Pharmacy"
                              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Username
                          </label>
                          <input
                            type="text"
                            required
                            value={registerForm.username}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, username: e.target.value })
                            }
                            placeholder="meera.rx"
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Role
                          </label>
                          <div className="relative">
                            <ShieldCheck className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <select
                              value={registerForm.role}
                              onChange={(e) =>
                                setRegisterForm({ ...registerForm, role: e.target.value })
                              }
                              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-600"
                            >
                              <option value="Pharmacist">Pharmacist</option>
                              <option value="Chief Pharmacist">Chief Pharmacist</option>
                              <option value="Inventory Manager">Inventory Manager</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            required
                            value={registerForm.email}
                            onChange={(e) =>
                              setRegisterForm({ ...registerForm, email: e.target.value })
                            }
                            placeholder="meera@pharmacy.com"
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Password
                          </label>
                          <div className="relative">
                            <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type={showRegPassword ? 'text' : 'password'}
                              required
                              minLength={6}
                              value={registerForm.password}
                              onChange={(e) =>
                                setRegisterForm({ ...registerForm, password: e.target.value })
                              }
                              placeholder="Min 6 chars"
                              className="w-full pl-9 pr-9 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((v) => !v)}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                            >
                              {showRegPassword ? (
                                <EyeOff className="w-4 h-4" />
                              ) : (
                                <Eye className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Confirm Password
                          </label>
                          <input
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            minLength={6}
                            value={registerForm.confirmPassword}
                            onChange={(e) =>
                              setRegisterForm({
                                ...registerForm,
                                confirmPassword: e.target.value,
                              })
                            }
                            placeholder="Re-enter password"
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={authBusy}
                        className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors shadow-xs cursor-pointer mt-1"
                      >
                        {authBusy ? 'Creating Account...' : 'Create Account & Enter Workspace'}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.div>
        </motion.div>
      );
    }

    // ============================================================================
    // 3. MAIN AUTHENTICATED DASHBOARD WORKSPACE
    // ============================================================================
    const stats = dashboardData.stats || {};
    const monthlySales = dashboardData.monthly_sales || [];
    const recentSales = dashboardData.recent_sales || [];
    const reportSummary = reportData.summary || {};
    const reportSeries = reportData.series || [];
    const reportTopSelling = reportData.top_selling || [];
    const reportTransactions = reportData.transactions || [];
    const filteredReportTransactions = reportTransactions.filter((tx) => {
      const q = reportSalesSearch.trim().toLowerCase();
      if (!q) return true;
      const saleCode = `#s${String(tx.sale_id).padStart(5, '0')}`;
      if (saleCode.includes(q) || String(tx.sale_id).includes(q)) return true;
      const txItems = Array.isArray(tx.items) ? tx.items : [];
      return txItems.some((it) => (it.medicine_name || '').toLowerCase().includes(q));
    });
    const maxReportUnits = Math.max(1, ...reportTopSelling.map((t) => Number(t.units_sold || 0)));
    const effectiveLowStock =
      medicines.length > 0 ? lowStockItems.length : Number(stats.low_stock || 0);
    const effectiveExpiringSoon =
      batches.length > 0 ? expiringSoonBatches.length : Number(stats.expiring_soon || 0);
    const effectiveExpired =
      batches.length > 0 ? expiredBatches.length : Number(stats.expired || 0);
    const totalAlertsCount = effectiveExpiringSoon + effectiveLowStock;

    return (
      <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
        {/* Fixed Left Sidebar (Midnight Slate + Clinical Teal Active Indicator) */}
        <aside
          className={`${
            sidebarOpen ? 'w-[250px]' : 'w-[76px]'
          } bg-[#0B1320] text-slate-100 flex flex-col justify-between shrink-0 transition-all duration-200 sticky top-0 h-screen select-none border-r border-slate-800/80`}
        >
          <div className="flex flex-col overflow-y-auto">
            {/* Top-Left Brand Image + Title */}
            <div className="px-4 py-4 flex items-center gap-3 border-b border-slate-800/90">
              <BrandEmblem sizeClass="w-10 h-10" />
              {sidebarOpen && (
                <div className="min-w-0">
                  <span className="block text-base font-bold tracking-tight text-white whitespace-nowrap truncate">
                    {pharmacySettings.pharmacyName}
                  </span>
                  <span className="block text-[11px] text-teal-300/80 truncate">
                    FEFO Dispensary
                  </span>
                </div>
              )}
            </div>

            {/* Grouped Navigation Links with animated layoutId indicator */}
            <nav className="p-3 space-y-5">
              {NAV_GROUPS.map((group) => (
                <div key={group.title} className="space-y-1">
                  {sidebarOpen && (
                    <div className="px-3 pb-1 text-[11px] font-semibold text-slate-400 tracking-wide">
                      {group.title}
                    </div>
                  )}
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveTab(item.id)}
                        className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          isActive
                            ? 'text-white font-semibold'
                            : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId="activeSidebarPill"
                            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                            className="absolute inset-0 rounded-xl bg-gradient-to-r from-teal-600 to-teal-500 shadow-sm"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-3 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          {sidebarOpen && <span className="truncate">{item.label}</span>}
                        </span>
                        {sidebarOpen && item.id === 'low-stock' && effectiveLowStock > 0 && (
                          <span className="relative z-10 text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-rose-500/25 text-rose-200 tabular-nums">
                            {effectiveLowStock}
                          </span>
                        )}
                        {sidebarOpen && item.id === 'expiry' && effectiveExpired > 0 && (
                          <span className="relative z-10 text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-amber-400/25 text-amber-200 tabular-nums">
                            {effectiveExpired}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ))}
            </nav>
          </div>

          {/* Sidebar Profile Footer */}
          <div className="p-3.5 border-t border-slate-800/90 flex items-center gap-3 bg-slate-950/40">
            <div className="w-9 h-9 rounded-full bg-teal-500/20 border border-teal-400/30 flex items-center justify-center shrink-0 text-xs font-bold text-teal-200">
              {userInitials}
            </div>
            {sidebarOpen && (
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white truncate">
                  {currentUser?.full_name || 'Admin'}
                </div>
                <div className="text-xs text-slate-400 truncate">
                  {currentUser?.role || 'Pharmacist'}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 min-w-0 flex flex-col">
          {/* Top Header */}
          <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-6 flex items-center justify-between gap-6 sticky top-0 z-20">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                aria-label="Toggle sidebar"
              >
                <Menu className="w-5 h-5" />
              </button>

              <div className="hidden lg:flex items-center gap-2 text-sm text-slate-500 whitespace-nowrap shrink-0">
                <span className="font-medium text-slate-400">{pharmacySettings.pharmacyName}</span>
                <span className="text-slate-300">/</span>
                <span className="font-semibold text-slate-900">{TAB_TITLES[activeTab]}</span>
              </div>

              <div className="relative flex-1 max-w-sm hidden sm:block ml-auto lg:ml-4">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => {
                    setGlobalSearch(e.target.value);
                    if (activeTab === 'dashboard' && e.target.value.trim()) {
                      setActiveTab('medicines');
                    }
                  }}
                  placeholder="Search medicines, categories, suppliers..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600 focus:bg-white transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0 relative">
              <button
                type="button"
                onClick={() => {
                  setShowNotifications((v) => !v);
                  setShowProfileMenu(false);
                }}
                className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                {totalAlertsCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {totalAlertsCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifications && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-28 top-12 w-76 bg-white border border-slate-200 rounded-xl shadow-xl p-3 z-30"
                  >
                    <div className="text-xs font-semibold text-slate-500 mb-2">Inventory Alerts</div>
                    <div className="space-y-2 text-sm">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('expiry');
                          setShowNotifications(false);
                        }}
                        className="w-full text-left flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{effectiveExpiringSoon} batches expiring soon</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTab('low-stock');
                          setShowNotifications(false);
                        }}
                        className="w-full text-left flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 text-amber-800 hover:bg-amber-100 transition-colors cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{effectiveLowStock} medicines below minimum stock</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => {
                  setShowProfileMenu((v) => !v);
                  setShowNotifications(false);
                }}
                className="flex items-center gap-2.5 text-sm font-medium text-slate-700 hover:text-slate-900 pl-2 pr-2.5 py-1.5 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-slate-100 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span className="w-6 h-6 rounded-full bg-teal-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {userInitials}
                </span>
                <span className="hidden md:inline">Welcome, {currentUser?.full_name || 'Admin'}</span>
                <ChevronDown className="w-4 h-4 text-slate-500" />
              </button>

              <AnimatePresence>
                {showProfileMenu && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 4, scale: 0.97 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-12 w-56 bg-white border border-slate-200 rounded-xl shadow-xl p-1.5 z-30"
                  >
                    <div className="px-3 py-2 border-b border-slate-100 mb-1">
                      <div className="text-xs font-semibold text-slate-900 truncate">
                        {currentUser?.full_name || 'Admin'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {currentUser?.email || 'admin@smartpharmacy.local'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('settings');
                        setShowProfileMenu(false);
                      }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      <Settings className="w-4 h-4" />
                      <span>Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowProfileMenu(false);
                        setCurrentUser(null);
                        setAuthScreen('landing');
                      }}
                      className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </header>

          {/* Dynamic Main Viewport with Smooth Tab Transitions */}
          <main className="p-6 flex-1 space-y-6 max-w-[1440px] w-full mx-auto">
            {apiError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-800 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-sm">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600" />
                  <span>{apiError}</span>
                </div>
                <button
                  type="button"
                  onClick={fetchAllData}
                  className="px-3 py-1.5 text-xs font-semibold bg-white border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: EASE_OUT }}
                className="space-y-6"
              >
                {/* ======================== 1. DASHBOARD TAB ======================== */}
                {activeTab === 'dashboard' && (
                  <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                          Dashboard
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Real-time inventory stock, FEFO expiry status, and daily dispensary
                          revenue
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <motion.button
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => openAddBatchModal()}
                          className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-teal-500 hover:text-teal-700 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <PackagePlus className="w-3.5 h-3.5" />
                          Add Batch
                        </motion.button>
                        <motion.button
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={() => setActiveTab('sales')}
                          className="px-3.5 py-2 text-xs font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                        >
                          <ShoppingCart className="w-3.5 h-3.5" />
                          New Bill
                        </motion.button>
                        <button
                          type="button"
                          onClick={fetchAllData}
                          className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                          Refresh
                        </button>
                      </div>
                    </div>

                    {/* 6 Statistic Cards with Staggered Entrance */}
                    <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                      {[
                        {
                          label: 'Total Medicines',
                          value: Number(stats.total_medicines || medicines.length).toLocaleString(),
                          sub: 'Active SKU catalog',
                          subClass: 'text-slate-400',
                          icon: <Pill className="w-4 h-4 text-sky-600" />,
                          iconBg: 'bg-sky-50',
                          valueClass: 'text-slate-900',
                          onClick: () => setActiveTab('medicines'),
                        },
                        {
                          label: 'Total Stock',
                          value: Number(stats.total_stock || 0).toLocaleString(),
                          sub: 'Valid non-expired units',
                          subClass: 'text-slate-400',
                          icon: <Boxes className="w-4 h-4 text-indigo-600" />,
                          iconBg: 'bg-indigo-50',
                          valueClass: 'text-slate-900',
                          onClick: () => setActiveTab('batches'),
                        },
                        {
                          label: "Today's Sales",
                          value: `${currency}${Number(stats.today_sales || 0).toLocaleString()}`,
                          sub: 'Counter billing today',
                          subClass: 'text-teal-700 font-medium',
                          icon: <TrendingUp className="w-4 h-4 text-teal-600" />,
                          iconBg: 'bg-teal-50',
                          valueClass: 'text-teal-700',
                          onClick: () => setActiveTab('reports'),
                        },
                        {
                          label: 'Low Stock',
                          value: effectiveLowStock,
                          sub: 'Below min threshold',
                          subClass: 'text-rose-600 font-medium',
                          icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
                          iconBg: 'bg-rose-50',
                          valueClass: 'text-slate-900',
                          onClick: () => setActiveTab('low-stock'),
                        },
                        {
                          label: 'Expiring Soon',
                          value: effectiveExpiringSoon,
                          sub: 'Within 60 days',
                          subClass: 'text-amber-700 font-medium',
                          icon: <Hourglass className="w-4 h-4 text-amber-600" />,
                          iconBg: 'bg-amber-50',
                          valueClass: 'text-slate-900',
                          onClick: () => {
                            setExpiryFilter('Expiring Soon');
                            setActiveTab('expiry');
                          },
                        },
                        {
                          label: 'Expired',
                          value: effectiveExpired,
                          sub: 'Remove from shelf',
                          subClass: 'text-rose-600 font-medium',
                          icon: <AlertTriangle className="w-4 h-4 text-rose-600" />,
                          iconBg: 'bg-rose-50',
                          valueClass: 'text-slate-900',
                          onClick: () => {
                            setExpiryFilter('Expired');
                            setActiveTab('expiry');
                          },
                        },
                      ].map((card, idx) => (
                        <motion.button
                          key={card.label}
                          type="button"
                          onClick={card.onClick}
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          whileHover={{ y: -2 }}
                          transition={{ duration: 0.26, delay: idx * 0.04, ease: EASE_OUT }}
                          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4 flex flex-col justify-between text-left hover:border-teal-300 hover:shadow-sm transition-all cursor-pointer"
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-semibold text-slate-500">
                              {card.label}
                            </span>
                            <div
                              className={`w-8 h-8 rounded-lg ${card.iconBg} flex items-center justify-center`}
                            >
                              {card.icon}
                            </div>
                          </div>
                          <div className="mt-3">
                            <div className={`text-2xl font-bold tabular-nums ${card.valueClass}`}>
                              {card.value}
                            </div>
                            <div className={`text-[11px] mt-0.5 ${card.subClass}`}>{card.sub}</div>
                          </div>
                        </motion.button>
                      ))}
                    </div>

                    {/* Lower Dashboard Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                      {/* Monthly Sales Overview AreaChart */}
                      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                          <div>
                            <h2 className="text-base font-bold text-slate-900">
                              Monthly Sales Overview
                            </h2>
                            <p className="text-xs text-slate-400">
                              Revenue trajectory across months
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                              <span className="w-2.5 h-2.5 rounded-full bg-teal-500" />
                              <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                              <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
                              <span className="w-2.5 h-2.5 rounded-full bg-pink-500" />
                            </div>
                            <button
                              type="button"
                              onClick={() => setActiveTab('reports')}
                              className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 border border-teal-200 rounded-lg hover:bg-teal-100 transition-colors cursor-pointer"
                            >
                              Open Reports
                            </button>
                          </div>
                        </div>
                        <div className="h-64 w-full">
                          {monthlySales.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <AreaChart
                                data={monthlySales}
                                margin={{ top: 10, right: 12, left: -10, bottom: 0 }}
                              >
                                <defs>
                                  <linearGradient id="salesStrokeSpectrum" x1="0" y1="0" x2="1" y2="0">
                                    <stop offset="0%" stopColor="#0D9488" />
                                    <stop offset="35%" stopColor="#2563EB" />
                                    <stop offset="70%" stopColor="#7C3AED" />
                                    <stop offset="100%" stopColor="#EC4899" />
                                  </linearGradient>
                                  <linearGradient id="salesAreaSpectrum" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#14B8A6" stopOpacity={0.38} />
                                    <stop offset="35%" stopColor="#3B82F6" stopOpacity={0.28} />
                                    <stop offset="70%" stopColor="#8B5CF6" stopOpacity={0.22} />
                                    <stop offset="100%" stopColor="#EC4899" stopOpacity={0.08} />
                                  </linearGradient>
                                </defs>
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  vertical={false}
                                  stroke="#E2E8F0"
                                />
                                <XAxis
                                  dataKey="month"
                                  tick={{ fill: '#64748B', fontSize: 11 }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <YAxis
                                  tick={{ fill: '#64748B', fontSize: 11 }}
                                  axisLine={false}
                                  tickLine={false}
                                  tickFormatter={(val) => `${Math.round(val / 1000)}k`}
                                />
                                <Tooltip
                                  formatter={(value) => [
                                    `${currency}${Number(value).toLocaleString()}`,
                                    'Sales',
                                  ]}
                                  contentStyle={{
                                    backgroundColor: '#0F172A',
                                    color: '#FFFFFF',
                                    borderRadius: '10px',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    fontSize: '12px',
                                  }}
                                  itemStyle={{ color: '#38BDF8' }}
                                />
                                <Area
                                  type="monotone"
                                  dataKey="sales"
                                  stroke="url(#salesStrokeSpectrum)"
                                  strokeWidth={3}
                                  fillOpacity={1}
                                  fill="url(#salesAreaSpectrum)"
                                  activeDot={{ r: 6, fill: '#EC4899', stroke: '#FFFFFF', strokeWidth: 2 }}
                                  dot={(props) => {
                                    const { cx, cy, index } = props;
                                    if (typeof cx !== 'number' || typeof cy !== 'number') return null;
                                    const dotColor = CHART_COLORS[index % CHART_COLORS.length];
                                    return (
                                      <circle
                                        key={`dot-${index}`}
                                        cx={cx}
                                        cy={cy}
                                        r={4.5}
                                        fill={dotColor}
                                        stroke="#FFFFFF"
                                        strokeWidth={2}
                                      />
                                    );
                                  }}
                                />
                              </AreaChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="h-full flex items-center justify-center text-sm text-slate-400">
                              {loading ? 'Loading sales chart...' : 'No monthly sales recorded yet.'}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Recent Activities */}
                      <div className="lg:col-span-3 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-base font-bold text-slate-900">Recent Activities</h2>
                          <Receipt className="w-4 h-4 text-slate-400" />
                        </div>
                        <div className="space-y-3 flex-1">
                          {recentSales.length > 0 ? (
                            recentSales.slice(0, 4).map((sale) => {
                              const saleItemsList = Array.isArray(sale.items) ? sale.items : [];
                              const isExpanded = Boolean(expandedSaleIds[sale.sale_id]);
                              const hasBreakup = saleItemsList.length > 0;
                              return (
                                <div
                                  key={sale.sale_id}
                                  className="rounded-lg transition-colors"
                                >
                                  <div className="flex items-start gap-3">
                                    <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                      <ShoppingCart className="w-4 h-4 text-slate-700" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-semibold text-slate-800 truncate tabular-nums">
                                          Sale #S{String(sale.sale_id).padStart(5, '0')} · {currency}
                                          {Number(sale.total_amount).toLocaleString()}
                                        </p>
                                        {hasBreakup && (
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setExpandedSaleIds((prev) => ({
                                                ...prev,
                                                [sale.sale_id]: !prev[sale.sale_id],
                                              }))
                                            }
                                            className="p-1 rounded-md text-slate-500 hover:text-teal-700 hover:bg-teal-50 transition-colors shrink-0 cursor-pointer"
                                            aria-label={
                                              isExpanded
                                                ? 'Hide medicine breakup'
                                                : 'Show medicine breakup'
                                            }
                                            title="View medicine breakup"
                                          >
                                            <ChevronDown
                                              className={`w-4 h-4 transition-transform duration-200 ${
                                                isExpanded ? 'rotate-180 text-teal-600' : ''
                                              }`}
                                            />
                                          </button>
                                        )}
                                      </div>
                                      <p className="text-xs text-slate-400 mt-0.5">
                                        {hasBreakup
                                          ? `${saleItemsList.length} ${
                                              saleItemsList.length === 1 ? 'medicine' : 'medicines'
                                            } · ${formatRelativeTime(sale.date)}`
                                          : formatRelativeTime(sale.date)}
                                      </p>
                                    </div>
                                  </div>

                                  <AnimatePresence initial={false}>
                                    {isExpanded && hasBreakup && (
                                      <motion.div
                                        initial={{ opacity: 0, height: 0 }}
                                        animate={{ opacity: 1, height: 'auto' }}
                                        exit={{ opacity: 0, height: 0 }}
                                        transition={{ duration: 0.2, ease: EASE_OUT }}
                                        className="overflow-hidden"
                                      >
                                        <div className="mt-2 ml-12 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 space-y-1.5">
                                          {saleItemsList.map((item) => (
                                            <div
                                              key={`${sale.sale_id}-${item.medicine_id}`}
                                              className="flex items-center justify-between text-xs gap-2"
                                            >
                                              <span className="text-slate-600 truncate">
                                                {item.medicine_name}{' '}
                                                <span className="text-slate-400 tabular-nums">
                                                  × {item.quantity}
                                                </span>
                                              </span>
                                              <span className="font-semibold text-slate-800 tabular-nums shrink-0">
                                                {currency}
                                                {Number(item.subtotal).toLocaleString()}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            })
                          ) : (
                            <p className="text-sm text-slate-400">No recent transactions yet.</p>
                          )}

                          {batches.slice(0, 1).map((b) => (
                            <div key={`act-batch-${b.batch_id}`} className="flex items-start gap-3">
                              <div className="w-9 h-9 rounded-lg bg-sky-50 flex items-center justify-center shrink-0">
                                <Pill className="w-4 h-4 text-sky-600" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-medium text-slate-800 truncate">
                                  Batch <span className="font-mono">{b.batch_code}</span> (
                                  {b.medicine_name})
                                </p>
                                <p className="text-xs text-slate-400 mt-0.5">
                                  Exp {formatShortMonthYear(b.expiry_date)}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setReportPeriod('all');
                            setActiveTab('reports');
                            fetchReports('all', reportYear, reportStartDate, reportEndDate);
                            setTimeout(() => {
                              const el = document.getElementById('individual-sales-ledger');
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }, 250);
                          }}
                          className="mt-5 w-full py-2.5 px-4 bg-slate-50 border border-slate-200 hover:border-teal-600 hover:bg-teal-50/60 hover:text-teal-700 text-slate-700 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>View All Sales</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      {/* Alerts Card */}
                      <div className="lg:col-span-3 bg-rose-50/60 rounded-xl border border-rose-200/80 shadow-xs p-5 flex flex-col justify-between">
                        <div>
                          <h2 className="text-base font-bold text-slate-900 mb-4">Alerts</h2>
                          <div className="space-y-3">
                            <div className="flex items-start gap-2.5 text-sm font-medium text-rose-700 bg-white/90 border border-rose-100 rounded-lg p-2.5">
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                              <span>{effectiveExpiringSoon} Batches Expiring Soon</span>
                            </div>
                            <div className="flex items-start gap-2.5 text-sm font-medium text-amber-800 bg-white/90 border border-amber-100 rounded-lg p-2.5">
                              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                              <span>{effectiveLowStock} Low Stock Items</span>
                            </div>
                            {effectiveExpired > 0 && (
                              <div className="flex items-start gap-2.5 text-sm font-medium text-rose-800 bg-white/90 border border-rose-200 rounded-lg p-2.5">
                                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-700" />
                                <span>{effectiveExpired} Expired Batches on Shelf</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            setExpiryFilter('All');
                            setActiveTab('expiry');
                          }}
                          className="mt-5 w-full py-2.5 px-4 bg-white border border-slate-300 hover:border-teal-600 hover:text-teal-700 text-slate-700 text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>View Details</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 2. MEDICINES TAB ======================== */}
                {activeTab === 'medicines' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                          Medicines Management
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Catalog prices, active non-expired stock, and batch restocking
                        </p>
                      </div>
                      <motion.button
                        whileHover={{ y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        onClick={openAddMedicineModal}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-xs cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Medicine</span>
                      </motion.button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="p-4 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <div className="relative flex-1 min-w-[240px] max-w-md">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={medicineSearch}
                            onChange={(e) => {
                              setMedicineSearch(e.target.value);
                              setCurrentPage(1);
                            }}
                            placeholder="Search medicines by name, category, or ID..."
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                          />
                        </div>

                        <div className="flex items-center gap-2">
                          <label className="text-xs font-medium text-slate-500">Category:</label>
                          <select
                            value={categoryFilter}
                            onChange={(e) => {
                              setCategoryFilter(e.target.value);
                              setCurrentPage(1);
                            }}
                            className="text-sm border border-slate-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:border-teal-600"
                          >
                            <option value="All">All Categories</option>
                            {categoriesSummary.map((c) => (
                              <option key={c.category} value={c.category}>
                                {c.category}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50/80 border-b border-slate-200 text-xs font-semibold text-slate-600">
                              <th className="py-3 px-4">ID</th>
                              <th className="py-3 px-4">Medicine Name</th>
                              <th className="py-3 px-4">Category</th>
                              <th className="py-3 px-4">Manufacturer</th>
                              <th className="py-3 px-4 text-right">Price</th>
                              <th className="py-3 px-4 text-right">Stock</th>
                              <th className="py-3 px-4 text-center">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {paginatedMedicines.length === 0 ? (
                              <tr>
                                <td colSpan={7} className="py-10 text-center text-slate-400">
                                  {loading ? 'Loading inventory from API...' : 'No medicines found.'}
                                </td>
                              </tr>
                            ) : (
                              paginatedMedicines.map((med) => (
                                <tr
                                  key={med.medicine_id}
                                  className="hover:bg-teal-50/40 transition-colors"
                                >
                                  <td className="py-3 px-4 font-mono text-xs text-slate-600">
                                    {med.code || `MED${String(med.medicine_id).padStart(3, '0')}`}
                                  </td>
                                  <td className="py-3 px-4 font-semibold text-slate-900">
                                    {med.name}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">{med.category}</td>
                                  <td className="py-3 px-4 text-slate-600">{med.manufacturer}</td>
                                  <td className="py-3 px-4 text-right font-medium tabular-nums text-slate-800">
                                    {currency}
                                    {Number(med.selling_price).toFixed(0)}
                                  </td>
                                  <td className="py-3 px-4 text-right tabular-nums font-semibold">
                                    <span
                                      className={
                                        med.total_stock < (med.min_level || 20)
                                          ? 'text-rose-600'
                                          : 'text-slate-900'
                                      }
                                    >
                                      {med.total_stock}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4">
                                    <div className="flex items-center justify-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() => openAddBatchModal(String(med.medicine_id))}
                                        className="p-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-md transition-colors cursor-pointer"
                                        title="Add auto-numbered batch"
                                      >
                                        <PackagePlus className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => openEditMedicineModal(med)}
                                        className="p-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-md transition-colors cursor-pointer"
                                        title="Edit medicine"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteMedicine(med.medicine_id)}
                                        className="p-1.5 bg-rose-500 hover:bg-rose-600 text-white rounded-md transition-colors cursor-pointer"
                                        title="Delete medicine"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      {/* Pagination Footer */}
                      <div className="px-4 py-3 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          Showing{' '}
                          {filteredMedicines.length === 0
                            ? 0
                            : (currentPage - 1) * itemsPerPage + 1}
                          -{Math.min(currentPage * itemsPerPage, filteredMedicines.length)} of{' '}
                          {filteredMedicines.length}
                        </span>
                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`w-7 h-7 rounded-md font-medium transition-colors cursor-pointer ${
                                currentPage === page
                                  ? 'bg-teal-600 text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                            disabled={currentPage >= totalPages}
                            className="px-2 h-7 rounded-md bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                          >
                            &gt;
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 3. SALES & BILLING TAB ======================== */}
                {activeTab === 'sales' && (
                  <div className="space-y-5">
                    <div>
                      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Sales &amp; Billing
                      </h1>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Every billed item is automatically deducted using First-Expiry-First-Out
                        batch order
                      </p>
                    </div>

                    {billingMessage && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between ${
                          billingMessage.type === 'success'
                            ? 'bg-teal-50 border border-teal-200 text-teal-800'
                            : 'bg-rose-50 border border-rose-200 text-rose-700'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>{billingMessage.text}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setBillingMessage(null)}
                          className="text-xs underline cursor-pointer"
                        >
                          Dismiss
                        </button>
                      </motion.div>
                    )}

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                      {/* Left Column: Medicines Selector */}
                      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 space-y-4">
                        <div className="relative">
                          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={salesSearch}
                            onChange={(e) => setSalesSearch(e.target.value)}
                            placeholder="Search medicine to add to bill..."
                            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
                          />
                        </div>

                        <div className="divide-y divide-slate-100 max-h-[430px] overflow-y-auto">
                          {salesFilteredMedicines.map((med) => (
                            <div
                              key={med.medicine_id}
                              className="py-3 px-1.5 rounded-lg hover:bg-slate-50/80 flex items-center justify-between gap-3 transition-colors"
                            >
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-slate-900 truncate">
                                  {med.name}
                                </div>
                                <div className="text-xs text-slate-500 tabular-nums">
                                  {med.category} ·{' '}
                                  <span
                                    className={
                                      med.total_stock <= 0
                                        ? 'text-rose-600 font-semibold'
                                        : med.total_stock < (med.min_level || 20)
                                        ? 'text-amber-600 font-semibold'
                                        : 'text-teal-700 font-medium'
                                    }
                                  >
                                    {med.total_stock} in stock
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3 shrink-0">
                                <span className="text-sm font-bold text-slate-800 tabular-nums">
                                  {currency}
                                  {Number(med.selling_price).toFixed(0)}
                                </span>
                                <motion.button
                                  whileTap={{ scale: 0.92 }}
                                  type="button"
                                  onClick={() => addToCart(med)}
                                  disabled={med.total_stock <= 0}
                                  className="w-8 h-8 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-colors cursor-pointer"
                                  aria-label={`Add ${med.name} to cart`}
                                >
                                  <Plus className="w-4 h-4" />
                                </motion.button>
                              </div>
                            </div>
                          ))}
                          {salesFilteredMedicines.length === 0 && (
                            <p className="py-8 text-center text-sm text-slate-400">
                              No matching medicines available.
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Right Column: Shopping Cart */}
                      <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 flex flex-col justify-between min-h-[410px]">
                        <div>
                          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <h2 className="text-base font-bold text-slate-900">
                              Counter Cart ({cart.reduce((s, i) => s + i.quantity, 0)} items)
                            </h2>
                            {cart.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setCart([])}
                                className="px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-md transition-colors cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>

                          <div className="divide-y divide-slate-100 my-3">
                            {cart.length === 0 ? (
                              <div className="py-14 text-center text-sm text-slate-400">
                                Select medicines from the left catalog to prepare a customer bill.
                              </div>
                            ) : (
                              <AnimatePresence initial={false}>
                                {cart.map((item) => (
                                  <motion.div
                                    key={item.medicine_id}
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    exit={{ opacity: 0, height: 0 }}
                                    transition={{ duration: 0.18, ease: EASE_OUT }}
                                    className="py-3 flex items-center justify-between gap-3 overflow-hidden"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                                        <ShoppingCart className="w-4 h-4" />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="text-sm font-semibold text-slate-900 truncate">
                                          {item.name}{' '}
                                          <span className="text-slate-500">x {item.quantity}</span>
                                        </p>
                                        <p className="text-xs text-slate-400 tabular-nums">
                                          {currency}
                                          {item.selling_price.toFixed(0)} / unit
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                      <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                                        <button
                                          type="button"
                                          onClick={() => updateCartQty(item.medicine_id, -1)}
                                          className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                          aria-label="Decrease quantity"
                                        >
                                          <Minus className="w-3 h-3" />
                                        </button>
                                        <span className="px-2.5 text-xs font-semibold tabular-nums">
                                          {item.quantity}
                                        </span>
                                        <button
                                          type="button"
                                          onClick={() => updateCartQty(item.medicine_id, 1)}
                                          className="px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                                          aria-label="Increase quantity"
                                        >
                                          <Plus className="w-3 h-3" />
                                        </button>
                                      </div>

                                      <span className="text-sm font-bold text-slate-900 w-16 text-right tabular-nums">
                                        {currency}
                                        {(item.selling_price * item.quantity).toFixed(0)}
                                      </span>

                                      <button
                                        type="button"
                                        onClick={() => removeFromCart(item.medicine_id)}
                                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                                        aria-label="Remove item"
                                      >
                                        <X className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </motion.div>
                                ))}
                              </AnimatePresence>
                            )}
                          </div>
                        </div>

                        <div className="pt-4 border-t border-slate-200 space-y-4">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span>Dispensing Rule</span>
                            <span className="font-semibold text-teal-700">
                              Automatic FEFO Batch Deduction
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-base font-bold text-slate-700">
                              Total Payable:
                            </span>
                            <span className="text-2xl font-bold text-slate-900 tabular-nums">
                              {currency}
                              {cartTotal.toFixed(0)}
                            </span>
                          </div>

                          <motion.button
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.99 }}
                            type="button"
                            onClick={handleGenerateBill}
                            disabled={cart.length === 0 || billingBusy}
                            className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-sm font-semibold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>
                              {billingBusy ? 'Applying FEFO & Billing...' : 'Generate Bill'}
                            </span>
                          </motion.button>
                        </div>
                      </div>
                    </div>

                    {/* Latest FEFO Allocation Breakdown after Bill */}
                    {lastFefoReceipt.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-white rounded-xl border border-teal-200 shadow-xs p-5 space-y-3"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <h3 className="text-sm font-bold text-teal-700 flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4" />
                              Last Bill FEFO Batch Allocation
                            </h3>
                            {lastFefoReceipt[0]?.sale_id && (
                              <span className="text-xs font-semibold text-slate-700 bg-teal-50 border border-teal-200 rounded-md px-2 py-0.5 tabular-nums">
                                Sale #S{String(lastFefoReceipt[0].sale_id).padStart(5, '0')} · Total{' '}
                                {currency}
                                {Number(
                                  lastFefoReceipt[0].sale_total_amount ??
                                    lastFefoReceipt.reduce(
                                      (s, r) => s + Number(r.total_amount || 0),
                                      0
                                    )
                                ).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setLastFefoReceipt([])}
                            className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                          >
                            Hide
                          </button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {lastFefoReceipt.map((rec, idx) => (
                            <div
                              key={`${rec.sale_id}-${rec.medicine_id ?? idx}`}
                              className="border border-slate-200 rounded-lg p-3.5 text-xs space-y-2 bg-slate-50/50"
                            >
                              <div className="font-semibold text-slate-900 flex justify-between">
                                <span>
                                  {rec.medicine_name} (Qty: {rec.requested_quantity})
                                </span>
                                <span className="tabular-nums text-teal-700">
                                  {currency}
                                  {rec.total_amount}
                                </span>
                              </div>
                              {rec.allocations
                                ?.filter((a) => a.allocated > 0)
                                .map((a) => (
                                  <div
                                    key={a.batch_id}
                                    className="flex justify-between text-slate-600"
                                  >
                                    <span>
                                      Batch{' '}
                                      <span className="font-mono font-semibold">
                                        {a.batch_code}
                                      </span>{' '}
                                      (Exp {formatShortMonthYear(a.expiry_date)})
                                    </span>
                                    <span className="font-semibold text-teal-700 tabular-nums">
                                      Deducted {a.allocated}
                                    </span>
                                  </div>
                                ))}
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </div>
                )}

                {/* ======================== 4. FEFO PROCESSING TAB ======================== */}
                {activeTab === 'fefo' && (
                  <div className="space-y-5">
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden max-w-4xl">
                      <div className="bg-gradient-to-r from-[#0F172A] to-teal-700 text-white px-6 py-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="w-6 h-6 text-teal-300" />
                          <div>
                            <h1 className="text-xl font-bold tracking-tight">FEFO Processing</h1>
                            <p className="text-xs text-teal-100/80">
                              First Expiry, First Out live batch allocation workstation
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="p-6 space-y-5">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                          <div>
                            <h2 className="text-lg font-bold text-slate-900">
                              Preview or Execute Batch Deduction
                            </h2>
                            <p className="text-sm text-slate-500 mt-0.5">
                              Allocates stock automatically starting from the earliest non-expired
                              batch.
                            </p>
                          </div>

                          <div className="flex flex-wrap items-end gap-3">
                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Medicine
                              </label>
                              <select
                                value={fefoMedicineId}
                                onChange={(e) => {
                                  setFefoMedicineId(e.target.value);
                                  setFefoResult(null);
                                  setFefoError('');
                                }}
                                className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:border-teal-600"
                              >
                                {medicines.map((m) => (
                                  <option key={m.medicine_id} value={m.medicine_id}>
                                    {m.name} (Stock: {m.total_stock})
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div>
                              <label className="block text-xs font-semibold text-slate-600 mb-1">
                                Required Qty
                              </label>
                              <input
                                type="number"
                                min={1}
                                value={fefoQty}
                                onChange={(e) => {
                                  setFefoQty(Number(e.target.value));
                                  setFefoResult(null);
                                  setFefoError('');
                                }}
                                className="w-28 text-sm border border-slate-200 rounded-lg px-3 py-2 tabular-nums focus:outline-none focus:border-teal-600"
                              />
                            </div>

                            <motion.button
                              whileTap={{ scale: 0.97 }}
                              type="button"
                              onClick={handleExecuteFefoSale}
                              disabled={fefoLoading || !fefoMedicineId}
                              className="px-4 py-2 bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                            >
                              {fefoLoading ? 'Deducting...' : 'Apply FEFO Sale'}
                            </motion.button>
                          </div>
                        </div>

                        {fefoError && (
                          <div className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg px-4 py-2.5">
                            {fefoError}
                          </div>
                        )}

                        <div className="overflow-x-auto border border-slate-200 rounded-xl">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                                <th className="py-3 px-4">Batch No.</th>
                                <th className="py-3 px-4">Expiry Date</th>
                                <th className="py-3 px-4 text-right">Available</th>
                                <th className="py-3 px-4 text-right">Allocated</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                              {(fefoResult ? fefoResult.allocations : fefoPreviewBatches).map(
                                (row) => (
                                  <tr key={row.batch_id} className="hover:bg-slate-50/70">
                                    <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                                      {row.batch_code}
                                    </td>
                                    <td className="py-3 px-4 text-slate-600">
                                      {formatShortMonthYear(row.expiry_date)}
                                    </td>
                                    <td className="py-3 px-4 text-right tabular-nums text-slate-800">
                                      {row.available_before ?? row.quantity}
                                    </td>
                                    <td className="py-3 px-4 text-right tabular-nums">
                                      {row.allocated > 0 ? (
                                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-teal-100 text-teal-800 font-bold">
                                          <Check className="w-3 h-3" />
                                          {row.allocated}
                                        </span>
                                      ) : (
                                        <span className="text-slate-400">0</span>
                                      )}
                                    </td>
                                  </tr>
                                )
                              )}
                              {fefoPreviewBatches.length === 0 && !fefoResult && (
                                <tr>
                                  <td colSpan={4} className="py-8 text-center text-slate-400">
                                    No non-expired batches available for this medicine.
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>

                        {fefoResult && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="bg-teal-50 border border-teal-200 text-teal-800 rounded-xl px-4 py-3 flex items-center gap-2.5 text-sm font-semibold"
                          >
                            <CheckCircle2 className="w-5 h-5 text-teal-600" />
                            <span>
                              {fefoResult.message} (Sale #{fefoResult.sale_id} · Total {currency}
                              {fefoResult.total_amount})
                            </span>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 5. EXPIRY MANAGEMENT TAB ======================== */}
                {activeTab === 'expiry' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                        Expiry Management
                      </h1>
                      {expiredBatches.length > 0 && (
                        <button
                          type="button"
                          disabled={expiryBusy}
                          onClick={handleRemoveAllExpired}
                          className="px-4 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-300 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>
                            {expiryBusy
                              ? 'Removing...'
                              : `Remove All Expired (${expiredBatches.length})`}
                          </span>
                        </button>
                      )}
                    </div>

                    {expiryActionMsg && (
                      <div
                        className={`rounded-xl px-4 py-3 text-sm font-medium flex items-center justify-between border ${
                          expiryActionMsg.type === 'success'
                            ? 'bg-teal-50 border-teal-200 text-teal-800'
                            : 'bg-rose-50 border-rose-200 text-rose-700'
                        }`}
                      >
                        <span>{expiryActionMsg.text}</span>
                        <button
                          type="button"
                          onClick={() => setExpiryActionMsg(null)}
                          className="p-1 hover:opacity-70 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <button
                        type="button"
                        onClick={() => setExpiryFilter('Expired')}
                        className={`p-5 rounded-xl border text-center transition-colors cursor-pointer ${
                          expiryFilter === 'Expired'
                            ? 'bg-rose-100 border-rose-400'
                            : 'bg-rose-50/80 border-rose-200 hover:bg-rose-100/70'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2 text-rose-700 font-bold text-base">
                          <AlertTriangle className="w-5 h-5" />
                          <span>Expired</span>
                        </div>
                        <div className="text-2xl font-bold text-rose-800 mt-1 tabular-nums">
                          ({expiredBatches.length})
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpiryFilter('Expiring Soon')}
                        className={`p-5 rounded-xl border text-center transition-colors cursor-pointer ${
                          expiryFilter === 'Expiring Soon'
                            ? 'bg-amber-100 border-amber-400'
                            : 'bg-amber-50/80 border-amber-200 hover:bg-amber-100/70'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2 text-amber-800 font-bold text-base">
                          <AlertTriangle className="w-5 h-5" />
                          <span>Expiring Soon</span>
                        </div>
                        <div className="text-2xl font-bold text-amber-900 mt-1 tabular-nums">
                          ({expiringSoonBatches.length})
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpiryFilter('Safe')}
                        className={`p-5 rounded-xl border text-center transition-colors cursor-pointer ${
                          expiryFilter === 'Safe'
                            ? 'bg-teal-100 border-teal-400'
                            : 'bg-teal-50/80 border-teal-200 hover:bg-teal-100/70'
                        }`}
                      >
                        <div className="flex items-center justify-center gap-2 text-teal-800 font-bold text-base">
                          <CheckCircle2 className="w-5 h-5" />
                          <span>Safe</span>
                        </div>
                        <div className="text-2xl font-bold text-teal-900 mt-1 tabular-nums">
                          ({safeBatches.length})
                        </div>
                      </button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                              <th className="py-3 px-4">Medicine</th>
                              <th className="py-3 px-4">Batch No.</th>
                              <th className="py-3 px-4">Expiry Date</th>
                              <th className="py-3 px-4 text-right">Qty</th>
                              <th className="py-3 px-4 text-center">Status</th>
                              <th className="py-3 px-4 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {visibleExpiryBatches.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-slate-400">
                                  No batches found in the selected expiry filter.
                                </td>
                              </tr>
                            ) : (
                              visibleExpiryBatches.map((b) => (
                                <tr key={b.batch_id} className="hover:bg-slate-50/70">
                                  <td className="py-3 px-4 font-semibold text-slate-900">
                                    {b.medicine_name}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-slate-600">
                                    {b.batch_code}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600 tabular-nums">
                                    {formatExpiryMonthYear(b.expiry_date)}
                                  </td>
                                  <td className="py-3 px-4 text-right tabular-nums">{b.quantity}</td>
                                  <td className="py-3 px-4 text-center">
                                    <span
                                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                        b.expiry_status === 'Expired'
                                          ? 'bg-rose-100 text-rose-700'
                                          : b.expiry_status === 'Expiring Soon'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-teal-100 text-teal-800'
                                      }`}
                                    >
                                      {b.expiry_status}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {b.expiry_status === 'Expired' ? (
                                      <button
                                        type="button"
                                        disabled={expiryBusy}
                                        onClick={() =>
                                          handleRemoveExpiredBatch(b.batch_id, b.batch_code)
                                        }
                                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors cursor-pointer"
                                        title="Remove expired medicine batch"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Remove</span>
                                      </button>
                                    ) : (
                                      <span className="text-xs text-slate-400">Active</span>
                                    )}
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      <div className="p-3 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setExpiryFilter('All')}
                          className="px-3 py-1.5 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
                        >
                          <span>View All</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 6. LOW STOCK TAB ======================== */}
                {activeTab === 'low-stock' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                          Low Stock Alert
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Evaluates combined non-expired stock across all active batches per medicine
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          openAddBatchModal(
                            lowStockItems[0] ? String(lowStockItems[0].medicine_id) : ''
                          )
                        }
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <PackagePlus className="w-4 h-4" />
                        <span>Restock Batch</span>
                      </button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                              <th className="py-3 px-4">Medicine</th>
                              <th className="py-3 px-4">Active Batches</th>
                              <th className="py-3 px-4 text-right">Total Available</th>
                              <th className="py-3 px-4 text-right">Min Level</th>
                              <th className="py-3 px-4 text-center">Status</th>
                              <th className="py-3 px-4 text-center">Quick Restock</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {lowStockItems.length === 0 ? (
                              <tr>
                                <td colSpan={6} className="py-10 text-center text-slate-400">
                                  All medicines are above minimum stock levels.
                                </td>
                              </tr>
                            ) : (
                              lowStockItems.map((m) => (
                                <tr key={m.medicine_id} className="hover:bg-slate-50/70">
                                  <td className="py-3 px-4 font-semibold text-slate-900">
                                    {m.name}
                                  </td>
                                  <td className="py-3 px-4 font-mono text-xs text-slate-600">
                                    {m.batch_codes.length > 0
                                      ? m.batch_codes.join(', ')
                                      : 'No active batch'}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold tabular-nums text-rose-600">
                                    {m.total_stock}
                                  </td>
                                  <td className="py-3 px-4 text-right tabular-nums text-slate-600">
                                    {m.min_level || 20}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-rose-100 text-rose-700 text-xs font-semibold">
                                      {Number(m.total_stock || 0) === 0
                                        ? 'Out of Stock'
                                        : 'Low Stock'}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <button
                                      type="button"
                                      onClick={() => openAddBatchModal(String(m.medicine_id))}
                                      className="px-2.5 py-1 text-xs font-semibold bg-teal-50 text-teal-700 hover:bg-teal-100 rounded-md transition-colors cursor-pointer"
                                    >
                                      + New Batch
                                    </button>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="m-4 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex items-center gap-2.5 text-sm font-semibold text-amber-900">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <span>
                          {lowStockItems.length} medicine(s) are below minimum stock level!
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 7. SALES REPORTS TAB (PDF + PERIODS + DATE RANGE) ======================== */}
                {activeTab === 'reports' && (
                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                          Sales Reports
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Analyze revenue across Monthly, Quarterly, Yearly, or Custom Date Range and
                          export as PDF
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-lg">
                          {[
                            { id: 'all', label: 'All Sales' },
                            { id: 'monthly', label: 'Monthly' },
                            { id: 'quarterly', label: 'Quarterly' },
                            { id: 'yearly', label: 'Yearly' },
                            { id: 'custom', label: 'Date Range' },
                          ].map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setReportPeriod(p.id)}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                reportPeriod === p.id
                                  ? 'bg-teal-600 text-white'
                                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>

                        {(reportPeriod === 'monthly' || reportPeriod === 'quarterly') && (
                          <select
                            value={reportYear}
                            onChange={(e) => setReportYear(e.target.value)}
                            className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white"
                          >
                            {Array.from(
                              new Set([
                                String(new Date().getFullYear()),
                                String(new Date().getFullYear() - 1),
                                String(new Date().getFullYear() - 2),
                                '2026',
                                '2025',
                                '2024',
                              ])
                            )
                              .sort((a, b) => Number(b) - Number(a))
                              .map((yr) => (
                                <option key={yr} value={yr}>
                                  {yr}
                                </option>
                              ))}
                          </select>
                        )}

                        {reportPeriod === 'custom' && (
                          <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5">
                            <Calendar className="w-4 h-4 text-slate-400" />
                            <input
                              type="date"
                              value={reportStartDate}
                              onChange={(e) => setReportStartDate(e.target.value)}
                              className="text-xs border-none focus:outline-none tabular-nums"
                            />
                            <span className="text-xs text-slate-400">to</span>
                            <input
                              type="date"
                              value={reportEndDate}
                              onChange={(e) => setReportEndDate(e.target.value)}
                              className="text-xs border-none focus:outline-none tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                fetchReports('custom', reportYear, reportStartDate, reportEndDate)
                              }
                              className="px-2.5 py-1 text-xs font-semibold bg-slate-900 text-white rounded-md hover:bg-slate-800 cursor-pointer"
                            >
                              Apply
                            </button>
                          </div>
                        )}

                        <motion.button
                          whileHover={{ y: -1 }}
                          whileTap={{ scale: 0.98 }}
                          type="button"
                          onClick={handleDownloadPdfReport}
                          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 shadow-xs whitespace-nowrap cursor-pointer"
                        >
                          <FileDown className="w-4 h-4" />
                          <span>Download PDF Report</span>
                        </motion.button>
                      </div>
                    </div>

                    {/* 4 Report Summary Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
                        <div className="text-xs font-medium text-slate-500">Total Revenue</div>
                        <div className="text-2xl font-bold text-teal-700 mt-1 tabular-nums">
                          {currency}
                          {Number(reportSummary.total_revenue || 0).toLocaleString()}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
                        <div className="text-xs font-medium text-slate-500">Total Bills</div>
                        <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                          {Number(reportSummary.total_orders || 0)}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
                        <div className="text-xs font-medium text-slate-500">Units Dispensed</div>
                        <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                          {Number(reportSummary.total_units || 0)}
                        </div>
                      </div>
                      <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-4">
                        <div className="text-xs font-medium text-slate-500">Avg. Bill Value</div>
                        <div className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
                          {currency}
                          {Number(reportSummary.avg_order_value || 0).toLocaleString()}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                      <div className="lg:col-span-7 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
                        <div className="flex items-center justify-between mb-4">
                          <h2 className="text-base font-bold text-slate-900">
                            {reportPeriod === 'all'
                              ? 'All Sales Trend'
                              : reportPeriod === 'custom'
                              ? `Sales Trend (${reportStartDate} to ${reportEndDate})`
                              : reportPeriod === 'yearly'
                              ? 'Yearly Sales Trend'
                              : reportPeriod === 'quarterly'
                              ? `Quarterly Sales Trend (${reportYear})`
                              : `Monthly Sales Trend (${reportYear})`}
                          </h2>
                          {reportLoading && (
                            <span className="text-xs text-slate-400">Updating...</span>
                          )}
                        </div>
                        <div className="h-64 w-full">
                          {reportSeries.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <BarChart
                                data={reportSeries}
                                margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                              >
                                <defs>
                                  {CHART_COLORS.map((hex, idx) => (
                                    <linearGradient
                                      key={`barGrad-${idx}`}
                                      id={`barGrad-${idx}`}
                                      x1="0"
                                      y1="0"
                                      x2="0"
                                      y2="1"
                                    >
                                      <stop offset="0%" stopColor={hex} stopOpacity={0.98} />
                                      <stop offset="100%" stopColor={hex} stopOpacity={0.62} />
                                    </linearGradient>
                                  ))}
                                </defs>
                                <CartesianGrid
                                  strokeDasharray="3 3"
                                  vertical={false}
                                  stroke="#E2E8F0"
                                />
                                <XAxis
                                  dataKey="label"
                                  tick={{ fill: '#64748B', fontSize: 12 }}
                                  axisLine={false}
                                  tickLine={false}
                                />
                                <YAxis
                                  tick={{ fill: '#64748B', fontSize: 12 }}
                                  axisLine={false}
                                  tickLine={false}
                                  tickFormatter={(v) => `${Math.round(v / 1000)}k`}
                                />
                                <Tooltip
                                  cursor={{ fill: 'rgba(148, 163, 184, 0.12)' }}
                                  formatter={(value) => [
                                    `${currency}${Number(value).toLocaleString()}`,
                                    'Revenue',
                                  ]}
                                  contentStyle={{
                                    backgroundColor: '#0F172A',
                                    color: '#FFFFFF',
                                    borderRadius: '10px',
                                    border: '1px solid rgba(255,255,255,0.1)',
                                    fontSize: '12px',
                                  }}
                                  itemStyle={{ color: '#38BDF8' }}
                                />
                                <Bar
                                  dataKey="sales"
                                  radius={[8, 8, 0, 0]}
                                  barSize={32}
                                >
                                  {reportSeries.map((entry, idx) => (
                                    <Cell
                                      key={`cell-${entry.label ?? idx}`}
                                      fill={`url(#barGrad-${idx % CHART_COLORS.length})`}
                                    />
                                  ))}
                                </Bar>
                              </BarChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="h-full flex items-center justify-center text-sm text-slate-400">
                              No sales recorded in the selected period.
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="lg:col-span-5 bg-white rounded-xl border border-slate-200/80 shadow-xs p-5">
                        <h2 className="text-base font-bold text-slate-900 mb-4">
                          Top Selling Medicines
                        </h2>
                        <div className="space-y-4">
                          {reportTopSelling.length === 0 ? (
                            <p className="text-sm text-slate-400">
                              Complete sales in Billing to populate top selling rankings for this
                              range.
                            </p>
                          ) : (
                            reportTopSelling.map((item, idx) => {
                              const pct = Math.round(
                                (Number(item.units_sold) / maxReportUnits) * 100
                              );
                              const colorStyle =
                                TOP_MEDICINE_BAR_STYLES[idx % TOP_MEDICINE_BAR_STYLES.length];
                              return (
                                <div key={item.medicine_id} className="space-y-1.5">
                                  <div className="flex items-center justify-between text-sm">
                                    <span className="inline-flex items-center gap-2 font-semibold text-slate-800">
                                      <span
                                        className={`w-2.5 h-2.5 rounded-full shrink-0 ${colorStyle.dot}`}
                                      />
                                      {item.name}
                                    </span>
                                    <span className="font-semibold text-slate-700 tabular-nums">
                                      {item.units_sold} units ({pct}%)
                                    </span>
                                  </div>
                                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                    <motion.div
                                      initial={{ width: 0 }}
                                      animate={{ width: `${pct}%` }}
                                      transition={{ duration: 0.45, ease: EASE_OUT }}
                                      className={`h-full rounded-full ${colorStyle.bar}`}
                                    />
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Individual Sales History & Medicine Breakup */}
                    <div
                      id="individual-sales-ledger"
                      className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden"
                    >
                      <div className="p-5 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                            <Receipt className="w-4 h-4 text-teal-600" />
                            <span>Individual Sales & Medicine Breakup</span>
                          </h2>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Showing {filteredReportTransactions.length} sale(s) · click the arrow on
                            any bill to view medicines included
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={reportSalesSearch}
                              onChange={(e) => setReportSalesSearch(e.target.value)}
                              placeholder="Search Sale ID or medicine..."
                              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600 focus:bg-white w-56"
                            />
                          </div>

                          {filteredReportTransactions.some(
                            (tx) => Array.isArray(tx.items) && tx.items.length > 0
                          ) && (
                            <button
                              type="button"
                              onClick={() => {
                                const expandableIds = filteredReportTransactions
                                  .filter((tx) => Array.isArray(tx.items) && tx.items.length > 0)
                                  .map((tx) => tx.sale_id);
                                const allOpen = expandableIds.every(
                                  (id) => expandedReportSaleIds[id]
                                );
                                if (allOpen) {
                                  setExpandedReportSaleIds({});
                                } else {
                                  const nextState = {};
                                  expandableIds.forEach((id) => {
                                    nextState[id] = true;
                                  });
                                  setExpandedReportSaleIds(nextState);
                                }
                              }}
                              className="px-3 py-1.5 text-xs font-semibold text-teal-700 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-lg transition-colors cursor-pointer"
                            >
                              {filteredReportTransactions
                                .filter((tx) => Array.isArray(tx.items) && tx.items.length > 0)
                                .every((tx) => expandedReportSaleIds[tx.sale_id])
                                ? 'Collapse All'
                                : 'Expand All'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100">
                        {filteredReportTransactions.length === 0 ? (
                          <div className="py-10 text-center text-sm text-slate-400">
                            No individual sales found for the selected period or search.
                          </div>
                        ) : (
                          filteredReportTransactions.map((tx) => {
                            const txItems = Array.isArray(tx.items) ? tx.items : [];
                            const medCount = Number(tx.medicine_count ?? txItems.length);
                            const unitsCount = Number(
                              tx.total_units ??
                                txItems.reduce((sum, it) => sum + Number(it.quantity || 0), 0)
                            );
                            const isExpanded = Boolean(expandedReportSaleIds[tx.sale_id]);
                            const hasBreakup = txItems.length > 0;

                            return (
                              <div key={tx.sale_id} className="px-5 py-3.5 hover:bg-slate-50/60 transition-colors">
                                <div className="flex items-center justify-between gap-4">
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 rounded-lg bg-slate-100 flex items-center justify-center shrink-0">
                                      <ShoppingCart className="w-4 h-4 text-slate-700" />
                                    </div>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="text-sm font-bold text-slate-900 tabular-nums">
                                          Sale #S{String(tx.sale_id).padStart(5, '0')}
                                        </span>
                                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200/80 tabular-nums">
                                          {medCount > 0
                                            ? `${medCount} ${
                                                medCount === 1 ? 'medicine' : 'medicines'
                                              }${unitsCount > 0 ? ` · ${unitsCount} units` : ''}`
                                            : 'Summary bill'}
                                        </span>
                                      </div>
                                      <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                                        {new Date(tx.date).toLocaleString()} ·{' '}
                                        {formatRelativeTime(tx.date)}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className="text-base font-bold text-slate-900 tabular-nums">
                                      {currency}
                                      {Number(tx.total_amount || 0).toLocaleString()}
                                    </span>
                                    {hasBreakup ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setExpandedReportSaleIds((prev) => ({
                                            ...prev,
                                            [tx.sale_id]: !prev[tx.sale_id],
                                          }))
                                        }
                                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-teal-700 hover:border-teal-300 hover:bg-teal-50 transition-colors cursor-pointer"
                                        aria-label={
                                          isExpanded
                                            ? 'Hide medicine breakup'
                                            : 'Show medicine breakup'
                                        }
                                        title="View medicines in this sale"
                                      >
                                        <ChevronDown
                                          className={`w-4 h-4 transition-transform duration-200 ${
                                            isExpanded ? 'rotate-180 text-teal-600' : ''
                                          }`}
                                        />
                                      </button>
                                    ) : (
                                      <span className="w-7 text-center text-xs text-slate-300">—</span>
                                    )}
                                  </div>
                                </div>

                                <AnimatePresence initial={false}>
                                  {isExpanded && hasBreakup && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{ duration: 0.2, ease: EASE_OUT }}
                                      className="overflow-hidden"
                                    >
                                      <div className="mt-3 ml-12 rounded-xl bg-slate-50 border border-slate-200/80 overflow-hidden">
                                        <div className="px-3.5 py-2 bg-slate-100/80 border-b border-slate-200/70 grid grid-cols-12 text-[11px] font-semibold text-slate-500">
                                          <span className="col-span-5">Medicine</span>
                                          <span className="col-span-2 text-right">Qty</span>
                                          <span className="col-span-2 text-right">Unit Price</span>
                                          <span className="col-span-3 text-right">Subtotal</span>
                                        </div>
                                        <div className="divide-y divide-slate-200/60">
                                          {txItems.map((item) => (
                                            <div
                                              key={`rep-${tx.sale_id}-${item.medicine_id}`}
                                              className="px-3.5 py-2 grid grid-cols-12 items-center text-xs"
                                            >
                                              <span className="col-span-5 font-medium text-slate-800 truncate">
                                                {item.medicine_name}
                                              </span>
                                              <span className="col-span-2 text-right text-slate-600 tabular-nums">
                                                × {item.quantity}
                                              </span>
                                              <span className="col-span-2 text-right text-slate-500 tabular-nums">
                                                {currency}
                                                {Number(item.unit_price || 0).toLocaleString()}
                                              </span>
                                              <span className="col-span-3 text-right font-semibold text-slate-900 tabular-nums">
                                                {currency}
                                                {Number(item.subtotal || 0).toLocaleString()}
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 8. CATEGORIES TAB ======================== */}
                {activeTab === 'categories' && (
                  <div className="space-y-5">
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Categories</h1>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {categoriesSummary.map((cat) => (
                        <button
                          key={cat.category}
                          type="button"
                          onClick={() => {
                            setCategoryFilter(cat.category);
                            setActiveTab('medicines');
                          }}
                          className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-5 text-left hover:border-teal-500 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-base font-bold text-slate-900">
                              {cat.category}
                            </span>
                            <Layers className="w-4 h-4 text-teal-600" />
                          </div>
                          <div className="text-sm text-slate-600 tabular-nums">
                            {cat.count} Medicine(s) · {cat.totalStock.toLocaleString()} units in
                            stock
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* ======================== 9. SUPPLIERS TAB ======================== */}
                {activeTab === 'suppliers' && (
                  <div className="space-y-5">
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Suppliers</h1>
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                            <th className="py-3 px-4">Manufacturer / Supplier</th>
                            <th className="py-3 px-4">Supplied Medicines</th>
                            <th className="py-3 px-4 text-right">Active Stock</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                          {suppliersSummary.map((sup) => (
                            <tr key={sup.manufacturer} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-semibold text-slate-900">
                                {sup.manufacturer}
                              </td>
                              <td className="py-3 px-4 text-slate-600">
                                {sup.medicines.join(', ')}
                              </td>
                              <td className="py-3 px-4 text-right font-semibold tabular-nums">
                                {sup.totalStock.toLocaleString()}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* ======================== 10. BATCH MANAGEMENT TAB ======================== */}
                {activeTab === 'batches' && (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                          Batch Management
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Unique batch codes are auto-generated when selecting a medicine
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => openAddBatchModal()}
                        className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Add Batch</span>
                      </button>
                    </div>

                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                              <th className="py-3 px-4">Batch No.</th>
                              <th className="py-3 px-4">Medicine</th>
                              <th className="py-3 px-4">Category</th>
                              <th className="py-3 px-4">Expiry Date</th>
                              <th className="py-3 px-4 text-right">Quantity</th>
                              <th className="py-3 px-4 text-center">Status</th>
                              <th className="py-3 px-4 text-center">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 text-sm">
                            {batches
                              .filter((b) => b.quantity > 0)
                              .map((b) => (
                                <tr key={b.batch_id} className="hover:bg-slate-50/70">
                                  <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                                    {b.batch_code}
                                  </td>
                                  <td className="py-3 px-4 font-semibold text-slate-900">
                                    {b.medicine_name}
                                  </td>
                                  <td className="py-3 px-4 text-slate-600">{b.category}</td>
                                  <td className="py-3 px-4 text-slate-600 tabular-nums">
                                    {formatExpiryMonthYear(b.expiry_date)}
                                  </td>
                                  <td className="py-3 px-4 text-right font-semibold tabular-nums">
                                    {b.quantity}
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                                        b.expiry_status === 'Expired'
                                          ? 'bg-rose-100 text-rose-700'
                                          : b.expiry_status === 'Expiring Soon'
                                          ? 'bg-amber-100 text-amber-800'
                                          : 'bg-teal-100 text-teal-800'
                                      }`}
                                    >
                                      {b.expiry_status}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-center">
                                    {b.expiry_status === 'Expired' ? (
                                      <button
                                        type="button"
                                        disabled={expiryBusy}
                                        onClick={() =>
                                          handleRemoveExpiredBatch(b.batch_id, b.batch_code)
                                        }
                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 rounded-md transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        <span>Remove</span>
                                      </button>
                                    ) : (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {/* ======================== 11. SETTINGS TAB ======================== */}
                {activeTab === 'settings' && (
                  <div className="space-y-5 max-w-2xl">
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Settings</h1>
                    <div className="bg-white rounded-xl border border-slate-200/80 shadow-xs p-6 space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">
                          Pharmacy Name
                        </label>
                        <input
                          type="text"
                          value={pharmacySettings.pharmacyName}
                          onChange={(e) =>
                            setPharmacySettings({
                              ...pharmacySettings,
                              pharmacyName: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Expiry Warning Window (Days)
                          </label>
                          <input
                            type="number"
                            value={pharmacySettings.expiryWindowDays}
                            onChange={(e) =>
                              setPharmacySettings({
                                ...pharmacySettings,
                                expiryWindowDays: Number(e.target.value),
                              })
                            }
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-teal-600"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1">
                            Currency Symbol
                          </label>
                          <input
                            type="text"
                            value={pharmacySettings.currencySymbol}
                            onChange={(e) =>
                              setPharmacySettings({
                                ...pharmacySettings,
                                currencySymbol: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSettingsSaved(true);
                            setTimeout(() => setSettingsSaved(false), 2500);
                          }}
                          className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          Save Preferences
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setCurrentUser(null);
                            setAuthScreen('landing');
                          }}
                          className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-medium rounded-lg transition-colors cursor-pointer"
                        >
                          Sign Out to Landing Page
                        </button>
                      </div>
                      {settingsSaved && (
                        <p className="text-xs font-medium text-teal-700">Preferences updated.</p>
                      )}
                    </div>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        {/* ======================== ADD / EDIT MEDICINE MODAL ======================== */}
        <AnimatePresence>
          {medicineModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">
                    {editingMedicine ? 'Edit Medicine' : 'Add New Medicine'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMedicineModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveMedicine} className="p-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Medicine Name
                    </label>
                    <input
                      type="text"
                      required
                      value={medicineForm.name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        setMedicineForm((prev) => ({
                          ...prev,
                          name: nextName,
                          batch_code: editingMedicine
                            ? prev.batch_code
                            : computeUniqueBatchCode(nextName, batches, 0),
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Category
                      </label>
                      <input
                        type="text"
                        required
                        value={medicineForm.category}
                        onChange={(e) =>
                          setMedicineForm({ ...medicineForm, category: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Manufacturer
                      </label>
                      <input
                        type="text"
                        required
                        value={medicineForm.manufacturer}
                        onChange={(e) =>
                          setMedicineForm({ ...medicineForm, manufacturer: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Selling Price ({currency})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={medicineForm.selling_price}
                        onChange={(e) =>
                          setMedicineForm({ ...medicineForm, selling_price: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Min Stock Level
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={medicineForm.min_level}
                        onChange={(e) =>
                          setMedicineForm({ ...medicineForm, min_level: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-teal-600"
                      />
                    </div>
                  </div>

                  {!editingMedicine && (
                    <div className="pt-2 border-t border-slate-100 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-500">
                        Optional Initial Stock Batch (Auto-generated Batch Code)
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          readOnly
                          value={medicineForm.batch_code}
                          className="px-2.5 py-2 text-xs font-mono font-semibold bg-teal-50/70 text-teal-800 border border-teal-200 rounded-lg"
                        />
                        <input
                          type="number"
                          placeholder="Qty"
                          min="0"
                          value={medicineForm.initial_quantity}
                          onChange={(e) =>
                            setMedicineForm({
                              ...medicineForm,
                              initial_quantity: e.target.value,
                            })
                          }
                          className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg tabular-nums"
                        />
                        <input
                          type="date"
                          value={medicineForm.expiry_date}
                          onChange={(e) =>
                            setMedicineForm({ ...medicineForm, expiry_date: e.target.value })
                          }
                          className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                    </div>
                  )}

                  <div className="pt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setMedicineModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
                    >
                      {editingMedicine ? 'Update Medicine' : 'Save Medicine'}
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ======================== ADD BATCH MODAL (AUTO-GENERATED UNIQUE BATCH NO) ======================== */}
        <AnimatePresence>
          {batchModalOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 8 }}
                transition={{ duration: 0.2, ease: EASE_OUT }}
                className="bg-white rounded-xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden"
              >
                <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900">Add Stock Batch</h3>
                  <button
                    type="button"
                    onClick={() => setBatchModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <form onSubmit={handleSaveBatch} className="p-5 space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">
                      Select Medicine
                    </label>
                    <select
                      required
                      value={batchForm.medicine_id}
                      onChange={(e) => {
                        setBatchSalt(0);
                        assignBatchCodeForMedicine(e.target.value, 0);
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-teal-600"
                    >
                      <option value="">Select medicine...</option>
                      {medicines.map((m) => (
                        <option key={m.medicine_id} value={m.medicine_id}>
                          {m.name} ({m.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                        <span>Auto-Generated Unique Batch Code</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          const nextSalt = batchSalt + 1;
                          setBatchSalt(nextSalt);
                          assignBatchCodeForMedicine(batchForm.medicine_id, nextSalt);
                        }}
                        className="text-xs font-semibold text-teal-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Regenerate
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      readOnly
                      value={batchForm.batch_code}
                      placeholder="Select a medicine to generate..."
                      className="w-full px-3 py-2 text-sm font-mono font-bold text-teal-800 bg-teal-50/70 border border-teal-200 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Quantity
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={batchForm.quantity}
                        onChange={(e) =>
                          setBatchForm({ ...batchForm, quantity: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-teal-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        required
                        value={batchForm.expiry_date}
                        onChange={(e) =>
                          setBatchForm({ ...batchForm, expiry_date: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-teal-600"
                      />
                    </div>
                  </div>

                  <div className="pt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setBatchModalOpen(false)}
                      className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 text-sm font-semibold text-white bg-teal-600 hover:bg-teal-700 rounded-lg cursor-pointer"
                    >
                      Save Batch
                    </button>
                  </div>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <MotionConfig reducedMotion="user">
      <AnimatePresence mode="wait">{renderScreen()}</AnimatePresence>
    </MotionConfig>
  );
}

import crypto from 'crypto';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface UserRecord {
  user_id: number;
  full_name: string;
  username: string;
  email: string;
  pharmacy_name: string;
  role: string;
  password_hash: string;
}

interface Medicine {
  medicine_id: number;
  name: string;
  category: string;
  manufacturer: string;
  selling_price: number;
  min_level: number;
}

interface Batch {
  batch_id: number;
  batch_code: string;
  medicine_id: number;
  quantity: number;
  expiry_date: string;
}

interface Sale {
  sale_id: number;
  date: string;
  total_amount: number;
}

interface SaleItem {
  sale_item_id: number;
  sale_id: number;
  medicine_id: number;
  batch_id: number;
  quantity: number;
  unit_price: number;
  subtotal: number;
}

const hashPassword = (raw: string) =>
  crypto.createHash('sha256').update(raw).digest('hex');

const addDaysIso = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};

const addMonthsAgoIso = (monthsAgo: number) => {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  return d.toISOString();
};

const todayIso = () => new Date().toISOString().slice(0, 10);

const users: UserRecord[] = [
  {
    user_id: 1,
    full_name: 'Dr. Aarav Sharma',
    username: 'admin',
    email: 'admin@smartpharmacy.local',
    pharmacy_name: 'Smart Pharmacy',
    role: 'Chief Pharmacist',
    password_hash: hashPassword('admin123'),
  },
];

const medicines: Medicine[] = [
  { medicine_id: 1, name: 'Paracetamol', category: 'Painkiller', manufacturer: 'Cipla', selling_price: 10, min_level: 20 },
  { medicine_id: 2, name: 'Amoxicillin', category: 'Antibiotic', manufacturer: 'Glaxo', selling_price: 25, min_level: 20 },
  { medicine_id: 3, name: 'Vitamin C', category: 'Vitamin', manufacturer: 'Sun Pharma', selling_price: 15, min_level: 20 },
  { medicine_id: 4, name: 'Crocin', category: 'Painkiller', manufacturer: 'GSK', selling_price: 20, min_level: 20 },
  { medicine_id: 5, name: 'Cetirizine', category: 'Antihistamine', manufacturer: 'Zydus', selling_price: 18, min_level: 20 },
  { medicine_id: 6, name: 'Azithromycin', category: 'Antibiotic', manufacturer: 'Pfizer', selling_price: 45, min_level: 25 },
  { medicine_id: 7, name: 'Omeprazole', category: 'Antacid', manufacturer: "Dr. Reddy's", selling_price: 12, min_level: 20 },
  { medicine_id: 8, name: 'Metformin', category: 'Antidiabetic', manufacturer: 'USV', selling_price: 14, min_level: 30 },
];

const batches: Batch[] = [
  { batch_id: 1, batch_code: 'B-PAR-001', medicine_id: 1, quantity: 100, expiry_date: addDaysIso(45) },
  { batch_id: 2, batch_code: 'B-PAR-002', medicine_id: 1, quantity: 150, expiry_date: addDaysIso(120) },
  { batch_id: 3, batch_code: 'B-PAR-003', medicine_id: 1, quantity: 250, expiry_date: addDaysIso(360) },
  { batch_id: 4, batch_code: 'B-AMO-001', medicine_id: 2, quantity: 30, expiry_date: addDaysIso(-15) },
  { batch_id: 5, batch_code: 'B-AMO-002', medicine_id: 2, quantity: 300, expiry_date: addDaysIso(240) },
  { batch_id: 6, batch_code: 'B-VIT-001', medicine_id: 3, quantity: 25, expiry_date: addDaysIso(-5) },
  { batch_id: 7, batch_code: 'B-VIT-002', medicine_id: 3, quantity: 200, expiry_date: addDaysIso(180) },
  { batch_id: 8, batch_code: 'B-CRO-001', medicine_id: 4, quantity: 12, expiry_date: addDaysIso(25) },
  { batch_id: 9, batch_code: 'B-CRO-002', medicine_id: 4, quantity: 438, expiry_date: addDaysIso(290) },
  { batch_id: 10, batch_code: 'B-CET-001', medicine_id: 5, quantity: 350, expiry_date: addDaysIso(210) },
  { batch_id: 11, batch_code: 'B-AZI-001', medicine_id: 6, quantity: 15, expiry_date: addDaysIso(35) },
  { batch_id: 12, batch_code: 'B-OME-001', medicine_id: 7, quantity: 18, expiry_date: addDaysIso(90) },
  { batch_id: 13, batch_code: 'B-MET-001', medicine_id: 8, quantity: 420, expiry_date: addDaysIso(300) },
];

const sales: Sale[] = [
  { sale_id: 119, date: addMonthsAgoIso(5), total_amount: 5400 },
  { sale_id: 120, date: addMonthsAgoIso(4), total_amount: 7200 },
  { sale_id: 121, date: addMonthsAgoIso(3), total_amount: 5100 },
  { sale_id: 122, date: addMonthsAgoIso(2), total_amount: 10400 },
  { sale_id: 123, date: addMonthsAgoIso(1), total_amount: 9300 },
  { sale_id: 124, date: new Date(Date.now() - 2 * 60000).toISOString(), total_amount: 750 },
];

const saleItems: SaleItem[] = [
  { sale_item_id: 1, sale_id: 124, medicine_id: 1, batch_id: 1, quantity: 35, unit_price: 10, subtotal: 350 },
  { sale_item_id: 2, sale_id: 124, medicine_id: 2, batch_id: 5, quantity: 16, unit_price: 25, subtotal: 400 },
  { sale_item_id: 3, sale_id: 123, medicine_id: 3, batch_id: 7, quantity: 20, unit_price: 15, subtotal: 300 },
];

let nextUserId = 2;
let nextMedicineId = 9;
let nextBatchId = 14;
let nextSaleId = 125;
let nextSaleItemId = 4;

const generateNextBatchCode = (medicineId: number, medicineName: string): string => {
  const prefix = medicineName.replace(/[^A-Za-z]/g, '').toUpperCase().slice(0, 3) || 'MED';
  const existingCodes = new Set(batches.map((b) => b.batch_code));
  const medBatchCount = batches.filter((b) => b.medicine_id === medicineId).length;
  let seq = medBatchCount + 1;
  while (true) {
    const candidate = `B-${prefix}-${String(seq).padStart(3, '0')}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
    seq += 1;
  }
};

async function startServer() {
  const app = express();
  app.use(express.json());

  // Authentication endpoints
  app.post('/api/auth/register', (req, res) => {
    const { full_name, username, email, pharmacy_name, role, password } = req.body || {};
    const cleanFullName = String(full_name || '').trim();
    const cleanUsername = String(username || '').trim();
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPharmacy = String(pharmacy_name || 'Smart Pharmacy').trim();
    const cleanRole = String(role || 'Pharmacist').trim();
    const rawPass = String(password || '');

    if (!cleanFullName || !cleanUsername || !cleanEmail || rawPass.length < 6) {
      return res.status(400).json({
        error: 'Full name, username, email, and a password of at least 6 characters are required.',
      });
    }

    const exists = users.some(
      (u) => u.username.toLowerCase() === cleanUsername.toLowerCase() || u.email === cleanEmail
    );
    if (exists) {
      return res.status(409).json({
        error: 'An account with that username or email already exists.',
      });
    }

    const created: UserRecord = {
      user_id: nextUserId++,
      full_name: cleanFullName,
      username: cleanUsername,
      email: cleanEmail,
      pharmacy_name: cleanPharmacy,
      role: cleanRole,
      password_hash: hashPassword(rawPass),
    };
    users.push(created);

    const { password_hash: _ignored, ...safeUser } = created;
    res.status(201).json({ message: 'Account created successfully', user: safeUser });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.username || req.body?.email || '').trim();
    const rawPass = String(req.body?.password || '');

    if (!identifier || !rawPass) {
      return res.status(400).json({ error: 'Username or email and password are required.' });
    }

    const found = users.find(
      (u) => u.username.toLowerCase() === identifier.toLowerCase() || u.email === identifier.toLowerCase()
    );
    if (!found || found.password_hash !== hashPassword(rawPass)) {
      return res.status(401).json({ error: 'Invalid username/email or password.' });
    }

    const { password_hash: _ignored, ...safeUser } = found;
    res.json({ message: 'Login successful', user: safeUser });
  });

  app.get('/api/inventory', (_req, res) => {
    const today = todayIso();
    const rows = medicines.map((m) => {
      const validBatches = batches.filter(
        (b) => b.medicine_id === m.medicine_id && b.expiry_date >= today
      );
      const totalStock = validBatches.reduce((sum, b) => sum + b.quantity, 0);
      const nearestBatch = validBatches
        .filter((b) => b.quantity > 0)
        .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date))[0];
      return {
        ...m,
        code: `MED${String(m.medicine_id).padStart(3, '0')}`,
        total_stock: totalStock,
        nearest_expiry: nearestBatch ? nearestBatch.expiry_date : null,
      };
    });
    res.json({ medicines: rows });
  });

  app.post('/api/medicines', (req, res) => {
    const { name, category, manufacturer, selling_price, min_level, batch_code, initial_quantity, expiry_date } = req.body || {};
    if (!name || !category || !manufacturer || selling_price === undefined) {
      return res.status(400).json({ error: 'name, category, manufacturer, and selling_price are required' });
    }
    const newMed: Medicine = {
      medicine_id: nextMedicineId++,
      name: String(name).trim(),
      category: String(category).trim(),
      manufacturer: String(manufacturer).trim(),
      selling_price: Number(selling_price),
      min_level: Number(min_level || 20),
    };
    medicines.push(newMed);

    if (initial_quantity && Number(initial_quantity) > 0 && expiry_date) {
      const existingCodes = new Set(batches.map((b) => b.batch_code));
      const requestedCode = String(batch_code || '').trim();
      const finalCode =
        requestedCode && !existingCodes.has(requestedCode)
          ? requestedCode
          : generateNextBatchCode(newMed.medicine_id, newMed.name);

      batches.push({
        batch_id: nextBatchId++,
        batch_code: finalCode,
        medicine_id: newMed.medicine_id,
        quantity: Number(initial_quantity),
        expiry_date: String(expiry_date),
      });
    }

    res.status(201).json({ message: 'Medicine added successfully', medicine_id: newMed.medicine_id });
  });

  app.put('/api/medicines/:id', (req, res) => {
    const id = Number(req.params.id);
    const med = medicines.find((m) => m.medicine_id === id);
    if (!med) return res.status(404).json({ error: 'Medicine not found' });
    const { name, category, manufacturer, selling_price, min_level } = req.body || {};
    if (name !== undefined) med.name = String(name).trim();
    if (category !== undefined) med.category = String(category).trim();
    if (manufacturer !== undefined) med.manufacturer = String(manufacturer).trim();
    if (selling_price !== undefined) med.selling_price = Number(selling_price);
    if (min_level !== undefined) med.min_level = Number(min_level);
    res.json({ message: 'Medicine updated successfully' });
  });

  app.delete('/api/medicines/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = medicines.findIndex((m) => m.medicine_id === id);
    if (idx === -1) return res.status(404).json({ error: 'Medicine not found' });
    medicines.splice(idx, 1);
    for (let i = batches.length - 1; i >= 0; i--) {
      if (batches[i].medicine_id === id) batches.splice(i, 1);
    }
    res.json({ message: 'Medicine deleted successfully' });
  });

  app.get('/api/batches/next-code', (req, res) => {
    const medicineId = Number(req.query.medicine_id);
    const med = medicines.find((m) => m.medicine_id === medicineId);
    if (!med) return res.status(404).json({ error: 'Medicine not found' });
    res.json({ batch_code: generateNextBatchCode(med.medicine_id, med.name) });
  });

  app.get('/api/batches', (_req, res) => {
    const now = new Date();
    const today = todayIso();
    const rows = batches
      .map((b) => {
        const med = medicines.find((m) => m.medicine_id === b.medicine_id);
        const diffDays = Math.ceil(
          (new Date(b.expiry_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
        );
        let expiryStatus = 'Safe';
        if (b.expiry_date < today) expiryStatus = 'Expired';
        else if (diffDays <= 60) expiryStatus = 'Expiring Soon';
        return {
          ...b,
          medicine_name: med?.name || 'Unknown',
          category: med?.category || 'General',
          min_level: med?.min_level || 20,
          days_to_expiry: diffDays,
          expiry_status: expiryStatus,
        };
      })
      .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
    res.json({ batches: rows });
  });

  app.post('/api/batches', (req, res) => {
    const { medicine_id, batch_code, quantity, expiry_date } = req.body || {};
    const medId = Number(medicine_id);
    const med = medicines.find((m) => m.medicine_id === medId);
    if (!med || !quantity || Number(quantity) <= 0 || !expiry_date) {
      return res.status(400).json({ error: 'medicine_id, positive quantity, and expiry_date are required' });
    }

    const existingCodes = new Set(batches.map((b) => b.batch_code));
    const requestedCode = String(batch_code || '').trim();
    const finalBatchCode =
      requestedCode && !existingCodes.has(requestedCode)
        ? requestedCode
        : generateNextBatchCode(med.medicine_id, med.name);

    const newBatch: Batch = {
      batch_id: nextBatchId++,
      batch_code: finalBatchCode,
      medicine_id: med.medicine_id,
      quantity: Number(quantity),
      expiry_date: String(expiry_date),
    };
    batches.push(newBatch);
    res.status(201).json({
      message: 'Batch added successfully',
      batch_id: newBatch.batch_id,
      batch_code: newBatch.batch_code,
    });
  });

  app.delete('/api/batches/expired', (_req, res) => {
    const today = todayIso();
    let removedCount = 0;

    for (let i = batches.length - 1; i >= 0; i -= 1) {
      const b = batches[i];
      if (b.expiry_date < today && b.quantity > 0) {
        const hasSales = saleItems.some((si) => si.batch_id === b.batch_id);
        if (hasSales) {
          b.quantity = 0;
        } else {
          batches.splice(i, 1);
        }
        removedCount += 1;
      }
    }

    res.json({
      message: `Removed ${removedCount} expired batch(es)`,
      removed_count: removedCount,
    });
  });

  app.delete('/api/batches/:batchId', (req, res) => {
    const batchId = Number(req.params.batchId);
    const idx = batches.findIndex((b) => b.batch_id === batchId);
    if (idx === -1) {
      return res.status(404).json({ error: 'Batch not found' });
    }

    const batch = batches[idx];
    const hasSales = saleItems.some((si) => si.batch_id === batchId);
    if (hasSales) {
      batch.quantity = 0;
      return res.json({
        message: `Batch ${batch.batch_code} disposed successfully`,
        batch_id: batchId,
        action: 'disposed',
      });
    }

    batches.splice(idx, 1);
    return res.json({
      message: `Batch ${batch.batch_code} deleted successfully`,
      batch_id: batchId,
      action: 'deleted',
    });
  });

  app.post('/api/sell', (req, res) => {
    const rawItems = Array.isArray(req.body?.items)
      ? req.body.items
      : [{ medicine_id: req.body?.medicine_id, quantity: req.body?.quantity }];

    if (!rawItems.length) {
      return res.status(400).json({ error: 'At least one medicine item is required' });
    }

    const mergedQuantities = new Map<number, number>();
    const orderedMedicineIds: number[] = [];
    for (const entry of rawItems) {
      const medId = Number(entry?.medicine_id);
      const qty = Number(entry?.quantity);
      if (!medId || !qty || qty <= 0) {
        return res.status(400).json({ error: 'Valid medicine_id and positive quantity are required for each item' });
      }
      if (!mergedQuantities.has(medId)) {
        mergedQuantities.set(medId, 0);
        orderedMedicineIds.push(medId);
      }
      mergedQuantities.set(medId, (mergedQuantities.get(medId) || 0) + qty);
    }

    const today = todayIso();
    const plans: Array<{
      med: Medicine;
      requestedQty: number;
      subtotal: number;
      allocations: Array<{
        batch_id: number;
        batch_code: string;
        expiry_date: string;
        available_before: number;
        allocated: number;
        remaining_after: number;
      }>;
      batchRefs: Array<{ batch: Batch; take: number }>;
    }> = [];

    let grandTotal = 0;

    for (const medicineId of orderedMedicineIds) {
      const requestedQty = mergedQuantities.get(medicineId) || 0;
      const med = medicines.find((m) => m.medicine_id === medicineId);
      if (!med) return res.status(404).json({ error: `Medicine ID ${medicineId} not found` });

      const eligibleBatches = batches
        .filter((b) => b.medicine_id === medicineId && b.quantity > 0 && b.expiry_date >= today)
        .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date) || a.batch_id - b.batch_id);

      const totalAvailable = eligibleBatches.reduce((sum, b) => sum + b.quantity, 0);
      if (totalAvailable < requestedQty) {
        return res.status(400).json({
          error: `Insufficient non-expired stock for ${med.name}. Available: ${totalAvailable}, Requested: ${requestedQty}`,
        });
      }

      let remaining = requestedQty;
      const batchRefs: Array<{ batch: Batch; take: number }> = [];
      const allocations = eligibleBatches.map((batch) => {
        const availableBefore = batch.quantity;
        const take = remaining > 0 ? Math.min(availableBefore, remaining) : 0;
        remaining -= take;
        if (take > 0) batchRefs.push({ batch, take });
        return {
          batch_id: batch.batch_id,
          batch_code: batch.batch_code,
          expiry_date: batch.expiry_date,
          available_before: availableBefore,
          allocated: take,
          remaining_after: availableBefore - take,
        };
      });

      const subtotal = Number((med.selling_price * requestedQty).toFixed(2));
      grandTotal = Number((grandTotal + subtotal).toFixed(2));
      plans.push({ med, requestedQty, subtotal, allocations, batchRefs });
    }

    const saleId = nextSaleId++;
    sales.push({
      sale_id: saleId,
      date: new Date().toISOString(),
      total_amount: grandTotal,
    });

    plans.forEach((plan) => {
      plan.batchRefs.forEach(({ batch, take }) => {
        batch.quantity -= take;
        saleItems.push({
          sale_item_id: nextSaleItemId++,
          sale_id: saleId,
          medicine_id: plan.med.medicine_id,
          batch_id: batch.batch_id,
          quantity: take,
          unit_price: plan.med.selling_price,
          subtotal: Number((plan.med.selling_price * take).toFixed(2)),
        });
      });
    });

    const formattedItems = plans.map((p) => ({
      medicine_id: p.med.medicine_id,
      medicine_name: p.med.name,
      requested_quantity: p.requestedQty,
      unit_price: p.med.selling_price,
      subtotal: p.subtotal,
      allocations: p.allocations,
    }));

    const payload: Record<string, unknown> = {
      message: 'FEFO Applied Successfully!',
      sale_id: saleId,
      total_amount: grandTotal,
      items: formattedItems,
    };

    if (formattedItems.length === 1) {
      const first = formattedItems[0];
      payload.medicine_id = first.medicine_id;
      payload.medicine_name = first.medicine_name;
      payload.requested_quantity = first.requested_quantity;
      payload.unit_price = first.unit_price;
      payload.allocations = first.allocations;
    }

    res.json(payload);
  });

  app.get('/api/reports', (req, res) => {
    const period = String(req.query.period || 'monthly').toLowerCase();
    const year = Number(req.query.year) || new Date().getFullYear();
    const startDate = req.query.start_date ? String(req.query.start_date) : '';
    const endDate = req.query.end_date ? String(req.query.end_date) : '';

    const filteredSales = sales.filter((s) => {
      const dStr = s.date.slice(0, 10);
      if (period === 'custom' && startDate && endDate) {
        return dStr >= startDate && dStr <= endDate;
      }
      if (period === 'monthly' || period === 'quarterly') {
        return new Date(s.date).getFullYear() === year;
      }
      return true;
    });

    const buckets = new Map<string, { sortKey: string; label: string; sales: number; orders: number }>();
    filteredSales.forEach((s) => {
      const d = new Date(s.date);
      let key = '';
      let label = '';
      let sortKey = '';
      if (period === 'quarterly') {
        const q = Math.floor(d.getMonth() / 3) + 1;
        key = `Q${q}`;
        label = `Q${q}`;
        sortKey = String(q);
      } else if (period === 'yearly') {
        const y = String(d.getFullYear());
        key = y;
        label = y;
        sortKey = y;
      } else if (period === 'all') {
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        key = `${y}-${m}`;
        label = `${d.toLocaleDateString('en-US', { month: 'short' })} ${y}`;
        sortKey = `${y}-${m}`;
      } else if (period === 'custom') {
        const dayIso = s.date.slice(0, 10);
        key = dayIso;
        label = d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
        sortKey = dayIso;
      } else {
        const mIdx = d.getMonth();
        key = String(mIdx);
        label = d.toLocaleDateString('en-US', { month: 'short' });
        sortKey = String(mIdx).padStart(2, '0');
      }

      const existing = buckets.get(key) || { sortKey, label, sales: 0, orders: 0 };
      existing.sales += s.total_amount;
      existing.orders += 1;
      buckets.set(key, existing);
    });

    const series = Array.from(buckets.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map(({ label, sales: amount, orders }) => ({ label, sales: amount, orders }));

    const filteredSaleIds = new Set(filteredSales.map((s) => s.sale_id));
    const filteredItems = saleItems.filter((si) => filteredSaleIds.has(si.sale_id));

    const totalRevenue = filteredSales.reduce((sum, s) => sum + s.total_amount, 0);
    const totalOrders = filteredSales.length;
    const totalUnits = filteredItems.reduce((sum, si) => sum + si.quantity, 0);

    const topMap = new Map<
      number,
      { medicine_id: number; name: string; category: string; units_sold: number; revenue: number }
    >();
    filteredItems.forEach((si) => {
      const med = medicines.find((m) => m.medicine_id === si.medicine_id);
      const curr = topMap.get(si.medicine_id) || {
        medicine_id: si.medicine_id,
        name: med?.name || 'Unknown',
        category: med?.category || 'General',
        units_sold: 0,
        revenue: 0,
      };
      curr.units_sold += si.quantity;
      curr.revenue += si.subtotal;
      topMap.set(si.medicine_id, curr);
    });

    const topSelling = Array.from(topMap.values())
      .sort((a, b) => b.units_sold - a.units_sold)
      .slice(0, 8);

    const transactions = [...filteredSales]
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime() || b.sale_id - a.sale_id
      )
      .slice(0, 500)
      .map((sale) => {
        const grouped = new Map<
          number,
          { medicine_id: number; medicine_name: string; quantity: number; unit_price: number; subtotal: number }
        >();
        saleItems
          .filter((si) => si.sale_id === sale.sale_id)
          .forEach((si) => {
            const med = medicines.find((m) => m.medicine_id === si.medicine_id);
            const existing = grouped.get(si.medicine_id) || {
              medicine_id: si.medicine_id,
              medicine_name: med?.name || 'Unknown',
              quantity: 0,
              unit_price: si.unit_price,
              subtotal: 0,
            };
            existing.quantity += si.quantity;
            existing.subtotal = Number((existing.subtotal + si.subtotal).toFixed(2));
            grouped.set(si.medicine_id, existing);
          });
        const itemsList = Array.from(grouped.values()).sort((a, b) =>
          a.medicine_name.localeCompare(b.medicine_name)
        );
        return {
          ...sale,
          items: itemsList,
          medicine_count: itemsList.length,
          total_units: itemsList.reduce((sum, it) => sum + it.quantity, 0),
        };
      });

    res.json({
      period,
      summary: {
        total_revenue: totalRevenue,
        total_orders: totalOrders,
        total_units: totalUnits,
        avg_order_value: totalOrders > 0 ? Number((totalRevenue / totalOrders).toFixed(2)) : 0,
      },
      series,
      top_selling: topSelling,
      transactions,
    });
  });

  app.get('/api/dashboard', (_req, res) => {
    const today = todayIso();
    const now = new Date();

    const totalStock = batches
      .filter((b) => b.expiry_date >= today)
      .reduce((sum, b) => sum + b.quantity, 0);

    const todaySales = sales
      .filter((s) => s.date.slice(0, 10) === today)
      .reduce((sum, s) => sum + s.total_amount, 0);

    const lowStockMeds = medicines.filter((m) => {
      const stock = batches
        .filter((b) => b.medicine_id === m.medicine_id && b.expiry_date >= today)
        .reduce((sum, b) => sum + b.quantity, 0);
      return stock < m.min_level;
    }).length;

    const expiringSoon = batches.filter((b) => {
      if (b.quantity <= 0 || b.expiry_date < today) return false;
      const diffDays = Math.ceil((new Date(b.expiry_date).getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 60;
    }).length;

    const expired = batches.filter((b) => b.quantity > 0 && b.expiry_date < today).length;

    const monthMap = new Map<string, number>();
    sales.forEach((s) => {
      const label = new Date(s.date).toLocaleDateString('en-US', { month: 'short' });
      monthMap.set(label, (monthMap.get(label) || 0) + s.total_amount);
    });
    const monthlySales = Array.from(monthMap.entries()).map(([month, total]) => ({
      month,
      sales: total,
    }));

    const recentSales = [...sales]
      .sort(
        (a, b) =>
          new Date(b.date).getTime() - new Date(a.date).getTime() || b.sale_id - a.sale_id
      )
      .slice(0, 5)
      .map((sale) => {
        const grouped = new Map<
          number,
          { medicine_id: number; medicine_name: string; quantity: number; unit_price: number; subtotal: number }
        >();
        saleItems
          .filter((si) => si.sale_id === sale.sale_id)
          .forEach((si) => {
            const med = medicines.find((m) => m.medicine_id === si.medicine_id);
            const existing = grouped.get(si.medicine_id) || {
              medicine_id: si.medicine_id,
              medicine_name: med?.name || 'Unknown',
              quantity: 0,
              unit_price: si.unit_price,
              subtotal: 0,
            };
            existing.quantity += si.quantity;
            existing.subtotal = Number((existing.subtotal + si.subtotal).toFixed(2));
            grouped.set(si.medicine_id, existing);
          });
        return {
          ...sale,
          items: Array.from(grouped.values()),
        };
      });

    const topMap = new Map<number, { medicine_id: number; name: string; units_sold: number; revenue: number }>();
    saleItems.forEach((si) => {
      const med = medicines.find((m) => m.medicine_id === si.medicine_id);
      const curr = topMap.get(si.medicine_id) || {
        medicine_id: si.medicine_id,
        name: med?.name || 'Unknown',
        units_sold: 0,
        revenue: 0,
      };
      curr.units_sold += si.quantity;
      curr.revenue += si.subtotal;
      topMap.set(si.medicine_id, curr);
    });
    const topSelling = Array.from(topMap.values())
      .sort((a, b) => b.units_sold - a.units_sold)
      .slice(0, 5);

    res.json({
      stats: {
        total_medicines: medicines.length,
        total_stock: totalStock,
        today_sales: todaySales,
        low_stock: lowStockMeds,
        expiring_soon: expiringSoon,
        expired,
      },
      monthly_sales: monthlySales,
      recent_sales: recentSales,
      top_selling: topSelling,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Pharmacy server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

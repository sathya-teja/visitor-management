import ExcelJS from 'exceljs';
import { supabase } from '../config/supabase.js';
import { asyncHandler } from '../utils/errors.js';
import { audit } from '../services/auditService.js';
import { applyVisitFilters } from '../services/visitFilters.js';
import { expireStaleVisits, normalizeVisitStatus } from '../services/visitExpiry.js';

const PAGE = 1000, MAX_ROWS = 10000;
const COLUMNS = [
  ['Visitor name', 'name', 24], ['Mobile', 'mobile', 18], ['Organization', 'org', 26], ['Host', 'host', 22],
  ['Purpose', 'purpose', 40], ['Status', 'status', 14], ['Registered', 'created', 20],
  ['Decision time', 'decision', 20], ['Decided by', 'by', 22], ['Checkout', 'checkout', 20]
];

// Visitor text is untrusted: stop spreadsheet apps from running it as a formula (CSV only; xlsx stores plain text).
const csvSafe = v => { const s = v == null ? '' : String(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; };
const csvCell = v => `"${csvSafe(v).replace(/"/g, '""')}"`;

export const exportVisits = asyncHandler(async (req, res) => {
  await expireStaleVisits();
  const format = req.query.format === 'csv' ? 'csv' : 'xlsx';
  let tz = 'UTC';
  try { if (req.query.tz) { new Intl.DateTimeFormat('en', { timeZone: String(req.query.tz) }); tz = String(req.query.tz); } } catch { /* keep UTC */ }
  const fmt = v => (v ? new Date(v).toLocaleString('sv-SE', { timeZone: tz }) : '');

  const data = [];
  for (let from = 0; from < MAX_ROWS; from += PAGE) {
    let q = supabase.from('visits')
      .select('id,full_name,mobile_number,organization,purpose,host_name,status,created_at,decision_at,checkout_at,decided_by')
      .order('created_at', { ascending: false }).order('id').range(from, from + PAGE - 1);
    q = applyVisitFilters(q, req.query);
    const { data: page, error } = await q;
    if (error) throw error;
    data.push(...page);
    if (page.length < PAGE) break;
  }

  const { data: admins, error: aErr } = await supabase.from('admin_users').select('id,name');
  if (aErr) throw aErr;
  const names = new Map(admins.map(a => [a.id, a.name]));

  const rows = data.map(raw => {
    const v = normalizeVisitStatus(raw);
    return {
      name: v.full_name, mobile: v.mobile_number, org: v.organization, host: v.host_name, purpose: v.purpose,
      status: v.status.replace('_', ' '), created: fmt(v.created_at), decision: fmt(v.decision_at),
      by: v.decided_by ? names.get(v.decided_by) || '' : '', checkout: fmt(v.checkout_at)
    };
  });

  await audit({
    actorId: req.user.id, action: 'VISITS_EXPORTED',
    metadata: { format, count: rows.length, filters: { status: req.query.status, search: req.query.search, host: req.query.host, from: req.query.from, to: req.query.to } }
  });

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Disposition', `attachment; filename="visitors-${stamp}.${format}"`);

  if (format === 'csv') {
    const lines = [COLUMNS.map(c => csvCell(c[0])).join(','), ...rows.map(r => COLUMNS.map(c => csvCell(r[c[1]])).join(','))];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return res.send('\uFEFF' + lines.join('\r\n'));
  }

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Visitors', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = COLUMNS.map(([header, key, width]) => ({ header, key, width }));
  ws.addRows(rows);
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3157D5' } };
  ws.autoFilter = { from: 'A1', to: `${String.fromCharCode(64 + COLUMNS.length)}1` };
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  await wb.xlsx.write(res);
  res.end();
});
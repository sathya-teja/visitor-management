import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Search,
  ShieldCheck,
  User,
  UserCheck,
  UserPlus,
  Users,
  UserX
} from 'lucide-react';
import api, { messageOf } from '../services/api';
import { Alert, FieldError, SkeletonCards, SkeletonRows } from '../layouts/ui';
import { adminRules, squash, validateAdmin } from '../utils/validation';
import { timeAgo } from '../utils/format';

const BLANK = { name: '', email: '', password: '' };
const bad = e => (e ? '!border-red-400' : '');

const formatDate = value =>
  value
    ? new Date(value).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' })
    : '—';

const PASSWORD_CHECKS = [
  ['12+ characters', v => v.length >= 12],
  ['Uppercase', v => /[A-Z]/.test(v)],
  ['Lowercase', v => /[a-z]/.test(v)],
  ['Number', v => /\d/.test(v)]
];

function RoleBadge({ role }) {
  const isSuper = role === 'SUPER_ADMIN';
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        isSuper ? 'bg-indigo-50 text-indigo-700' : 'bg-blue-50 text-blue-700'
      }`}
    >
      {isSuper && <ShieldCheck size={12} />}
      {role?.replace('_', ' ') || 'ADMIN'}
    </span>
  );
}

function ActiveBadge({ active }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
        active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

export default function Accounts() {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(BLANK);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const load = () => {
    setLoading(true);
    return api
      .get('/admin/accounts')
      .then(r => {
        setAdmins(r.data.admins || []);
        setError('');
      })
      .catch(e => setError(messageOf(e)))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  const change = e => {
    const { name, value } = e.target;
    setForm(f => ({ ...f, [name]: value }));
    setSuccess('');
    if (errors[name]) setErrors(x => ({ ...x, [name]: adminRules[name](value) }));
  };

  const blur = e => {
    const { name, value } = e.target;
    setErrors(x => ({ ...x, [name]: adminRules[name](value) }));
  };

  const submit = async e => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const found = validateAdmin(form);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(`admin-${first}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await api.post('/admin/accounts', {
        name: squash(form.name),
        email: form.email.trim().toLowerCase(),
        password: form.password
      });
      setForm(BLANK);
      setShowPassword(false);
      setErrors({});
      setSuccess('Admin account created. Share the temporary credentials securely.');
      load();
    } catch (err) {
      const fe = err.response?.data?.errors;
      if (fe && typeof fe === 'object') setErrors(fe);
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async a => {
    setToggling(a.id);
    setError('');
    try {
      await api.patch(`/admin/accounts/${a.id}/status`, { isActive: !a.is_active });
      await load();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setToggling('');
    }
  };

  const counts = useMemo(() => {
    const active = admins.filter(a => a.is_active).length;
    return { total: admins.length, active, inactive: admins.length - active };
  }, [admins]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return admins.filter(a => {
      if (statusFilter === 'active' && !a.is_active) return false;
      if (statusFilter === 'inactive' && a.is_active) return false;
      if (!q) return true;
      return `${a.name} ${a.email} ${a.role}`.toLowerCase().includes(q);
    });
  }, [admins, search, statusFilter]);

  return (
    <>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 mb-5 sm:mb-6">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Admin accounts</h1>
          <p className="muted text-sm mt-1">Create and manage administrator access across the portal.</p>
        </div>
        <button type="button" onClick={load} disabled={loading} className="btn btn-secondary w-full sm:w-auto shrink-0">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      {/* Summary KPI strip */}
      <div className="grid grid-cols-1 min-[420px]:grid-cols-3 gap-3 max-w-2xl mb-6">
        <div className="panel p-3.5 sm:p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <Users size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs muted">Total accounts</p>
            <p className="text-xl font-bold tabular-nums">{counts.total}</p>
          </div>
        </div>
        <div className="panel p-3.5 sm:p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
            <UserCheck size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs muted">Active</p>
            <p className="text-xl font-bold tabular-nums">{counts.active}</p>
          </div>
        </div>
        <div className="panel p-3.5 sm:p-4 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 shrink-0">
            <UserX size={18} />
          </div>
          <div className="min-w-0">
            <p className="text-xs muted">Inactive</p>
            <p className="text-xl font-bold tabular-nums">{counts.inactive}</p>
          </div>
        </div>
      </div>

      {/* Create admin form */}
      <form onSubmit={submit} noValidate className="panel overflow-hidden mb-6">
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-slate-100 bg-slate-50/60 flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-700 shrink-0">
            <UserPlus size={18} />
          </div>
          <div>
            <h2 className="font-semibold text-base text-slate-900">Create admin account</h2>
            <p className="text-xs muted">New accounts are active immediately and have standard Admin permissions.</p>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-4">
          <div className="grid md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="admin-name" className="block text-sm font-medium text-slate-700">
                Full name
              </label>
              <div className="relative mt-1.5">
                <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  id="admin-name"
                  name="name"
                  type="text"
                  required
                  maxLength={100}
                  autoComplete="off"
                  placeholder="e.g. Priya Sharma"
                  value={form.name}
                  onChange={change}
                  onBlur={blur}
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'admin-name-err' : undefined}
                  className={`field pl-10 ${bad(errors.name)}`}
                />
              </div>
              <FieldError id="admin-name-err">{errors.name}</FieldError>
            </div>

            <div>
              <label htmlFor="admin-email" className="block text-sm font-medium text-slate-700">
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  id="admin-email"
                  name="email"
                  type="email"
                  required
                  maxLength={255}
                  autoComplete="off"
                  placeholder="admin@company.com"
                  value={form.email}
                  onChange={change}
                  onBlur={blur}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'admin-email-err' : undefined}
                  className={`field pl-10 ${bad(errors.email)}`}
                />
              </div>
              <FieldError id="admin-email-err">{errors.email}</FieldError>
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-sm font-medium text-slate-700">
                Temporary password
              </label>
              <div className="relative mt-1.5">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input
                  id="admin-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  maxLength={128}
                  autoComplete="new-password"
                  placeholder="At least 12 characters"
                  value={form.password}
                  onChange={change}
                  onBlur={blur}
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'admin-password-err' : undefined}
                  className={`field pl-10 pr-11 ${bad(errors.password)}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(s => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              <FieldError id="admin-password-err">{errors.password}</FieldError>
            </div>
          </div>

          {/* Password policy indicators */}
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-xs muted mr-1">Password requirements:</span>
            {PASSWORD_CHECKS.map(([label, test]) => {
              const ok = test(form.password);
              return (
                <span
                  key={label}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    ok ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {ok && <Check size={11} strokeWidth={3} />}
                  {label}
                </span>
              );
            })}
          </div>

          {error && <Alert type="error">{error}</Alert>}
          {success && <Alert type="success">{success}</Alert>}

          <div className="pt-1 flex justify-end">
            <button disabled={busy} className="btn btn-primary w-full sm:w-auto">
              {busy ? (
                <>
                  <Loader2 size={16} className="animate-spin" /> Creating account…
                </>
              ) : (
                <>
                  <UserPlus size={16} /> Create admin
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Directory toolbar */}
      <div className="panel p-3.5 sm:p-4 mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-0 sm:min-w-64">
          <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search admins by name or email"
            className="field pl-10"
          />
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter accounts by status">
          {[
            ['all', `All (${counts.total})`],
            ['active', `Active (${counts.active})`],
            ['inactive', `Inactive (${counts.inactive})`]
          ].map(([id, label]) => {
            const active = statusFilter === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                  active ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile: cards */}
      <ul className="md:hidden space-y-2.5">
        {loading ? (
          <SkeletonCards rows={3} />
        ) : (
          filtered.map(a => (
            <li key={a.id} className="panel p-4 space-y-3">
              <div className="flex items-start gap-3 min-w-0">
                <div className="avatar !w-10 !h-10 !text-sm shrink-0">{a.name?.[0]?.toUpperCase() || 'A'}</div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm text-slate-900 truncate">{a.name}</p>
                  <p className="text-xs muted truncate">{a.email}</p>
                </div>
                <ActiveBadge active={a.is_active} />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                <div className="flex items-center gap-2">
                  <RoleBadge role={a.role} />
                  {a.created_at && <span className="text-[11px] muted">{formatDate(a.created_at)}</span>}
                </div>
                {a.role === 'ADMIN' ? (
                  <button
                    type="button"
                    disabled={toggling === a.id}
                    onClick={() => toggle(a)}
                    className={`btn !py-1.5 !px-3 text-xs ${a.is_active ? 'btn-danger' : 'btn-secondary'}`}
                  >
                    {toggling === a.id ? <Loader2 size={13} className="animate-spin" /> : null}
                    {a.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                ) : (
                  <span className="text-xs muted font-medium">Protected</span>
                )}
              </div>
            </li>
          ))
        )}
        {!loading && !filtered.length && (
          <li className="panel p-8 text-center">
            <p className="font-semibold text-sm">No matching accounts</p>
            <p className="muted text-xs mt-1">Try adjusting your search or status filter.</p>
          </li>
        )}
      </ul>

      {/* Tablet / desktop: structured table */}
      <div className="hidden md:block panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Administrator</th>
              <th>Role</th>
              <th>Status</th>
              <th>Added</th>
              <th className="text-right">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <SkeletonRows cols={5} rows={4} />
            ) : (
              filtered.map(a => (
                <tr key={a.id}>
                  <td>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="avatar !w-9 !h-9 !text-xs shrink-0">{a.name?.[0]?.toUpperCase() || 'A'}</div>
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate max-w-[220px]">{a.name}</p>
                        <p className="text-xs muted truncate max-w-[240px]">{a.email}</p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <RoleBadge role={a.role} />
                  </td>
                  <td>
                    <ActiveBadge active={a.is_active} />
                  </td>
                  <td>
                    {a.created_at ? (
                      <>
                        <p className="text-sm text-slate-800">{formatDate(a.created_at)}</p>
                        <p className="text-xs muted">{timeAgo(a.created_at)}</p>
                      </>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                  <td className="text-right">
                    {a.role === 'ADMIN' ? (
                      <button
                        type="button"
                        disabled={toggling === a.id}
                        onClick={() => toggle(a)}
                        className={`btn !py-1.5 !px-3 text-xs ${a.is_active ? 'btn-danger' : 'btn-secondary'}`}
                      >
                        {toggling === a.id ? <Loader2 size={13} className="animate-spin" /> : null}
                        {a.is_active ? 'Deactivate' : 'Activate'}
                      </button>
                    ) : (
                      <span className="text-xs muted font-medium">Protected</span>
                    )}
                  </td>
                </tr>
              ))
            )}
            {!loading && !filtered.length && (
              <tr>
                <td colSpan="5" className="text-center py-10 muted text-sm">
                  No matching admin accounts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

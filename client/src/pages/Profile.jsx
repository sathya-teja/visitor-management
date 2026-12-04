import { CheckCircle2, Mail, Shield, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

function DetailCard({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 min-w-0 shadow-sm">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        <span className="p-1.5 rounded-full bg-blue-50 text-blue-700"><Icon size={12} className="shrink-0" /></span>
        <span>{label}</span>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-900 break-words">
        {value || '—'}
      </p>
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const isSuper = user?.role === 'SUPER_ADMIN';
  const roleLabel = isSuper ? 'Super Administrator' : 'Administrator';
  const isActive = user?.is_active !== false;

  const permissions = isSuper
    ? [
        'Review, approve, and reject visitor requests',
        'View and export visitor history (Excel / CSV) and audit logs',
        'Print or download the entrance QR poster',
        'Create, activate, and deactivate admin accounts'
      ]
    : [
        'Review, approve, and reject visitor requests',
        'View and export visitor history (Excel / CSV) and audit logs',
        'Print or download the entrance QR poster'
      ];

  return (
    <div className="max-w-2xl">
      <p className="eyebrow">Account</p>
      <h1 className="text-2xl sm:text-3xl font-semibold mt-1">Your <span className="gradient-text">profile</span></h1>
      <p className="muted text-sm mt-1.5 mb-5 sm:mb-6">View your administrator account details and permissions.</p>

      <div className="panel overflow-hidden !rounded-[28px]">
        {/* Identity header */}
        <div className="pastel-hero p-5 sm:p-7 flex flex-wrap items-center gap-4">
          <div className="avatar !w-16 !h-16 !text-2xl shrink-0 ring-4 ring-white shadow-glow">
            {user?.name?.[0]?.toUpperCase() || 'A'}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-2xl font-semibold text-slate-900 truncate">{user?.name || 'Administrator'}</h2>
              <span
                className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-semibold ${
                  isSuper ? 'bg-indigo-50 text-indigo-700' : 'bg-blue-50 text-blue-700'
                }`}
              >
                {user?.role?.replace('_', ' ') || 'ADMIN'}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-0.5 text-xs font-semibold ${
                  isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                {isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
            <p className="text-sm text-slate-600 truncate mt-1">{user?.email}</p>
          </div>
        </div>

        {/* Read-only details */}
        <div className="p-5 sm:p-7 space-y-7">
          <section aria-labelledby="account-details-heading">
            <h3 id="account-details-heading" className="eyebrow mb-3">
              Account information
            </h3>
            <div className="grid sm:grid-cols-2 gap-3">
              <DetailCard icon={User} label="Full name" value={user?.name} />
              <DetailCard icon={Mail} label="Email address" value={user?.email} />
              <DetailCard icon={ShieldCheck} label="Role" value={roleLabel} />
              <DetailCard icon={CheckCircle2} label="Account status" value={isActive ? 'Active' : 'Inactive'} />
            </div>
          </section>

          <section aria-labelledby="role-access-heading">
            <h3 id="role-access-heading" className="eyebrow mb-3">
              Access scope
            </h3>
            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-3">
                <span className="p-1.5 rounded-full bg-white text-blue-700 shadow-sm"><Shield size={15} className="shrink-0" /></span>
                <span>{roleLabel}</span>
              </div>
              <ul className="space-y-2 text-sm text-slate-700">
                {permissions.map(item => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="text-blue-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <p className="text-xs muted pt-3 border-t border-slate-100">
            This profile view is read-only. Contact a Super Administrator if your account details need changes.
          </p>
        </div>
      </div>
    </div>
  );
}
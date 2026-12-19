import { Wallet, ShieldCheck, Zap, RefreshCw } from 'lucide-react';

const HIGHLIGHTS = [
  {
    icon: ShieldCheck,
    title: 'Stateless JWT Security',
    description: 'Every wallet operation is protected by authenticated Bearer tokens.',
  },
  {
    icon: Zap,
    title: 'Atomic Transfers',
    description: 'Debit, credit, and ledger entries commit together inside one transaction.',
  },
  {
    icon: RefreshCw,
    title: 'Idempotent Retries',
    description: 'Client-generated reference IDs prevent duplicate transfers on network retries.',
  },
];

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-12">
      {/* Left branding panel (desktop) */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-navy-900 p-10 text-white lg:col-span-5 lg:flex">
        {/* Subtle emerald ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-brand-600/15 blur-3xl"
        />

        <div className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <Wallet className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">
              Pay<span className="text-brand-400">Dost</span>
            </p>
            <p className="text-xs text-navy-300">Peer-to-Peer Digital Wallet</p>
          </div>
        </div>

        <div className="relative space-y-6">
          <div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight">
              Simple, secure money transfers built for speed.
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-navy-200">
              Send money instantly to any registered PayDost user and track every transaction
              with complete clarity.
            </p>
          </div>

          <div className="space-y-4">
            {HIGHLIGHTS.map(({ icon: Icon, title: itemTitle, description }) => (
              <div key={itemTitle} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-brand-400">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{itemTitle}</p>
                  <p className="text-xs leading-relaxed text-navy-300">{description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-navy-400">
          PayDost · Spring Boot, JWT, MySQL &amp; Redis
        </p>
      </div>

      {/* Right form panel */}
      <div className="flex flex-col items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:col-span-7">
        {/* Mobile brand mark */}
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white">
            <Wallet className="h-5 w-5" />
          </div>
          <span className="text-xl font-bold text-navy-900">
            Pay<span className="text-brand-600">Dost</span>
          </span>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-card sm:p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight text-navy-900">{title}</h2>
            {subtitle && <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>}
          </div>

          {children}

          {footer && <div className="mt-6 border-t border-slate-100 pt-5">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

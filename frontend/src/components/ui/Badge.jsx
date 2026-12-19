const VARIANT_CLASSES = {
  success: 'bg-brand-50 text-brand-700 ring-brand-200',
  failed: 'bg-red-50 text-red-700 ring-red-200',
  incoming: 'bg-brand-50 text-brand-700 ring-brand-200',
  outgoing: 'bg-navy-50 text-navy-700 ring-navy-200',
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
};

export default function Badge({ variant = 'neutral', children, className = '' }) {
  const style = VARIANT_CLASSES[variant] || VARIANT_CLASSES.neutral;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style} ${className}`}
    >
      {children}
    </span>
  );
}

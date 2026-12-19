export default function Input({
  id,
  label,
  error,
  hint,
  icon: Icon,
  prefix,
  className = '',
  ...props
}) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-navy-800">
          {label}
        </label>
      )}

      <div className="relative">
        {Icon && (
          <Icon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        )}
        {prefix && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-navy-700">
            {prefix}
          </span>
        )}
        <input
          id={id}
          className={`w-full rounded-xl border bg-white py-2.5 pr-4 text-sm text-navy-900 placeholder:text-slate-400 transition-colors focus-ring ${
            Icon ? 'pl-10' : prefix ? 'pl-8' : 'pl-3.5'
          } ${
            error
              ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
              : 'border-slate-300 hover:border-slate-400 focus:border-brand-500'
          } ${className}`}
          {...props}
        />
      </div>

      {error && <p className="text-xs font-medium text-red-600">{error}</p>}
      {!error && hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

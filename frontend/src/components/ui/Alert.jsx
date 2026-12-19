import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

const STYLES = {
  success: {
    container: 'bg-brand-50 border-brand-200 text-brand-900',
    icon: CheckCircle2,
    iconColor: 'text-brand-600',
  },
  error: {
    container: 'bg-red-50 border-red-200 text-red-900',
    icon: AlertCircle,
    iconColor: 'text-red-600',
  },
  info: {
    container: 'bg-navy-50 border-navy-200 text-navy-800',
    icon: Info,
    iconColor: 'text-navy-600',
  },
};

export default function Alert({ variant = 'info', title, children, className = '' }) {
  const config = STYLES[variant] || STYLES.info;
  const Icon = config.icon;

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex gap-3 rounded-xl border p-4 text-sm ${config.container} ${className}`}
    >
      <Icon className={`h-5 w-5 shrink-0 mt-0.5 ${config.iconColor}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div className="leading-relaxed opacity-90">{children}</div>
      </div>
    </div>
  );
}

import { AlertCircle, AlertTriangle, CheckCircle2, Info } from "lucide-react";

// Kotak pemberitahuan di dalam halaman (pengganti alert() bawaan browser). Galat memakai
// role="alert" supaya langsung dibacakan pembaca layar; sisanya role="status".

type Variant = "error" | "warning" | "success" | "info";

const STYLE: Record<Variant, { box: string; icon: string; Icon: typeof Info }> = {
  error: { box: "border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-100", icon: "text-rose-600 dark:text-rose-400", Icon: AlertCircle },
  warning: { box: "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/25 dark:bg-amber-500/10 dark:text-amber-100", icon: "text-amber-600 dark:text-amber-400", Icon: AlertTriangle },
  success: { box: "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/25 dark:bg-emerald-500/10 dark:text-emerald-100", icon: "text-emerald-600 dark:text-emerald-400", Icon: CheckCircle2 },
  info: { box: "border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-500/25 dark:bg-sky-500/10 dark:text-sky-100", icon: "text-sky-600 dark:text-sky-400", Icon: Info },
};

export function Alert({ variant = "info", title, children, className = "" }: { variant?: Variant; title?: string; children?: React.ReactNode; className?: string }) {
  const { box, icon, Icon } = STYLE[variant];
  return (
    <div role={variant === "error" ? "alert" : "status"} className={`animate-pop flex items-start gap-3 rounded-2xl border p-4 text-sm leading-relaxed ${box} ${className}`}>
      <Icon size={19} className={`mt-0.5 shrink-0 ${icon}`} aria-hidden />
      <div className="min-w-0 flex-1">
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={title ? "mt-1 opacity-90" : ""}>{children}</div>}
      </div>
    </div>
  );
}

export function Card({ title, icon, children, className = "" }: { title?: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-slate-200 bg-white p-4 shadow-soft ${className}`}>
      {(title || icon) && (
        <div className="mb-3 flex items-center gap-2">
          {icon && <span className="text-slate-500">{icon}</span>}
          {title && <h3 className="text-sm font-semibold text-slate-800">{title}</h3>}
        </div>
      )}
      {children}
    </div>
  );
}

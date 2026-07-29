export default function StatCard({ icon: Icon, label, value, color = '#0572CE', subtitle, loading }) {
  return (
    <div className="apex-card-stat h-full">
      <div className="stat-accent" style={{ backgroundColor: color }} />
      <div className="flex items-start justify-between pl-3">
        <div className="flex-1 min-w-0">
          <p className="text-[10px] text-oracle-muted uppercase tracking-wider font-semibold mb-1">{label}</p>
          <p className="text-lg font-bold text-oracle-text font-mono truncate">
            {loading ? (
              <span className="inline-block w-16 h-5 bg-oracle-lightgray animate-pulse" />
            ) : (
              value ?? '—'
            )}
          </p>
          {subtitle && <p className="text-[10px] text-oracle-muted mt-0.5">{subtitle}</p>}
        </div>
        {Icon && (
          <div className="flex-shrink-0 p-2 ml-2" style={{ backgroundColor: `${color}12` }}>
            <Icon size={18} style={{ color }} />
          </div>
        )}
      </div>
    </div>
  )
}

export default function StatCard({ label, value, accent = "mint", icon: Icon }) {
  return (
    <div className={`stat-card stat-card--${accent}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      {Icon && (
        <div className="stat-card__icon">
          <Icon size={36} />
        </div>
      )}
    </div>
  );
}

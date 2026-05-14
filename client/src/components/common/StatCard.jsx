import useCountUp from "../../hooks/useCountUp.js";

export default function StatCard({ label, value, accent = "mint", icon: Icon }) {
  const isCurrency = typeof value === "string" && value.startsWith("$");

  const rawNum =
    typeof value === "number"
      ? value
      : isCurrency
      ? parseFloat(value.replace(/[$,]/g, ""))
      : typeof value === "string" && !isNaN(parseFloat(value))
      ? parseFloat(value)
      : null;

  const animated = useCountUp(rawNum ?? 0);

  const displayValue =
    rawNum !== null && !isNaN(rawNum)
      ? isCurrency
        ? "$" + animated.toLocaleString()
        : animated.toLocaleString()
      : value;

  return (
    <div className={`stat-card stat-card--${accent}`}>
      <span>{label}</span>
      <strong>{displayValue}</strong>
      {Icon && (
        <div className="stat-card__icon">
          <Icon size={36} />
        </div>
      )}
    </div>
  );
}

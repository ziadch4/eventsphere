export function SkeletonBox({ width = "100%", height = "1rem", radius = "8px", className = "" }) {
  return (
    <div
      className={`skeleton ${className}`}
      style={{ width, height, borderRadius: radius }}
    />
  );
}

export function SkeletonEventCard() {
  return (
    <div className="event-card skeleton-card">
      <div className="skeleton" style={{ height: "255px", borderRadius: "28px 28px 0 0" }} />
      <div className="event-card__body">
        <div className="skeleton-lines">
          <SkeletonBox height="0.68rem" radius="4px" width="25%" />
          <SkeletonBox height="1.35rem" radius="6px" width="88%" />
          <SkeletonBox height="0.82rem" radius="4px" width="70%" />
        </div>
        <div className="skeleton-lines" style={{ gap: "0.4rem" }}>
          <SkeletonBox height="0.78rem" radius="4px" width="65%" />
          <SkeletonBox height="0.78rem" radius="4px" width="55%" />
          <SkeletonBox height="0.78rem" radius="4px" width="48%" />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid rgba(15,23,42,0.06)", paddingTop: "0.5rem" }}>
          <div>
            <SkeletonBox height="1.15rem" radius="4px" width="80px" />
            <SkeletonBox height="0.65rem" radius="4px" width="55px" className="skeleton-mt" />
          </div>
          <SkeletonBox height="2.2rem" radius="999px" width="96px" />
        </div>
      </div>
    </div>
  );
}

export function SkeletonEventGrid({ count = 4 }) {
  return (
    <div className="event-grid">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonEventCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonDashboardStats() {
  return (
    <div className="stats-grid">
      {[1, 2, 3, 4].map((i) => (
        <div key={i} className="stat-card stat-card--mint" style={{ opacity: 0.45 }}>
          <SkeletonBox height="0.78rem" radius="4px" width="55%" style={{ background: "rgba(255,255,255,0.3)" }} />
          <SkeletonBox height="2rem" radius="4px" width="38%" style={{ background: "rgba(255,255,255,0.3)" }} className="skeleton-mt" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonTableRows({ rows = 5, cols = 5 }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((_, j) => (
            <td key={j}>
              <SkeletonBox height="0.88rem" radius="4px" width={j === 0 ? "80%" : "60%"} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

export function SkeletonList({ rows = 4 }) {
  return (
    <div className="stack-sm">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="dashboard-list-row">
          <div style={{ flex: 1 }}>
            <SkeletonBox height="0.95rem" radius="4px" width="65%" />
            <SkeletonBox height="0.7rem" radius="4px" width="42%" className="skeleton-mt" />
          </div>
          <div style={{ textAlign: "right" }}>
            <SkeletonBox height="0.9rem" radius="4px" width="60px" />
          </div>
        </div>
      ))}
    </div>
  );
}

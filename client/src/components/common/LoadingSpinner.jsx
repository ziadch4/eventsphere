export default function LoadingSpinner({ label = "Loading..." }) {
  return (
    <div className="loading-spinner-wrap">
      <div className="loading-ring">
        <div />
        <div />
        <div />
        <div />
      </div>
      {label && <p className="loading-label">{label}</p>}
    </div>
  );
}

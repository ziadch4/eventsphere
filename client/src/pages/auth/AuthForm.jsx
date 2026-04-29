export default function AuthForm({
  form,
  setForm,
  onSubmit,
  submitLabel,
  extraFields = false,
  error,
  loading = false,
}) {
  return (
    <form className="panel auth-form" onSubmit={onSubmit}>
      <h1>{submitLabel}</h1>
      <div className="form-grid">
        {extraFields && (
          <>
            <input
              placeholder="First name"
              value={form.firstName}
              onChange={(event) => setForm((current) => ({ ...current, firstName: event.target.value }))}
            />
            <input
              placeholder="Last name"
              value={form.lastName}
              onChange={(event) => setForm((current) => ({ ...current, lastName: event.target.value }))}
            />
            <input
              placeholder="Phone number"
              value={form.phoneNumber}
              onChange={(event) => setForm((current) => ({ ...current, phoneNumber: event.target.value }))}
            />
          </>
        )}
        <input
          type="email"
          placeholder="Email address"
          value={form.email}
          onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
        />
        <input
          type="password"
          placeholder="Password"
          value={form.password}
          onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
        />
      </div>
      {error && <p className="error-text">{error}</p>}
      <button className="button" disabled={loading} type="submit">
        {loading ? "Please wait..." : submitLabel}
      </button>
    </form>
  );
}

import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../api/client";

export default function ManageTicketTypesPage() {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ typeName: "", price: "", quota: "" });

  const load = async () => {
    const { data } = await api.get(`/events/${eventId}/ticket-types`);
    setItems(data);
  };

  useEffect(() => {
    load();
  }, [eventId]);

  const submit = async (event) => {
    event.preventDefault();
    await api.post(`/events/${eventId}/ticket-types`, form);
    setForm({ typeName: "", price: "", quota: "" });
    load();
  };

  const remove = async (id) => {
    await api.delete(`/ticket-types/${id}`);
    load();
  };

  return (
    <section className="stack">
      <h1>Manage Ticket Types</h1>
      <form className="panel form-grid" onSubmit={submit}>
        <input
          placeholder="Type name"
          value={form.typeName}
          onChange={(event) => setForm((current) => ({ ...current, typeName: event.target.value }))}
        />
        <input
          type="number"
          placeholder="Price"
          value={form.price}
          onChange={(event) => setForm((current) => ({ ...current, price: event.target.value }))}
        />
        <input
          type="number"
          placeholder="Quota"
          value={form.quota}
          onChange={(event) => setForm((current) => ({ ...current, quota: event.target.value }))}
        />
        <button className="button" type="submit">
          Add Ticket Type
        </button>
      </form>
      <div className="table-wrap panel">
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Price</th>
              <th>Quota</th>
              <th>Sold</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                <td>{item.typeName}</td>
                <td>${item.price}</td>
                <td>{item.quota}</td>
                <td>{item.soldCount}</td>
                <td>
                  <button className="button button--ghost" onClick={() => remove(item._id)}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

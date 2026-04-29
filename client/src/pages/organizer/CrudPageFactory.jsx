import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../../api/client";

export default function CrudPageFactory({
  title,
  endpoint,
  columns,
  formFields,
  mapCreatePayload = (form) => form,
}) {
  const { eventId } = useParams();
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(
    formFields.reduce((accumulator, field) => ({ ...accumulator, [field.name]: field.defaultValue || "" }), {})
  );

  const load = async () => {
    const { data } = await api.get(endpoint(eventId));
    setItems(data);
  };

  useEffect(() => {
    load();
  }, [eventId]);

  const submit = async (event) => {
    event.preventDefault();
    await api.post(endpoint(eventId), mapCreatePayload(form));
    setForm(
      formFields.reduce(
        (accumulator, field) => ({ ...accumulator, [field.name]: field.defaultValue || "" }),
        {}
      )
    );
    load();
  };

  const remove = async (id) => {
    await api.delete(columns.deleteEndpoint(id));
    load();
  };

  return (
    <section className="stack">
      <h1>{title}</h1>
      <form className="panel form-grid" onSubmit={submit}>
        {formFields.map((field) =>
          field.type === "textarea" ? (
            <textarea
              key={field.name}
              rows="3"
              placeholder={field.label}
              value={form[field.name]}
              onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
            />
          ) : (
            <input
              key={field.name}
              type={field.type || "text"}
              placeholder={field.label}
              value={form[field.name]}
              onChange={(event) => setForm((current) => ({ ...current, [field.name]: event.target.value }))}
            />
          )
        )}
        <button className="button" type="submit">
          Add
        </button>
      </form>
      <div className="table-wrap panel">
        <table>
          <thead>
            <tr>
              {columns.headers.map((header) => (
                <th key={header}>{header}</th>
              ))}
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item._id}>
                {columns.render(item).map((cell, index) => (
                  <td key={`${item._id}-${index}`}>{cell}</td>
                ))}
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

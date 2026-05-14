import CrudPageFactory from "./CrudPageFactory.jsx";

export default function ManageSchedulePage() {
  return (
    <CrudPageFactory
      title="Schedule"
      description="Build a timed agenda for your event activities."
      endpoint={(eventId) => `/events/${eventId}/schedule`}
      columns={{
        headers: ["Title", "Description", "Start", "End"],
        render: (item) => [
          item.title,
          item.description,
          new Date(item.startTime).toLocaleString(),
          new Date(item.endTime).toLocaleString(),
        ],
        deleteEndpoint: (id) => `/schedule/${id}`,
      }}
      formFields={[
        { name: "title", label: "Activity title" },
        { name: "description", label: "Description", type: "textarea" },
        { name: "startTime", label: "Start time", type: "datetime-local" },
        { name: "endTime", label: "End time", type: "datetime-local" },
      ]}
    />
  );
}

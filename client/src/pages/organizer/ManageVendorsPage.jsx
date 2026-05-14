import CrudPageFactory from "./CrudPageFactory.jsx";

export default function ManageVendorsPage() {
  return (
    <CrudPageFactory
      title="Vendors"
      description="Add and manage vendors providing services at this event."
      endpoint={(eventId) => `/events/${eventId}/vendors`}
      columns={{
        headers: ["Vendor", "Service", "Contact", "Status"],
        render: (item) => [item.vendorName, item.serviceProvided, item.contactInfo, item.status],
        deleteEndpoint: (id) => `/vendors/${id}`,
      }}
      formFields={[
        { name: "vendorName", label: "Vendor name" },
        { name: "serviceProvided", label: "Service provided" },
        { name: "contactInfo", label: "Contact info" },
        { name: "status", label: "Status", defaultValue: "pending" },
      ]}
    />
  );
}

const fallbackSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1400" height="900" viewBox="0 0 1400 900">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#0d9488"/>
      <stop offset="45%" stop-color="#0f766e"/>
      <stop offset="100%" stop-color="#f97316"/>
    </linearGradient>
    <radialGradient id="glow1" cx="80%" cy="20%" r="50%">
      <stop offset="0%" stop-color="rgba(255,255,255,0.18)"/>
      <stop offset="100%" stop-color="rgba(255,255,255,0)"/>
    </radialGradient>
    <radialGradient id="glow2" cx="10%" cy="85%" r="45%">
      <stop offset="0%" stop-color="rgba(249,115,22,0.35)"/>
      <stop offset="100%" stop-color="rgba(249,115,22,0)"/>
    </radialGradient>
    <filter id="blur1" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="35"/>
    </filter>
    <pattern id="dots" width="40" height="40" patternUnits="userSpaceOnUse">
      <circle cx="20" cy="20" r="1.5" fill="rgba(255,255,255,0.12)"/>
    </pattern>
  </defs>
  <rect width="1400" height="900" fill="url(#bg)"/>
  <rect width="1400" height="900" fill="url(#glow1)"/>
  <rect width="1400" height="900" fill="url(#glow2)"/>
  <rect width="1400" height="900" fill="url(#dots)"/>
  <circle cx="1180" cy="160" r="260" fill="rgba(255,255,255,0.07)" filter="url(#blur1)"/>
  <circle cx="180" cy="780" r="300" fill="rgba(249,115,22,0.15)" filter="url(#blur1)"/>
  <circle cx="1180" cy="160" r="200" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="1.5"/>
  <circle cx="1180" cy="160" r="130" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1"/>
  <circle cx="200" cy="750" r="160" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="1.5"/>
  <rect x="70" y="280" width="6" height="200" rx="3" fill="rgba(255,255,255,0.3)"/>
  <text x="100" y="390" font-size="80" font-weight="900" font-family="Arial Black, sans-serif" fill="rgba(255,255,255,0.95)" letter-spacing="-3">EventSphere</text>
  <text x="100" y="445" font-size="26" font-family="Arial, sans-serif" fill="rgba(255,255,255,0.65)" letter-spacing="6">EVENT PLATFORM</text>
  <rect x="0" y="750" width="1400" height="150" fill="rgba(0,0,0,0.22)"/>
  <text x="100" y="832" font-size="22" font-family="Arial, sans-serif" fill="rgba(255,255,255,0.6)" letter-spacing="1">Event image unavailable — EventSphere</text>
</svg>`;

export const fallbackEventImage = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(fallbackSvg)}`;

const categoryImages = {
  Technology:     "https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=1400&q=80",
  Workshop:       "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1400&q=80",
  Conference:     "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1400&q=80",
  Music:          "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1400&q=80",
  Sports:         "https://images.unsplash.com/photo-1546519638-68e109498ffc?auto=format&fit=crop&w=1400&q=80",
  Career:         "https://images.unsplash.com/photo-1521737604893-d14cc237f11d?auto=format&fit=crop&w=1400&q=80",
  University:     "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&w=1400&q=80",
  "Food Festival":"https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1400&q=80",
  "Art Exhibition":"https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1400&q=80",
  Networking:     "https://images.unsplash.com/photo-1515169067868-5387ec356754?auto=format&fit=crop&w=1400&q=80",
  Charity:        "https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1400&q=80",
  Business:       "https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=1400&q=80",
};

export const getEventImage = (event) =>
  event.imageUrl ||
  categoryImages[event.categoryId?.categoryName] ||
  fallbackEventImage;

export const formatEventDate = (value, options) =>
  new Date(value).toLocaleString([], {
    dateStyle: "medium",
    timeStyle: "short",
    ...options,
  });

export const formatCurrency = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value || 0);

export const getPriceLabel = (event) => {
  const minPrice = event.ticketSummary?.minPrice ?? 0;
  const maxPrice = event.ticketSummary?.maxPrice ?? minPrice;

  if (minPrice === 0 && maxPrice === 0) {
    return "Free";
  }

  if (minPrice === maxPrice) {
    return formatCurrency(minPrice);
  }

  return `${formatCurrency(minPrice)} – ${formatCurrency(maxPrice)}`;
};

import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle,
  QrCode,
  Search,
  Shield,
  Sparkles,
  Ticket,
  Users,
  Zap,
} from "lucide-react";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import { SkeletonEventGrid } from "../../components/common/Skeleton.jsx";
import useFavorites from "../../hooks/useFavorites.js";

const categoryHighlights = [
  {
    title: "Tech & Innovation",
    description: "Hackathons, AI briefings, startup demos, design workshops, and product masterclasses.",
    icon: Zap,
    color: "#0d9488",
    bg: "linear-gradient(135deg, rgba(13,148,136,0.1), rgba(13,148,136,0.04))",
  },
  {
    title: "Music & Culture",
    description: "Open-air festivals, rooftop jazz sessions, gallery openings, and community mixers.",
    icon: Sparkles,
    color: "#8b5cf6",
    bg: "linear-gradient(135deg, rgba(139,92,246,0.1), rgba(139,92,246,0.04))",
  },
  {
    title: "Career & Campus",
    description: "Career fairs, robotics challenges, graduation celebrations, and student networking.",
    icon: Users,
    color: "#3b82f6",
    bg: "linear-gradient(135deg, rgba(59,130,246,0.1), rgba(59,130,246,0.04))",
  },
];

const howItWorksSteps = [
  {
    icon: Search,
    title: "Discover Events",
    description:
      "Browse hundreds of events by category, date, location, or keyword. Filter by price, availability, and more.",
    iconBg: "linear-gradient(135deg, #0d9488, #0f766e)",
    iconShadow: "0 8px 22px rgba(13,148,136,0.35)",
  },
  {
    icon: Ticket,
    title: "Book Your Ticket",
    description:
      "Select your ticket type, complete your booking in seconds, and get an instant confirmation with a unique QR code.",
    iconBg: "linear-gradient(135deg, #f97316, #ea580c)",
    iconShadow: "0 8px 22px rgba(249,115,22,0.35)",
  },
  {
    icon: QrCode,
    title: "Check In Seamlessly",
    description:
      "Present your QR code at the door. Hosts scan instantly for a fast, paperless, and stress-free entry experience.",
    iconBg: "linear-gradient(135deg, #3b82f6, #2563eb)",
    iconShadow: "0 8px 22px rgba(59,130,246,0.35)",
  },
];

const platformFeatures = [
  {
    icon: Ticket,
    title: "For Attendees",
    description:
      "Discover events, buy tickets, get QR codes, track your bookings, and breeze through entry — all from your pocket.",
    accent: "var(--brand)",
    bg: "linear-gradient(135deg, #0d9488, #0f766e)",
  },
  {
    icon: BarChart3,
    title: "For Organizations",
    description:
      "Create events, manage ticket types, assign hosts, track live attendance, analyse revenue, and grow your audience.",
    accent: "var(--accent)",
    bg: "linear-gradient(135deg, #f97316, #ea580c)",
  },
  {
    icon: Shield,
    title: "For Hosts",
    description:
      "Scan attendee QR codes at the door with a fast, reliable check-in interface built for the venue environment.",
    accent: "var(--blue)",
    bg: "linear-gradient(135deg, #3b82f6, #2563eb)",
  },
];

const whyChoose = [
  { icon: CheckCircle, text: "Real-time ticket availability" },
  { icon: QrCode, text: "Instant QR code generation" },
  { icon: BarChart3, text: "Live attendance analytics" },
  { icon: Shield, text: "Secure admin approval flow" },
  { icon: CalendarDays, text: "Calendar & reminder support" },
  { icon: Users, text: "Multi-role platform — all in one" },
];

export default function LandingPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { favoriteIds, toggleFavorite } = useFavorites();

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await api.get("/events");
        setEvents(data);
      } catch (requestError) {
        setError(requestError.response?.data?.message || "Unable to load events.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const featuredEvents = useMemo(() => events.filter((e) => e.featured).slice(0, 3), [events]);
  const upcomingEvents = useMemo(
    () => events.filter((e) => e.status === "upcoming").slice(0, 4),
    [events]
  );
  const totalTicketsSold = useMemo(
    () => events.reduce((sum, e) => sum + (e.ticketSummary?.soldCount ?? 0), 0),
    [events]
  );
  const upcomingCount = events.filter((e) => e.status === "upcoming").length;
  const totalOrgs = useMemo(
    () => new Set(events.map((e) => e.organizerId?._id).filter(Boolean)).size,
    [events]
  );

  return (
    <section className="stack landing-shell">

      {/* ── Hero ──────────────────────────────────────── */}
      <div className="landing-hero">
        <div className="landing-hero__bg" aria-hidden="true">
          <div className="landing-hero__blob landing-hero__blob--1" />
          <div className="landing-hero__blob landing-hero__blob--2" />
          <div className="landing-hero__blob landing-hero__blob--3" />
        </div>

        <div className="landing-hero__content">
          <div className="landing-hero__text">
            <span className="eyebrow landing-eyebrow">Event discovery &amp; management</span>
            <h1 className="landing-h1">
              Find your next<br />
              <span className="landing-h1__accent">unforgettable</span> event.
            </h1>
            <p className="landing-hero__sub">
              EventSphere connects attendees with experiences that matter, and gives organizers
              everything they need — from ticketing and QR check-in to live analytics.
            </p>
            <div className="landing-hero__actions">
              <Link className="button landing-cta" to="/events">
                <Sparkles size={17} />
                Browse Events
              </Link>
              <Link className="button button--ghost landing-cta-ghost" to="/register-organization">
                Register Organization
              </Link>
            </div>
          </div>

          <div className="landing-hero__visual">
            <div className="ticket-mockup">
              <div className="ticket-mockup__shine" />
              <div className="ticket-mockup__header">
                <span className="ticket-mockup__dot" />
                EventSphere Ticket
              </div>
              <div className="ticket-mockup__event">
                <span className="ticket-mockup__category">Technology</span>
                <h3>Future Builders Hack Night</h3>
                <p>Beirut Digital District · Apr 29, 2026</p>
              </div>
              <div className="ticket-mockup__divider" />
              <div className="ticket-mockup__footer">
                <div className="ticket-mockup__meta">
                  <div className="ticket-mockup__detail">
                    <span className="ticket-mockup__label">Ticket Type</span>
                    <span className="ticket-mockup__value">Builder Pass</span>
                  </div>
                  <div className="ticket-mockup__detail">
                    <span className="ticket-mockup__label">Status</span>
                    <span className="ticket-mockup__value" style={{ color: "var(--brand-dark)" }}>Confirmed ✓</span>
                  </div>
                </div>
                <div className="ticket-mockup__qr">
                  <QrCode size={38} />
                </div>
              </div>
            </div>
            <div className="hero-feature-chips">
              <div className="hero-feature-chip hero-feature-chip--brand">
                <CheckCircle size={14} />
                <span>Instant Booking</span>
              </div>
              <div className="hero-feature-chip hero-feature-chip--accent">
                <QrCode size={14} />
                <span>QR Check-in</span>
              </div>
              <div className="hero-feature-chip hero-feature-chip--blue">
                <BarChart3 size={14} />
                <span>Live Analytics</span>
              </div>
              <div className="hero-feature-chip hero-feature-chip--purple">
                <Shield size={14} />
                <span>Verified Orgs</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Platform features ribbon ──────────────────── */}
      <div className="platform-pills-ribbon">
        <span className="platform-pill platform-pill--teal"><QrCode size={13} />Secure QR Entry</span>
        <span className="platform-pill platform-pill--green"><CheckCircle size={13} />Admin Approval Flow</span>
        <span className="platform-pill platform-pill--orange"><Bell size={13} />Email Notifications</span>
        <span className="platform-pill platform-pill--blue"><BarChart3 size={13} />Event Analytics</span>
        <span className="platform-pill platform-pill--teal"><Users size={13} />Role-Based Access</span>
        <span className="platform-pill platform-pill--purple"><Building2 size={13} />Organization Tools</span>
        <span className="platform-pill platform-pill--green"><CalendarDays size={13} />Live Check-in</span>
        <span className="platform-pill platform-pill--orange"><Shield size={13} />Verified Organizations</span>
      </div>

      {/* ── Featured Events ─────────────────────────── */}
      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Featured Events</h2>
            <p>Handpicked experiences available for booking right now.</p>
          </div>
          <Link className="button button--ghost" to="/events">Explore All</Link>
        </div>
        {loading ? (
          <SkeletonEventGrid count={3} />
        ) : error ? (
          <div className="panel landing-error-state">
            <h3>Couldn&apos;t load events</h3>
            <p>{error}</p>
            <Link className="button button--ghost button--sm" to="/events">Try Events Page</Link>
          </div>
        ) : featuredEvents.length > 0 ? (
          <div className="event-grid">
            {featuredEvents.map((event) => (
              <EventCard
                event={event}
                isFavorite={favoriteIds.has(event._id)}
                key={event._id}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="panel landing-error-state">
            <Sparkles size={36} />
            <p>No featured events yet. Check back soon.</p>
          </div>
        )}
      </section>

      {/* ── How it works ────────────────────────────── */}
      <div className="section-dark">
        <div className="section-heading">
          <div>
            <h2>How EventSphere Works</h2>
            <p>From discovery to check-in, everything is designed to be seamless.</p>
          </div>
        </div>
        <div className="how-it-works-grid">
          {howItWorksSteps.map((step, i) => {
            const Icon = step.icon;
            return (
              <div className="how-it-works-card" key={step.title}>
                <span className="how-it-works-card__num">{String(i + 1).padStart(2, "0")}</span>
                <div
                  className="how-it-works-card__icon"
                  style={{ background: step.iconBg, boxShadow: step.iconShadow }}
                >
                  <Icon size={26} />
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Category highlights ─────────────────────── */}
      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Explore by Category</h2>
            <p>From intimate workshops to large-scale festivals.</p>
          </div>
        </div>
        <div className="category-grid">
          {categoryHighlights.map((cat) => {
            const Icon = cat.icon;
            return (
              <article
                className="panel category-card category-card--enhanced"
                key={cat.title}
                style={{ background: cat.bg }}
              >
                <div
                  className="category-card__icon"
                  style={{
                    color: cat.color,
                    background: `${cat.color}18`,
                  }}
                >
                  <Icon size={26} />
                </div>
                <h3>{cat.title}</h3>
                <p>{cat.description}</p>
                <Link className="button button--ghost button--sm" to="/events">
                  Browse →
                </Link>
              </article>
            );
          })}
        </div>
      </section>

      {/* ── Platform benefits ───────────────────────── */}
      <section className="landing-features panel">
        <div className="landing-features__header">
          <span className="pill">Built for everyone</span>
          <h2>One platform. Three powerful roles.</h2>
          <p>Whether you&apos;re attending, organizing, or hosting — EventSphere has you covered.</p>
        </div>
        <div className="landing-features__grid">
          {platformFeatures.map((feat) => {
            const Icon = feat.icon;
            return (
              <div key={feat.title} className="feature-item">
                <div
                  className="feature-item__icon"
                  style={{ background: feat.bg }}
                >
                  <Icon size={22} />
                </div>
                <h3>{feat.title}</h3>
                <p>{feat.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Upcoming Events ─────────────────────────── */}
      <section className="stack">
        <div className="section-heading">
          <div>
            <h2>Upcoming Events</h2>
            <p>Reserve your spot before tickets run out.</p>
          </div>
          <Link className="button button--ghost" to="/events?status=upcoming">View All</Link>
        </div>
        {loading ? (
          <SkeletonEventGrid count={4} />
        ) : upcomingEvents.length > 0 ? (
          <div className="event-grid">
            {upcomingEvents.map((event) => (
              <EventCard
                event={event}
                isFavorite={favoriteIds.has(event._id)}
                key={event._id}
                onToggleFavorite={toggleFavorite}
                variant="compact"
              />
            ))}
          </div>
        ) : (
          <div className="panel landing-error-state">
            <CalendarDays size={36} />
            <p>No upcoming events right now. Check back soon.</p>
          </div>
        )}
      </section>

      {/* ── Why choose EventSphere ───────────────────── */}
      <section className="panel" style={{
        background: "linear-gradient(135deg, rgba(13,148,136,0.06), rgba(59,130,246,0.04))",
        borderColor: "rgba(13,148,136,0.12)",
      }}>
        <div style={{ display: "grid", gap: "1.5rem" }}>
          <div>
            <span className="pill">Platform highlights</span>
            <h2 style={{ margin: "0.5rem 0 0.25rem", fontFamily: "Sora, sans-serif", letterSpacing: "-0.04em" }}>
              Why EventSphere?
            </h2>
            <p style={{ color: "var(--muted)", margin: 0 }}>
              Everything you need for a complete event experience, in one place.
            </p>
          </div>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
            gap: "1rem",
          }}>
            {whyChoose.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.text}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "0.75rem",
                    padding: "0.9rem 1rem",
                    borderRadius: "16px",
                    background: "rgba(255,255,255,0.65)",
                    border: "1px solid rgba(255,255,255,0.7)",
                    fontWeight: 700,
                    fontSize: "0.875rem",
                  }}
                >
                  <Icon size={18} style={{ color: "var(--brand)", flexShrink: 0 }} />
                  {item.text}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Final CTA ───────────────────────────────── */}
      <div className="final-cta">
        <div className="final-cta__bg">
          <div className="final-cta__blob final-cta__blob--1" />
          <div className="final-cta__blob final-cta__blob--2" />
        </div>
        <div className="final-cta__content">
          <span className="pill final-cta__eyebrow">Get Started Today</span>
          <h2>Ready to discover your next unforgettable experience?</h2>
          <p>Join attendees finding events they love — or register your organization and start creating experiences that matter.</p>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", justifyContent: "center" }}>
            <Link className="button" to="/events">Browse Events</Link>
            <Link className="button button--ghost" to="/register-organization">Register Organization</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

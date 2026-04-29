import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Star } from "lucide-react";
import api from "../../api/client";
import EventCard from "../../components/common/EventCard.jsx";
import { SkeletonEventGrid } from "../../components/common/Skeleton.jsx";
import useFavorites from "../../hooks/useFavorites.js";

const PAGE_SIZE = 12;

const sortOptions = {
  date: (a, b) => new Date(a.eventDate) - new Date(b.eventDate),
  newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
  price: (a, b) => (a.ticketSummary?.minPrice ?? 0) - (b.ticketSummary?.minPrice ?? 0),
  popularity: (a, b) => (b.ticketSummary?.soldCount ?? 0) - (a.ticketSummary?.soldCount ?? 0),
};

export default function EventsPage({ title = "Discover Events" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [page, setPage] = useState(1);
  const hasActiveFilters = Boolean(
    (searchParams.get("keyword") || "").trim() ||
      searchParams.get("category") ||
      (searchParams.get("location") || "").trim() ||
      searchParams.get("date") ||
      searchParams.get("priceType") ||
      searchParams.get("availability")
  );
  const [filters, setFilters] = useState({
    keyword: searchParams.get("keyword") || "",
    category: searchParams.get("category") || "",
    location: searchParams.get("location") || "",
    date: searchParams.get("date") || "",
    priceType: searchParams.get("priceType") || "",
    availability: searchParams.get("availability") || "",
    sort: searchParams.get("sort") || "date",
  });

  const loadData = async (activeFilters = filters) => {
    setLoading(true);
    setError("");
    try {
      const hasFilters = Boolean(
        activeFilters.keyword?.trim() ||
          activeFilters.category ||
          activeFilters.location?.trim() ||
          activeFilters.date
      );
      const endpoint = hasFilters ? "/events/search" : "/events";
      const [eventsResponse, categoriesResponse] = await Promise.all([
        hasFilters
          ? api.get(endpoint, {
              params: {
                keyword: activeFilters.keyword,
                category: activeFilters.category,
                location: activeFilters.location,
                date: activeFilters.date,
              },
            })
          : api.get(endpoint),
        api.get("/categories"),
      ]);
      console.debug("[EventsPage] fetched events", {
        endpoint,
        count: eventsResponse.data.length,
        filters: activeFilters,
      });
      setEvents(eventsResponse.data);
      setCategories(categoriesResponse.data);
    } catch (requestError) {
      console.error("[EventsPage] failed to fetch events", requestError);
      setEvents([]);
      setError(requestError.response?.data?.message || "Unable to load events.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const nextFilters = {
      keyword: searchParams.get("keyword") || "",
      category: searchParams.get("category") || "",
      location: searchParams.get("location") || "",
      date: searchParams.get("date") || "",
      priceType: searchParams.get("priceType") || "",
      availability: searchParams.get("availability") || "",
      sort: searchParams.get("sort") || "date",
    };
    setFilters(nextFilters);
    setPage(1);
    loadData(nextFilters);
  }, [searchParams]);

  const displayedEvents = useMemo(() => {
    const sorter = sortOptions[filters.sort] || sortOptions.date;
    return [...events]
      .filter((event) => {
        if (filters.priceType === "free" && (event.ticketSummary?.minPrice ?? 0) > 0) return false;
        if (filters.priceType === "paid" && (event.ticketSummary?.maxPrice ?? 0) <= 0) return false;
        if (filters.availability === "available" && (event.ticketSummary?.remaining ?? 0) <= 0) return false;
        return true;
      })
      .sort(sorter);
  }, [events, filters.sort, filters.priceType, filters.availability]);

  const suggestions = useMemo(() => {
    if (!filters.keyword.trim()) return [];
    const keyword = filters.keyword.trim().toLowerCase();
    return events
      .filter((event) => event.eventName.toLowerCase().includes(keyword))
      .slice(0, 4);
  }, [events, filters.keyword]);

  const recentSearches = useMemo(() => {
    const stored = localStorage.getItem("ems_recent_searches");
    return stored ? JSON.parse(stored) : [];
  }, []);

  const featuredEvents = displayedEvents.filter((event) => event.featured).slice(0, 3);
  const recommendedEvents = displayedEvents
    .filter((event) => event.status === "upcoming" && (event.ticketSummary?.soldCount ?? 0) > 40)
    .slice(0, 4);
  const upcomingEvents = displayedEvents.filter((event) => event.status === "upcoming").slice(0, 6);

  const submitFilters = (event) => {
    event.preventDefault();
    if (filters.keyword.trim()) {
      const nextSearches = [
        filters.keyword.trim(),
        ...recentSearches.filter((item) => item !== filters.keyword.trim()),
      ].slice(0, 5);
      localStorage.setItem("ems_recent_searches", JSON.stringify(nextSearches));
    }
    setSearchParams(filters);
  };

  const clearFilters = () => {
    const cleared = {
      keyword: "",
      category: "",
      location: "",
      date: "",
      priceType: "",
      availability: "",
      sort: "date",
    };
    setFilters(cleared);
    setSearchParams(cleared);
    setPage(1);
  };

  const totalPages = Math.ceil(displayedEvents.length / PAGE_SIZE);
  const pagedEvents = displayedEvents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="stack">
      <div className="events-shell panel">
        <div className="events-shell__copy">
          <span className="eyebrow">Browse smarter</span>
          <h1>{title}</h1>
          <p>
            Explore curated experiences across workshops, conferences, music, career events,
            sports, art, university life, and more.
          </p>
        </div>
        <div className="events-shell__stats">
          <div>
            <strong>{events.length}</strong>
            <span>Matching events</span>
          </div>
          <div>
            <strong>{categories.length}</strong>
            <span>Categories</span>
          </div>
          <div>
            <strong>{recommendedEvents.length}</strong>
            <span>Recommended picks</span>
          </div>
        </div>
      </div>

      <form className="panel filter-grid filter-grid--enhanced" onSubmit={submitFilters}>
        <label className="search-field">
          <Search size={18} />
          <input
            placeholder="Search by event, keyword, or vibe"
            value={filters.keyword}
            onChange={(event) =>
              setFilters((current) => ({ ...current, keyword: event.target.value }))
            }
          />
        </label>
        {suggestions.length ? (
          <div className="search-suggestions">
            {suggestions.map((suggestion) => (
              <button
                className="tag-chip tag-chip--button"
                key={suggestion._id}
                onClick={() =>
                  setFilters((current) => ({
                    ...current,
                    keyword: suggestion.eventName,
                  }))
                }
                type="button"
              >
                {suggestion.eventName}
              </button>
            ))}
          </div>
        ) : null}
        <select
          value={filters.category}
          onChange={(event) => setFilters((current) => ({ ...current, category: event.target.value }))}
        >
          <option value="">All Categories</option>
          {categories.map((category) => (
            <option key={category._id} value={category._id}>
              {category.categoryName}
            </option>
          ))}
        </select>
        <input
          placeholder="Location or city"
          value={filters.location}
          onChange={(event) => setFilters((current) => ({ ...current, location: event.target.value }))}
        />
        <input
          type="date"
          value={filters.date}
          onChange={(event) => setFilters((current) => ({ ...current, date: event.target.value }))}
        />
        <select
          value={filters.priceType}
          onChange={(event) => setFilters((current) => ({ ...current, priceType: event.target.value }))}
        >
          <option value="">Free & Paid</option>
          <option value="free">Free only</option>
          <option value="paid">Paid only</option>
        </select>
        <select
          value={filters.availability}
          onChange={(event) =>
            setFilters((current) => ({ ...current, availability: event.target.value }))
          }
        >
          <option value="">Any availability</option>
          <option value="available">Only available</option>
        </select>
        <select
          value={filters.sort}
          onChange={(event) => setFilters((current) => ({ ...current, sort: event.target.value }))}
        >
          <option value="date">Sort by Date</option>
          <option value="newest">Newest Added</option>
          <option value="price">Lowest Price</option>
          <option value="popularity">Most Popular</option>
        </select>
        <div className="toolbar">
          <button className="button" type="submit">
            <SlidersHorizontal size={16} />
            Apply Filters
          </button>
          <button className="button button--ghost" type="button" onClick={clearFilters}>
            Clear Filters
          </button>
        </div>
      </form>

      {!loading && categories.length ? (
        <div className="category-chip-row">
          <button
            className={`tag-chip tag-chip--button ${!filters.category ? "tag-chip--active" : ""}`}
            onClick={() => {
              const next = { ...filters, category: "" };
              setFilters(next);
              setSearchParams(next);
            }}
            type="button"
          >
            All
          </button>
          {categories.map((category) => (
            <button
              className={`tag-chip tag-chip--button ${
                filters.category === category._id ? "tag-chip--active" : ""
              }`}
              key={category._id}
              onClick={() => {
                const next = { ...filters, category: category._id };
                setFilters(next);
                setSearchParams(next);
              }}
              type="button"
            >
              {category.categoryName}
            </button>
          ))}
        </div>
      ) : null}

      {!loading && recentSearches.length ? (
        <div className="toolbar">
          <strong>Recent searches:</strong>
          {recentSearches.map((item) => (
            <button
              className="tag-chip tag-chip--button"
              key={item}
              onClick={() => {
                const next = { ...filters, keyword: item };
                setFilters(next);
                setSearchParams(next);
              }}
              type="button"
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}

      {!loading && !hasActiveFilters && featuredEvents.length > 0 ? (
        <section className="stack">
          <div className="section-heading">
            <div>
              <h2>Featured Right Now</h2>
              <p>High-visibility events with stronger visual storytelling and richer detail.</p>
            </div>
            <Link className="button button--ghost" to="/">
              Back Home
            </Link>
          </div>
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
        </section>
      ) : null}

      {!loading && !hasActiveFilters && recommendedEvents.length > 0 ? (
        <section className="stack">
          <div className="section-heading">
            <div>
              <h2>Recommended Events</h2>
              <p>Popular upcoming options based on current demand in the sample dataset.</p>
            </div>
            <span className="pill">
              <Star size={14} />
              Popular now
            </span>
          </div>
          <div className="event-grid">
            {recommendedEvents.map((event) => (
              <EventCard
                event={event}
                isFavorite={favoriteIds.has(event._id)}
                key={event._id}
                onToggleFavorite={toggleFavorite}
                variant="compact"
              />
            ))}
          </div>
        </section>
      ) : null}

      <section className="stack">
          <div className="section-heading">
            <div>
              <h2>{hasActiveFilters ? "Search Results" : "Upcoming Events"}</h2>
              <p>
                {hasActiveFilters
                  ? "Browse the filtered list with consistent data directly from MongoDB."
                  : "Responsive cards with pricing, location, category, and availability."}
              </p>
            </div>
          </div>

        {loading ? (
          <SkeletonEventGrid count={6} />
        ) : error ? (
          <div className="panel empty-state">
            <h3>Unable to load events</h3>
            <p>{error}</p>
            <div className="toolbar">
              <button className="button button--ghost" onClick={clearFilters} type="button">
                Clear Filters
              </button>
            </div>
          </div>
        ) : displayedEvents.length === 0 ? (
          <div className="panel empty-state">
            <h3>No events matched your filters</h3>
            <p>
              Try widening your search, clearing the date filter, or reseeding the database with
              `npm run seed` in the server folder.
            </p>
            <div className="toolbar">
              <button className="button button--ghost" onClick={clearFilters} type="button">
                Clear Filters
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="event-grid">
              {pagedEvents.map((event) => (
                <EventCard
                  event={event}
                  isFavorite={favoriteIds.has(event._id)}
                  key={event._id}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="button button--ghost button--sm"
                  onClick={() => { setPage((p) => Math.max(1, p - 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  disabled={page === 1}
                  type="button"
                >
                  Previous
                </button>
                <span className="pagination__info">
                  Page {page} of {totalPages} &middot; {displayedEvents.length} events
                </span>
                <button
                  className="button button--ghost button--sm"
                  onClick={() => { setPage((p) => Math.min(totalPages, p + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  disabled={page === totalPages}
                  type="button"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </section>
  );
}

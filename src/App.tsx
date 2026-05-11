import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  FileText,
  Mail,
  Search,
  Sparkles,
} from "lucide-react";
import "./App.css";

type Submission = {
  id: string;
  name: string;
  email: string;
  company: string;
  project: string;
  description: string;
};

type ApiResponse = {
  items: Submission[];
  count: number;
  next_cursor: string | null;
};

const PAGE_SIZE = 10;
const apiBase = (
  import.meta.env.VITE_API_BASE_URL ?? "https://api.ai-coe.net/api"
).replace(/\/$/, "");

function formatName(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export default function App() {
  const [searchValue, setSearchValue] = useState("");
  const [cursor, setCursor] = useState<string | null>(null);
  const [history, setHistory] = useState<(string | null)[]>([]);
  const [items, setItems] = useState<Submission[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const params = new URLSearchParams();
        params.set("limit", String(PAGE_SIZE));

        const query = searchValue.trim();
        if (query) {
          params.set("search", query.toLowerCase());
        }

        if (cursor) {
          params.set("cursor", cursor);
        }

        const response = await fetch(
          `${apiBase}/submissions?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error(`Request failed with status ${response.status}`);
        }

        const data = (await response.json()) as ApiResponse;
        setItems(data.items ?? []);
        setNextCursor(data.next_cursor ?? null);
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : "Unable to load data.");
          setItems([]);
          setNextCursor(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadData();

    return () => controller.abort();
  }, [cursor, searchValue]);

  const pageNumber = history.length + 1;
  const canGoBack = history.length > 0;

  function handleSearchChange(value: string) {
    setSearchValue(value);
    setCursor(null);
    setHistory([]);
  }

  function handleNext() {
    if (!nextCursor) {
      return;
    }
    setHistory((previous) => [...previous, cursor]);
    setCursor(nextCursor);
  }

  function handlePrev() {
    if (!canGoBack) {
      return;
    }
    const previousCursor = history[history.length - 1] ?? null;
    setHistory((previous) => previous.slice(0, -1));
    setCursor(previousCursor);
  }

  return (
    <div className="page-shell">
      <div className="page-glow glow-a" />
      <div className="page-glow glow-b" />
      <div className="page-glow glow-c" />

      <main className="app-wrap">
        <header className="hero">
          <div className="eyebrow">
            <Sparkles size={16} />
           AI Initiative submissions
          </div>

          <div className="hero-copy">
            <h1>Browse form submissions</h1>
            <p>
              Search by name, move through the backend pages, and scan the
              details.
            </p>
          </div>

          <div className="hero-metrics">
            <div className="metric-card">
              <span>API</span>
              <strong>GET /api/submissions</strong>
            </div>
            <div className="metric-card">
              <span>Page size</span>
              <strong>{PAGE_SIZE} rows</strong>
            </div>
            <div className="metric-card">
              <span>Page</span>
              <strong>{pageNumber}</strong>
            </div>
          </div>
        </header>

        <section className="table-panel">
          <div className="toolbar">
            <div className="search-box">
              <Search size={18} />
              <input
                type="search"
                placeholder="Search by name..."
                value={searchValue}
                onChange={(event) => handleSearchChange(event.target.value)}
              />
            </div>

            <div className="toolbar-meta">
              <span>Showing page {pageNumber}</span>
              <span>{items.length} result{items.length === 1 ? "" : "s"}</span>
              {searchValue.trim() ? <span>Filtering for "{searchValue.trim()}"</span> : null}
            </div>
          </div>

          <div className="table-scroll">
            <table className="records-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Company</th>
                  <th>Project Interested In</th>
                  <th>Description</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  Array.from({ length: PAGE_SIZE }).map((_, index) => (
                    <tr key={index} className="skeleton-row">
                      <td colSpan={5}>
                        <div className="skeleton-line" />
                      </td>
                    </tr>
                  ))
                ) : error ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="state-box error">
                        <strong>We couldn&apos;t load the submissions.</strong>
                        <p>{error}</p>
                      </div>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={5}>
                      <div className="state-box empty">
                        <strong>No matching submissions found.</strong>
                        <p>Clear the search box or try a different name.</p>
                      </div>
                    </td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <div className="name-cell">
                          <div className="avatar">
                            {formatName(item.name)
                              .split(" ")
                              .map((part) => part[0])
                              .join("")
                              .slice(0, 2)}
                          </div>
                          <div>
                            <strong>{formatName(item.name)}</strong>
                            <span>{item.id}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="detail-inline">
                          <Mail size={16} />
                          {item.email}
                        </span>
                      </td>
                      <td>
                        <span className="detail-inline">
                          <Building2 size={16} />
                          {item.company}
                        </span>
                      </td>
                      <td>
                        <span className="project-pill">{item.project}</span>
                      </td>
                      <td>
                        <span className="description-cell">
                          <FileText size={16} />
                          {item.description}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="footer-bar">
            <div className="footer-copy">
              <strong>Page {pageNumber}</strong>
              <span>{nextCursor ? "More pages available" : "End of results"}</span>
            </div>

            <div className="pager">
              <button type="button" onClick={handlePrev} disabled={!canGoBack || loading}>
                <ArrowLeft size={16} />
                Prev
              </button>
              <button type="button" onClick={handleNext} disabled={!nextCursor || loading}>
                Next
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

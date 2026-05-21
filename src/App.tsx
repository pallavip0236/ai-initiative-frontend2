import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  FileText,
  Mail,
  Search,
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
  const [currentPage, setCurrentPage] = useState(1);
  const [pageCursors, setPageCursors] = useState<(string | null)[]>([null]);
  const [pageJumpValue, setPageJumpValue] = useState("1");
  const [items, setItems] = useState<Submission[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const skipNextFetchRef = useRef(false);

  const currentCursor = pageCursors[currentPage - 1] ?? null;
  const canGoBack = currentPage > 1;

  async function fetchPage(
    cursor: string | null,
    signal?: AbortSignal
  ): Promise<ApiResponse> {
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
      { signal }
    );

    if (!response.ok) {
      throw new Error(`Request failed with status ${response.status}`);
    }

    return (await response.json()) as ApiResponse;
  }

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const controller = new AbortController();

    async function loadData() {
      setLoading(true);
      setError(null);

      try {
        const data = await fetchPage(currentCursor, controller.signal);
        setItems(data.items ?? []);
        setNextCursor(data.next_cursor ?? null);
        setPageCursors((previous) => {
          const next = [...previous];
          next[currentPage] = data.next_cursor ?? null;
          return next;
        });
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
  }, [currentCursor, currentPage, searchValue]);

  function handleSearchChange(value: string) {
    setSearchValue(value);
    setCurrentPage(1);
    setPageCursors([null]);
    setPageJumpValue("1");
  }

  async function jumpToPage(targetPage: number) {
    if (targetPage < 1 || Number.isNaN(targetPage)) {
      return;
    }

    setError(null);
    setLoading(true);

    try {
      if (targetPage <= pageCursors.length) {
        skipNextFetchRef.current = true;
        setCurrentPage(targetPage);
        setPageJumpValue(String(targetPage));
        return;
      }

      const resolvedCursors: (string | null)[] = [...pageCursors];
      let workingCursor = resolvedCursors[resolvedCursors.length - 1] ?? null;
      let latestPageData: ApiResponse | null = null;

      for (let page = resolvedCursors.length; page <= targetPage; page += 1) {
        latestPageData = await fetchPage(workingCursor);

        if (page < targetPage) {
          workingCursor = latestPageData.next_cursor ?? null;
          resolvedCursors[page] = workingCursor;

          if (!workingCursor) {
            break;
          }
        }
      }

      if (!latestPageData) {
        return;
      }

      skipNextFetchRef.current = true;
      resolvedCursors[targetPage] = latestPageData.next_cursor ?? null;
      setPageCursors(resolvedCursors);
      setItems(latestPageData.items ?? []);
      setNextCursor(latestPageData.next_cursor ?? null);
      setCurrentPage(targetPage);
      setPageJumpValue(String(targetPage));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load data.");
      setItems([]);
      setNextCursor(null);
    } finally {
      setLoading(false);
    }
  }

  function handleNext() {
    if (!nextCursor) {
      return;
    }
    setCurrentPage((previous) => previous + 1);
    setPageJumpValue(String(currentPage + 1));
  }

  function handlePrev() {
    if (!canGoBack) {
      return;
    }
    setCurrentPage((previous) => previous - 1);
    setPageJumpValue(String(currentPage - 1));
  }

  function handlePageJumpSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const targetPage = Number.parseInt(pageJumpValue, 10);
    void jumpToPage(targetPage);
  }

  return (
    <div className="page-shell">
      <div className="page-glow glow-a" />
      <div className="page-glow glow-b" />
      <div className="page-glow glow-c" />

      <main className="app-wrap">
        <header className="hero">

          <div className="hero-copy">
            <h1>AI-COE submissions</h1>
            <p>
              Search by name, move through the backend pages, and scan the
              details.
            </p>
          </div>

          <div className="hero-metrics">
            <form className="metric-card jump-card" onSubmit={handlePageJumpSubmit}>
              <span>Jump to page</span>
              <div className="jump-form">
                <input
                  type="number"
                  min={1}
                  value={pageJumpValue}
                  onChange={(event) => setPageJumpValue(event.target.value)}
                  aria-label="Page number"
                />
                <button type="submit">Go</button>
              </div>
            </form>
            <div className="metric-card">
              <span>Page size</span>
              <strong>{PAGE_SIZE} rows</strong>
            </div>
            <div className="metric-card">
              <span>Page</span>
              <strong>{currentPage}</strong>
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
              <span>Showing page {currentPage}</span>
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
              <strong>Page {currentPage}</strong>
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

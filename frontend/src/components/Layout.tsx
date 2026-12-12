import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../AuthContext";

export function Layout() {
  const { user, loading, error, isAuthenticated, signout } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-[var(--muted)]">
        Loading…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-[var(--line)] bg-[color-mix(in_srgb,var(--paper)_85%,white)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <Link to="/" className="text-lg font-semibold tracking-tight text-[var(--ink)] no-underline">
            Papertrail
          </Link>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-sm font-medium leading-tight">{user?.display_name}</p>
              <p className="text-xs text-[var(--muted)]">
                {user?.email}
                {user?.is_demo ? " · demo" : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={signout}
              className="rounded-md border border-[var(--line)] bg-white px-3 py-1.5 text-sm hover:bg-[var(--paper-2)]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        {error && (
          <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">
            {error}
          </div>
        )}
        <Outlet />
      </main>
    </div>
  );
}

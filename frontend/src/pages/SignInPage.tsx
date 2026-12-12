import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ApiError } from "../api";
import { useAuth } from "../AuthContext";

const DEMOS: Array<{ key: "alice" | "bob" | "carol"; label: string; hint: string }> = [
  { key: "alice", label: "Continue as Alice", hint: "Owner — create & share" },
  { key: "bob", label: "Continue as Bob", hint: "Editor — can edit shared docs" },
  { key: "carol", label: "Continue as Carol", hint: "Viewer — read-only shares" },
];

export function SignInPage() {
  const { signin, demoLogin, isAuthenticated, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await signin(email.trim(), password);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  }

  async function onDemo(account: "alice" | "bob" | "carol") {
    setBusy(true);
    setError(null);
    try {
      await demoLogin(account);
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Demo login failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[80vh] max-w-md flex-col justify-center px-4 py-10">
      <div className="mb-8 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Papertrail</h1>
        <p className="mt-2 text-sm text-[var(--muted)]">Sign in to your workspace</p>
      </div>

      <section className="mb-6 rounded-xl border border-[var(--line)] bg-white/80 p-4">
        <p className="mb-3 text-xs font-semibold tracking-wide uppercase text-[var(--muted)]">
          Demo accounts
        </p>
        <div className="flex flex-col gap-2">
          {DEMOS.map((d) => (
            <button
              key={d.key}
              type="button"
              disabled={busy}
              onClick={() => void onDemo(d.key)}
              className="rounded-lg border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] disabled:opacity-50"
            >
              <span className="block text-sm font-semibold text-[var(--ink)]">{d.label}</span>
              <span className="block text-xs text-[var(--muted)]">{d.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <form
        onSubmit={(e) => void onSubmit(e)}
        className="rounded-xl border border-[var(--line)] bg-white/80 p-5"
      >
        <h2 className="mb-4 text-sm font-semibold tracking-wide uppercase text-[var(--muted)]">
          Email sign in
        </h2>
        {error && (
          <p className="mb-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-[var(--danger)]">
            {error}
          </p>
        )}
        <label className="mb-3 block text-sm">
          <span className="mb-1 block text-[var(--muted)]">Email</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <label className="mb-4 block text-sm">
          <span className="mb-1 block text-[var(--muted)]">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-md border border-[var(--line)] bg-white px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-md bg-[var(--accent)] px-3 py-2.5 text-sm font-medium text-white disabled:opacity-50"
        >
          Sign in
        </button>
        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          No account?{" "}
          <Link to="/signup" className="font-medium text-[var(--accent)] no-underline hover:underline">
            Sign up
          </Link>
        </p>
      </form>
    </div>
  );
}

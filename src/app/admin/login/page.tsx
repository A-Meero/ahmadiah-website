import Image from "next/image";
import { loginAction } from "./actions";
import "./login.css";

/* Glass sign-in card over a full-bleed project photo. All styling for this page lives in ./login.css.
   To swap the photo, replace /public/brand/admin/login-bg.webp. */
export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <div className="auth-shell">
      <Image src="/brand/admin/login-bg.webp" alt="" fill priority sizes="100vw" className="auth-bg" />
      <div className="auth-scrim" aria-hidden="true" />
      <main className="auth-main">
        <div className="auth-card">
          <Image src="/brand/logo-white.png" alt="Ahmadiah Contracting & Trading Co. K.C.S.C" width={1211} height={206} priority className="h-auto w-full" />
          <form action={loginAction} className="mt-7 space-y-5">
            <div className="text-center">
              <h1 className="text-3xl font-semibold tracking-tight">Sign In</h1>
              <p className="mt-2 text-sm text-white/80">Welcome back! Please sign in to continue.</p>
            </div>
            {error && <p role="alert" className="auth-alert">{error}</p>}
            <div>
              <label htmlFor="email" className="sr-only">Email address</label>
              <div className="auth-field">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" /></svg>
                <input id="email" name="email" type="email" autoComplete="username" required placeholder="Email Address" />
              </div>
            </div>
            <div>
              <label htmlFor="password" className="sr-only">Password</label>
              <div className="auth-field">
                <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                <input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Password" />
              </div>
            </div>
            <button className="auth-submit">Sign In
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
            </button>
            <div className="flex items-center gap-3 text-xs font-medium text-white/60"><span className="h-px flex-1 bg-white/20" />OR<span className="h-px flex-1 bg-white/20" /></div>
            <a href="/en" className="auth-secondary">
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M2 12h20" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
              Back to the website
            </a>
          </form>
        </div>
      </main>
      <footer className="auth-footer">© Ahmadiah Contracting &amp; Trading — KCSC</footer>
    </div>
  );
}

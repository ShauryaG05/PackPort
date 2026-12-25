import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { PackPortIcon } from "../components/PackPortLogo";
import { Check, Copy, Lock } from "lucide-react";
import { getAuthHeaders, clearAuthSession, setAuthSession } from "../lib/auth";
import { BACKEND_URL } from "@/lib/config";

export default function Home() {
  const [copied, setCopied] = useState(false);
  const installCmd = "npx packport-agent sync";
  const [Authenticated, setAuthenticated] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(installCmd);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  async function checkAuth() {
    try {
      const backendUrl = BACKEND_URL;
      const response = await fetch(`${backendUrl}/auth/check`, {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await response.json();

      if (data.status) {
        setAuthenticated(true);
        if (data.user) setAuthSession(undefined, data.user);
      } else {
        clearAuthSession();
        setAuthenticated(false);
      }
    } catch {
      clearAuthSession();
      setAuthenticated(false);
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    checkAuth();
  }, []);

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#000000] flex flex-col justify-between antialiased">
      <Navbar authenticated={Authenticated} setAuthenticated={setAuthenticated} />

      <main className="w-full max-w-[75rem] mx-auto px-6 py-14 sm:py-24 flex-1 flex flex-col gap-20 sm:gap-28">
        {/* Hero */}
        <section className="flex flex-col items-center text-center">
          <div className="mb-6">
            <PackPortIcon size={96} />
          </div>

          <h1 className="font-display text-[clamp(2rem,1rem+3.2vw,3.75rem)] font-medium leading-[1.1] tracking-tight text-balance text-[#000000] max-w-4xl mb-6">
            Complete visibility over your runtime packages and ports.
          </h1>

          <p className="text-lg sm:text-xl font-normal leading-[1.55] text-pretty text-[#737373] max-w-2xl mb-10">
            Monitor active Python, Node.js, and Ollama runtimes, catch outdated dependencies, and inspect local developer ports.
          </p>

          {/* Signature install-snippet pill */}
          <div className="w-full max-w-lg bg-[#fafafa] rounded-full min-h-14 px-6 py-3 flex items-center justify-between gap-3 mb-6">
            <code className="font-mono text-base sm:text-lg text-[#000000] break-all text-left">
              {installCmd}
            </code>
            <button
              onClick={handleCopy}
              type="button"
              className="p-1.5 rounded-full text-[#737373] active:text-[#000000] shrink-0 cursor-pointer transition-colors"
              title="Copy command"
              aria-label="Copy command"
            >
              {copied ? (
                <Check className="w-5 h-5 text-[#000000]" />
              ) : (
                <Copy className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Primary CTA row */}
          <div className="flex flex-wrap items-center justify-center gap-3">
            {Authenticated ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-[#000000] active:bg-[#090909] text-base font-medium text-[#ffffff] transition-colors"
                >
                  Open Dashboard
                </Link>
                <Link
                  to="/download"
                  className="inline-flex items-center justify-center h-12 px-7 rounded-full border border-[#d4d4d4] bg-[#ffffff] text-base font-medium text-[#000000] transition-colors"
                >
                  Download
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/download"
                  className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-[#000000] active:bg-[#090909] text-base font-medium text-[#ffffff] transition-colors"
                >
                  Download
                </Link>
                <Link
                  to="/auth/signup"
                  className="inline-flex items-center justify-center h-12 px-7 rounded-full border border-[#d4d4d4] bg-[#ffffff] text-base font-medium text-[#000000] transition-colors"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </section>

        {/* Automate / Telemetry Split with Terminal Card */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-10 lg:gap-20 items-center">
          <div className="space-y-4">
            <h2 className="font-display text-[clamp(1.5rem,1.1rem+1.1vw,2.25rem)] font-semibold leading-[1.2] text-[#000000]">
              Monitor local runtimes
            </h2>
            <p className="text-lg text-[#737373] leading-[1.6] max-w-xl">
              Connect your workstation with a single command. Inspect Python virtual environments, global npm packages, and active localhost ports in real time.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="inline-flex items-center px-4 py-2 rounded-full bg-[#fafafa] font-mono text-base text-[#000000]">
                packport ports
              </span>
              <span className="inline-flex items-center px-4 py-2 rounded-full bg-[#fafafa] font-mono text-base text-[#000000]">
                packport audit
              </span>
            </div>
          </div>

          {/* Terminal Mockup Card */}
          <div className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] p-6 lg:p-8">
            <div className="flex items-center gap-1.5 mb-4">
              <span className="w-3 h-3 rounded-full bg-[#ff5f56]" />
              <span className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
              <span className="w-3 h-3 rounded-full bg-[#27c93f]" />
            </div>
            <div className="font-mono text-sm lg:text-base leading-[1.6] space-y-2">
              <div className="text-[#a3a3a3]"># Sync local packages &amp; ports</div>
              <div className="text-[#000000]">$ npx packport-agent sync</div>
              <div className="text-[#737373]">python 3.12.4 — 42 packages</div>
              <div className="text-[#737373]">node v20.11.0 — 18 global</div>
              <div className="text-[#000000]">ports: 3000, 5173, 11434</div>
            </div>
          </div>
        </section>

        {/* Privacy Strip */}
        <section className="flex flex-col sm:flex-row items-start gap-4 sm:self-center">
          <div className="w-12 h-12 rounded-full border border-[#e5e5e5] flex items-center justify-center shrink-0 text-[#000000]">
            <Lock className="w-5 h-5" strokeWidth={1.75} />
          </div>
          <div className="space-y-1.5">
            <h2 className="font-display text-[clamp(1.5rem,1.1rem+1.1vw,2.25rem)] font-semibold leading-[1.2] text-[#000000]">
              Your code stays yours
            </h2>
            <p className="text-lg text-[#737373] leading-[1.6] max-w-xl">
              PackPort reads only package version metadata and open listening ports. Your source files, secrets, and environment variables never leave your machine.
            </p>
          </div>
        </section>

        {/* Single Inverted Dark CTA Strip */}
        <section className="rounded-[12px] bg-[#171717] text-[#ffffff] p-8 sm:p-12 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-[clamp(1.5rem,1.1rem+1.1vw,2.25rem)] font-semibold leading-[1.2] text-[#ffffff]">
              Start local. Track everything.
            </h2>
            <p className="text-lg text-[rgba(255,255,255,0.7)]">
              Install the CLI in seconds and pair your workstation.
            </p>
          </div>
          <Link
            to={Authenticated ? "/dashboard" : "/auth/signup"}
            className="inline-flex items-center justify-center h-12 px-7 rounded-full bg-[#ffffff] text-base font-medium text-[#000000] shrink-0 transition-colors"
          >
            {Authenticated ? "Open Dashboard" : "Get started"}
          </Link>
        </section>
      </main>

      {/* Minimal Single-Row Footer */}
      <footer className="border-t border-[#e5e5e5] bg-[#ffffff] py-10 px-6">
        <div className="max-w-[72rem] mx-auto flex flex-wrap items-center justify-between gap-4 text-sm text-[#737373]">
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/download" className="underline">Download</Link>
            <Link to="/docs/cli" className="underline">Docs</Link>
            <Link to="/dashboard" className="underline">Dashboard</Link>
            <Link to="/about" className="underline">About</Link>
            <a
              href="https://github.com/ShauryaG05/PackPort"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              GitHub
            </a>
          </div>
          <span>&copy; {new Date().getFullYear()} PackPort</span>
        </div>
      </footer>
    </div>
  );
}

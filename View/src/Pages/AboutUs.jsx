import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";

export default function AboutUs() {
  return (
    <div className="min-h-screen w-full bg-[#ffffff] text-[#000000] font-sans flex flex-col justify-between antialiased">
      <Navbar />

      <main className="flex-1 w-full max-w-[720px] mx-auto px-6 py-12 sm:py-[88px] space-y-16 sm:space-y-[88px]">
        {/* Header */}
        <section className="space-y-6">
          <h1 className="font-display text-[28px] sm:text-[36px] font-medium leading-[1.15] sm:leading-[1.11] text-[#000000]">
            Unified runtime and port visibility for engineering teams.
          </h1>
          <p className="text-base text-[#737373] leading-[1.5]">
            PackPort is an open-source developer telemetry workstation. It monitors local package ecosystems, catches upstream dependency drift, and visualizes active developer ports across Python, Node.js, and Ollama runtimes.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-[#000000] active:bg-[#090909] text-sm font-medium text-[#ffffff]"
            >
              Open Dashboard
            </Link>
            <a
              href="https://github.com/ShauryaG05/PackPort"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center h-9 px-5 rounded-full border border-[#d4d4d4] bg-[#ffffff] text-sm font-medium text-[#000000]"
            >
              GitHub
            </a>
          </div>
        </section>

        {/* Why We Built PackPort */}
        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-[#000000]">
            Why we built PackPort
          </h2>
          <p className="text-base text-[#737373] leading-[1.5]">
            Developers regularly balance Python virtual environments, global npm tools, and local Ollama model weights on the same machine. Dependencies drift out of date silently and localhost ports collide. PackPort runs a lightweight background daemon that reports version and port telemetry in real time without touching your source code.
          </p>
        </section>

        {/* Architecture */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-semibold text-[#000000]">
            Architecture
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                title: "Python & PyPI",
                desc: "Scans virtual environments and global pip modules for outdated distributions.",
              },
              {
                title: "Node.js & npm",
                desc: "Monitors global npm packages and active Node runtimes for SemVer updates.",
              },
              {
                title: "Ollama Local AI",
                desc: "Tracks local GGUF models and weight revisions directly on your host.",
              },
              {
                title: "Port Listener",
                desc: "Visualizes active developer sockets (3000, 5173, 8000, 11434) to catch conflicts.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-6 rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] space-y-2"
              >
                <h3 className="font-display text-lg font-medium text-[#000000]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#737373] leading-[1.43]">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Inverted Dark Open Source Card */}
        <section className="rounded-[12px] bg-[#171717] text-[#ffffff] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-semibold text-[#ffffff]">
              Open source under MIT
            </h2>
            <p className="text-sm text-[rgba(255,255,255,0.7)]">
              Contributions, bug reports, and new runtime adapters are welcome on GitHub.
            </p>
          </div>
          <a
            href="https://github.com/ShauryaG05/PackPort"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-[#ffffff] text-sm font-medium text-[#000000] shrink-0"
          >
            View on GitHub
          </a>
        </section>
      </main>

      <footer className="border-t border-[#e5e5e5] bg-[#ffffff] py-8 px-6">
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#737373]">
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/download" className="underline">Download</Link>
            <Link to="/docs/cli" className="underline">Docs</Link>
            <Link to="/dashboard" className="underline">Dashboard</Link>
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

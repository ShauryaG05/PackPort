import { useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { Copy, Check, ExternalLink } from "lucide-react";

const PM_INSTALL_COMMANDS = {
  global: {
    npm: "npm install -g packport-cli",
    pnpm: "pnpm add -g packport-cli",
    yarn: "yarn global add packport-cli",
    bun: "bun add -g packport-cli",
  },
  local: {
    npm: "npm install --save-dev packport-cli",
    pnpm: "pnpm add -D packport-cli",
    yarn: "yarn add -D packport-cli",
    bun: "bun add -d packport-cli",
  },
  npx: {
    npm: "npx packport-cli@latest start",
    pnpm: "pnpm dlx packport-cli start",
    yarn: "yarn dlx packport-cli start",
    bun: "bunx packport-cli start",
  },
};

const CLI_COMMANDS = [
  {
    cmd: "packport",
    desc: "Launch daemon & start real-time port telemetry",
    category: "Core",
  },
  {
    cmd: "packport link <agent-code>",
    desc: "Pair local workstation with your PackPort dashboard account",
    category: "Sync",
  },
  {
    cmd: "packport status",
    desc: "Inspect daemon process status, socket connection & telemetry feed",
    category: "Diagnostics",
  },
  {
    cmd: "packport ports",
    desc: "Audit and list currently active local developer listening ports",
    category: "Ports",
  },
  {
    cmd: "packport audit",
    desc: "Scan package managers (pip, npm, ollama) for dependency drift",
    category: "Audit",
  },
  {
    cmd: "packport stop",
    desc: "Safely terminate background workstation daemon",
    category: "Lifecycle",
  },
];

export default function DownloadPage() {
  const [installMode, setInstallMode] = useState("global");
  const [selectedPm, setSelectedPm] = useState("npm");
  const [copiedId, setCopiedId] = useState(null);

  const activeCommand = PM_INSTALL_COMMANDS[installMode][selectedPm];

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#000000] flex flex-col antialiased">
      <Navbar />

      <main className="flex-1 w-full max-w-[720px] mx-auto px-6 py-12 sm:py-[88px] flex flex-col gap-16 sm:gap-[88px]">
        {/* Hero & Terminal Install Card */}
        <section className="flex flex-col items-center text-center">
          <h1 className="font-display text-[28px] sm:text-[36px] font-medium leading-[1.15] sm:leading-[1.11] text-[#000000] mb-4">
            Download PackPort CLI
          </h1>
          <p className="text-base text-[#737373] max-w-lg mb-8 leading-[1.5]">
            Run the PackPort telemetry agent across macOS, Linux, and Windows with Node.js 18+.
          </p>

          {/* Terminal Card */}
          <div className="w-full text-left bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-4 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-[#ff5f56]" />
                <span className="w-3 h-3 rounded-full bg-[#ffbd2e]" />
                <span className="w-3 h-3 rounded-full bg-[#27c93f]" />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: "global", label: "Global" },
                  { id: "local", label: "Project Dev" },
                  { id: "npx", label: "npx" },
                ].map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setInstallMode(mode.id)}
                    className={`h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      installMode === mode.id
                        ? "bg-[#000000] text-[#ffffff]"
                        : "bg-[#fafafa] text-[#525252]"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Package Manager Pills */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {["npm", "pnpm", "yarn", "bun"].map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setSelectedPm(pm)}
                  className={`h-7 px-3 rounded-full text-xs font-mono cursor-pointer transition-colors border ${
                    selectedPm === pm
                      ? "bg-[#000000] text-[#ffffff] border-[#000000]"
                      : "bg-[#ffffff] text-[#525252] border-[#e5e5e5]"
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>

            {/* Install Snippet Pill */}
            <div className="bg-[#fafafa] rounded-full min-h-12 px-5 py-3 flex items-center justify-between gap-3">
              <code className="font-mono text-sm sm:text-base text-[#000000] break-all">
                {activeCommand}
              </code>
              <button
                type="button"
                onClick={() => handleCopy(activeCommand, "hero-cmd")}
                className="p-1.5 rounded-full text-[#737373] active:text-[#000000] shrink-0 cursor-pointer transition-colors"
                title="Copy command"
                aria-label="Copy command"
              >
                {copiedId === "hero-cmd" ? (
                  <Check className="w-4 h-4 text-[#000000]" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737373]">
              <span>
                {installMode === "global"
                  ? "Installs 'packport' executable globally in your PATH."
                  : installMode === "local"
                  ? "Adds packport-cli as a devDependency in package.json."
                  : "Runs latest version directly without installing."}
              </span>
              <a
                href="https://www.npmjs.com/package/packport-cli"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#000000] underline font-medium"
              >
                <span>npmjs.org</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </section>

        {/* 3-Step Quickstart */}
        <section className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#000000]">
              Quickstart
            </h2>
            <p className="text-base text-[#737373] mt-1">
              Connect your workstation to the PackPort dashboard in three steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                step: "1",
                title: "Install CLI",
                desc: "Install the CLI globally via npm.",
                cmd: "npm i -g packport-cli",
                id: "step-1",
              },
              {
                step: "2",
                title: "Pair Machine",
                desc: "Link using your Agent ID from the dashboard.",
                cmd: "packport link <agent-id>",
                id: "step-2",
              },
              {
                step: "3",
                title: "Start Sync",
                desc: "Begin streaming ports and package versions.",
                cmd: "packport",
                id: "step-3",
              },
            ].map((item) => (
              <div
                key={item.id}
                className="p-6 rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="text-xs font-mono text-[#a3a3a3]">Step {item.step}</span>
                  <h3 className="font-display text-lg font-medium text-[#000000] mt-1">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#737373] mt-1">{item.desc}</p>
                </div>
                <div className="px-3.5 py-2 rounded-full bg-[#fafafa] font-mono text-xs text-[#000000] flex items-center justify-between gap-2">
                  <span className="truncate">{item.cmd}</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(item.cmd, item.id)}
                    className="text-[#737373] active:text-[#000000] shrink-0 cursor-pointer"
                    title="Copy command"
                  >
                    {copiedId === item.id ? (
                      <Check className="w-3.5 h-3.5 text-[#000000]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Essential CLI Commands */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl font-semibold text-[#000000]">
              CLI commands
            </h2>
            <Link to="/docs/cli" className="text-sm text-[#000000] underline font-medium">
              Full documentation
            </Link>
          </div>

          <div className="divide-y divide-[#e5e5e5] border-y border-[#e5e5e5]">
            {CLI_COMMANDS.map((item, idx) => (
              <div
                key={idx}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5">
                    <code className="font-mono text-sm font-medium text-[#000000]">
                      {item.cmd}
                    </code>
                    <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fafafa] text-[#737373]">
                      {item.category}
                    </span>
                  </div>
                  <p className="text-sm text-[#737373] mt-1">{item.desc}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(item.cmd, `cmd-${idx}`)}
                  className="p-2 rounded-full bg-[#fafafa] text-[#737373] active:text-[#000000] cursor-pointer shrink-0"
                  title="Copy command"
                >
                  {copiedId === `cmd-${idx}` ? (
                    <Check className="w-4 h-4 text-[#000000]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Single Inverted Dark CTA */}
        <section className="rounded-[12px] bg-[#171717] text-[#ffffff] p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <h2 className="font-display text-2xl font-semibold text-[#ffffff]">
              Ready to inspect your machine?
            </h2>
            <p className="text-sm text-[rgba(255,255,255,0.7)]">
              Open the live dashboard to view your paired agent telemetry.
            </p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center justify-center h-9 px-5 rounded-full bg-[#ffffff] text-sm font-medium text-[#000000] shrink-0"
          >
            Open Dashboard
          </Link>
        </section>
      </main>

      <footer className="border-t border-[#e5e5e5] bg-[#ffffff] py-8 px-6">
        <div className="max-w-[960px] mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-[#737373]">
          <div className="flex flex-wrap items-center gap-5">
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

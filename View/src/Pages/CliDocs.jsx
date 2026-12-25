import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import { Search, ChevronDown, ChevronRight, Copy, Check, PanelLeft, Link as LinkIcon, ExternalLink, ShieldCheck, X } from "lucide-react";

export default function CliDocs() {
  const [copiedId, setCopiedId] = useState(null);
  const [activeSection, setActiveSection] = useState("introduction");
  const [searchQuery, setSearchQuery] = useState("");
  const [leftNavCollapsed, setLeftNavCollapsed] = useState(false);
  const searchInputRef = useRef(null);
  const [expandedNav, setExpandedNav] = useState({
    gettingStarted: true,
    python: true,
    nodejs: true,
    rustGo: false,
    troubleshooting: false,
  });

  const toggleNav = (key) => {
    setExpandedNav((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Keyboard shortcut listener for '/' to focus search input
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "b" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setLeftNavCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Scroll listener for table of contents
  useEffect(() => {
    const handleScroll = () => {
      const sections = [
        "introduction",
        "quickstart",
        "python-pip",
        "nodejs-npm",
        "rust-cargo",
        "go-modules",
        "next-steps",
      ];
      const scrollY = window.scrollY + 140;
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el) {
          const top = el.offsetTop;
          const height = el.offsetHeight;
          if (scrollY >= top && scrollY < top + height) {
            setActiveSection(id);
            break;
          }
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const tocItems = [
    { id: "introduction", label: "Introduction" },
    { id: "quickstart", label: "Quickstart commands" },
    { id: "python-pip", label: "Python (pip & poetry)" },
    { id: "nodejs-npm", label: "Node.js (npm, pnpm, yarn)" },
    { id: "rust-cargo", label: "Rust (cargo)" },
    { id: "go-modules", label: "Go (modules)" },
    { id: "next-steps", label: "Next steps & best practices" },
  ];

  // Filter tocItems based on search query
  const q = searchQuery.trim().toLowerCase();
  const filteredTocItems = q
    ? tocItems.filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q)
      )
    : tocItems;

  const fullMarkdownDoc = `# Quickstart for Updating Packages
Get started with updating runtime dependencies and managing outdated versions.

## Introduction
PackPort coordinates with your local agents to discover outdated packages across languages.

## Python (pip)
\`\`\`bash
# Check outdated packages in JSON format
python3 -m pip list --outdated --format=json

# Upgrade single package
python3 -m pip install --upgrade <package_name>
\`\`\`

## Node.js (npm)
\`\`\`bash
# Check outdated npm packages
npm outdated --json

# Update SemVer range
npm update
\`\`\`
`;

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#000000] font-sans antialiased">
      <Navbar />

      {/* Docs Sub-Header */}
      <div className="h-12 border-b border-[#e5e5e5] bg-[#ffffff] sticky top-16 z-30 px-4 sm:px-6 flex items-center justify-between gap-3 text-xs">
        <div className="flex min-w-0 items-center gap-3">
          <button
            onClick={() => setLeftNavCollapsed(!leftNavCollapsed)}
            title="Toggle Docs Sidebar (⌘B)"
            className="px-3 py-1 rounded-full border border-[#e5e5e5] bg-[#fafafa] text-[#000000] cursor-pointer flex items-center gap-1.5 text-xs font-medium"
            aria-label="Toggle documentation navigation"
          >
            <PanelLeft size={14} />
            <span className="hidden sm:inline">
              {leftNavCollapsed ? "Show Sidebar" : "Hide Sidebar"}
            </span>
          </button>

          <nav className="flex items-center gap-1.5 text-[#737373] font-mono text-xs truncate">
            <Link to="/dashboard" className="hover:text-[#000000] hidden md:inline">
              Dashboard
            </Link>
            <span className="hidden md:inline text-[#d4d4d4]">/</span>
            <span className="text-[#525252]">Docs</span>
            <span className="text-[#d4d4d4]">/</span>
            <span className="text-[#000000] font-medium truncate">CLI Reference</span>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Search Pill */}
          <div className="relative w-44 sm:w-60">
            <Search
              size={13}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#737373] pointer-events-none"
            />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search docs (e.g. pip, npm)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8 pl-8 pr-8 rounded-full bg-[#fafafa] focus:bg-[#ffffff] border border-[#e5e5e5] text-xs text-[#000000] placeholder-[#a3a3a3] focus:outline-none focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] transition-colors"
            />
            {searchQuery ? (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#737373] hover:text-[#000000] p-0.5 cursor-pointer"
                title="Clear search"
              >
                <X size={12} />
              </button>
            ) : (
              <kbd className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[10px] text-[#737373] font-mono pointer-events-none hidden sm:inline">
                /
              </kbd>
            )}
          </div>

          <button
            onClick={() => handleCopy(fullMarkdownDoc, "copy-md-top")}
            className="hidden sm:inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-[#ffffff] border border-[#d4d4d4] text-xs font-medium text-[#000000] cursor-pointer shrink-0"
            title="Copy full document as Markdown"
          >
            {copiedId === "copy-md-top" ? (
              <>
                <Check size={13} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={13} className="text-[#737373]" />
                <span>Copy Markdown</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Section Strip */}
      <nav
        aria-label="Documentation sections"
        className="md:hidden sticky top-26 z-20 flex gap-1.5 overflow-x-auto border-b border-[#e5e5e5] bg-[#ffffff] px-3 py-2 text-xs whitespace-nowrap"
      >
        {tocItems.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className={`shrink-0 rounded-full px-3 py-1 font-medium transition-colors ${
              activeSection === item.id
                ? "bg-[#000000] text-[#ffffff]"
                : "text-[#525252] bg-[#fafafa]"
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>

      {/* Main 3-Column Docs Layout */}
      <div className="mx-auto flex w-full max-w-[1280px]">
        {/* Left Sub-Sidebar */}
        {!leftNavCollapsed && (
          <aside className="w-64 shrink-0 border-r border-[#e5e5e5] p-5 hidden md:block sticky top-28 h-[calc(100vh-7rem)] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Package Managers
              </h2>
              <span className="text-[11px] font-mono text-[#a3a3a3]">v1.2</span>
            </div>

            <nav className="space-y-1 text-xs">
              <a
                href="#quickstart"
                className={`flex items-center justify-between px-3 py-2 rounded-full font-medium transition-colors ${
                  activeSection === "quickstart"
                    ? "bg-[#000000] text-[#ffffff]"
                    : "text-[#525252]"
                }`}
              >
                <span>Quickstart Guide</span>
                <span className="text-[10px] font-mono opacity-75">CLI</span>
              </a>

              <div className="pt-1">
                <button
                  onClick={() => toggleNav("gettingStarted")}
                  className="w-full flex items-center justify-between px-3 py-2 text-[#000000] rounded-full cursor-pointer font-medium"
                >
                  <span>Getting started</span>
                  {expandedNav.gettingStarted ? (
                    <ChevronDown size={14} className="text-[#737373]" />
                  ) : (
                    <ChevronRight size={14} className="text-[#737373]" />
                  )}
                </button>
                {expandedNav.gettingStarted && (
                  <div className="ml-3 pl-2.5 border-l border-[#e5e5e5] mt-1 space-y-1">
                    <a
                      href="#introduction"
                      className={`block px-3 py-1.5 rounded-full ${
                        activeSection === "introduction"
                          ? "bg-[#fafafa] text-[#000000] font-medium"
                          : "text-[#737373]"
                      }`}
                    >
                      Introduction
                    </a>
                    <a href="#quickstart" className="block px-3 py-1.5 text-[#737373] rounded-full">
                      Core Architecture
                    </a>
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleNav("python")}
                  className="w-full flex items-center justify-between px-3 py-2 text-[#000000] rounded-full cursor-pointer font-medium"
                >
                  <span>Python (pip &amp; poetry)</span>
                  {expandedNav.python ? (
                    <ChevronDown size={14} className="text-[#737373]" />
                  ) : (
                    <ChevronRight size={14} className="text-[#737373]" />
                  )}
                </button>
                {expandedNav.python && (
                  <div className="ml-3 pl-2.5 border-l border-[#e5e5e5] mt-1 space-y-1">
                    <a
                      href="#python-pip"
                      className={`block px-3 py-1.5 rounded-full ${
                        activeSection === "python-pip"
                          ? "bg-[#fafafa] text-[#000000] font-medium"
                          : "text-[#737373]"
                      }`}
                    >
                      pip outdated
                    </a>
                    <a href="#python-pip" className="block px-3 py-1.5 text-[#737373] rounded-full">
                      pip install --upgrade
                    </a>
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleNav("nodejs")}
                  className="w-full flex items-center justify-between px-3 py-2 text-[#000000] rounded-full cursor-pointer font-medium"
                >
                  <span>Node.js ecosystem</span>
                  {expandedNav.nodejs ? (
                    <ChevronDown size={14} className="text-[#737373]" />
                  ) : (
                    <ChevronRight size={14} className="text-[#737373]" />
                  )}
                </button>
                {expandedNav.nodejs && (
                  <div className="ml-3 pl-2.5 border-l border-[#e5e5e5] mt-1 space-y-1">
                    <a
                      href="#nodejs-npm"
                      className={`block px-3 py-1.5 rounded-full ${
                        activeSection === "nodejs-npm"
                          ? "bg-[#fafafa] text-[#000000] font-medium"
                          : "text-[#737373]"
                      }`}
                    >
                      npm outdated &amp; update
                    </a>
                    <a href="#nodejs-npm" className="block px-3 py-1.5 text-[#737373] rounded-full">
                      pnpm &amp; yarn
                    </a>
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleNav("rustGo")}
                  className="w-full flex items-center justify-between px-3 py-2 text-[#000000] rounded-full cursor-pointer font-medium"
                >
                  <span>Rust &amp; Go</span>
                  {expandedNav.rustGo ? (
                    <ChevronDown size={14} className="text-[#737373]" />
                  ) : (
                    <ChevronRight size={14} className="text-[#737373]" />
                  )}
                </button>
                {expandedNav.rustGo && (
                  <div className="ml-3 pl-2.5 border-l border-[#e5e5e5] mt-1 space-y-1">
                    <a
                      href="#rust-cargo"
                      className={`block px-3 py-1.5 rounded-full ${
                        activeSection === "rust-cargo"
                          ? "bg-[#fafafa] text-[#000000] font-medium"
                          : "text-[#737373]"
                      }`}
                    >
                      cargo outdated &amp; update
                    </a>
                    <a
                      href="#go-modules"
                      className={`block px-3 py-1.5 rounded-full ${
                        activeSection === "go-modules"
                          ? "bg-[#fafafa] text-[#000000] font-medium"
                          : "text-[#737373]"
                      }`}
                    >
                      go get -u &amp; go mod tidy
                    </a>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-[#e5e5e5] mt-4">
                <a
                  href="#next-steps"
                  className={`block px-3 py-2 rounded-full ${
                    activeSection === "next-steps"
                      ? "bg-[#fafafa] text-[#000000] font-medium"
                      : "text-[#737373]"
                  }`}
                >
                  Reference &amp; Safety
                </a>
              </div>
            </nav>
          </aside>
        )}

        {/* Center Article Reading Column */}
        <main className="flex-1 min-w-0 px-4 py-8 sm:px-6 md:px-12 md:py-12 max-w-[720px] mx-auto">
          <div className="pb-6 border-b border-[#e5e5e5] mb-10">
            <h1 className="font-display text-[28px] sm:text-[36px] font-medium text-[#000000] leading-[1.15]">
              Quickstart for Package Updates
            </h1>
            <p className="text-base text-[#737373] mt-3 leading-[1.5]">
              Inspect outdated dependencies, upgrade packages, and lock telemetry across all your project runtimes.
            </p>
          </div>

          <section id="introduction" className="space-y-4 mb-14 scroll-mt-32">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Introduction
              </h2>
              <a href="#introduction" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <p className="text-base leading-[1.5] text-[#525252]">
              In modern software projects, packages frequently release security patches, performance improvements, and bug fixes. PackPort connects with your background agent (<code className="text-[#000000] font-mono bg-[#fafafa] px-1.5 py-0.5 rounded-[6px] border border-[#e5e5e5] text-sm">packport-agent</code>) to run package manager audits and keep versions up to date.
            </p>

            <p className="text-base leading-[1.5] text-[#525252]">
              From this guide, you will learn the standard CLI commands to check which packages are outdated, how to inspect differences in JSON format, and how to safely perform upgrades without breaking production lockfiles.
            </p>
          </section>

          <section id="quickstart" className="space-y-6 mb-14 scroll-mt-32">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Quickstart commands
              </h2>
              <a href="#quickstart" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#000000] text-[#ffffff] text-xs font-medium flex items-center justify-center shrink-0 mt-0.5">
                  1
                </span>
                <div>
                  <p className="text-base font-medium text-[#000000]">
                    Link your local machine using your Agent Code
                  </p>
                  <p className="text-sm text-[#737373] mt-0.5">
                    Copy your unique Agent Code from the Dashboard profile and pair your machine.
                  </p>
                </div>
              </div>

              <div className="ml-9 rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e5e5] bg-[#fafafa] text-xs font-mono text-[#737373]">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f56]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#27c93f]" />
                    <span className="ml-2">Terminal</span>
                  </div>
                  <button
                    onClick={() => handleCopy("packport link <your-agent-code> && packport start", "agent-sync")}
                    className="flex items-center gap-1 text-[#000000] cursor-pointer"
                  >
                    {copiedId === "agent-sync" ? (
                      <>
                        <Check size={13} />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy size={13} className="text-[#737373]" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-4 font-mono text-sm text-[#000000] select-all overflow-x-auto space-y-1">
                  <div className="text-[#a3a3a3] select-none"># 1. Link machine once</div>
                  <div>$ packport link &lt;your-agent-code&gt;</div>
                  <div className="pt-2 text-[#a3a3a3] select-none"># 2. Start telemetry daemon</div>
                  <div>$ packport start</div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#000000] text-[#ffffff] text-xs font-medium flex items-center justify-center shrink-0 mt-0.5">
                  2
                </span>
                <div>
                  <p className="text-base font-medium text-[#000000]">
                    Inspect outdated packages in your active environment
                  </p>
                  <p className="text-sm text-[#737373] mt-0.5">
                    Execute the language-specific inspection commands below.
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section id="python-pip" className="space-y-5 mb-14 scroll-mt-32 border-t border-[#e5e5e5] pt-8">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Python (pip &amp; poetry)
              </h2>
              <a href="#python-pip" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <p className="text-base text-[#525252] leading-[1.5]">
              Python packages managed by <code className="text-[#000000] font-mono bg-[#fafafa] px-1.5 py-0.5 rounded-[6px] border border-[#e5e5e5] text-sm">pip</code> can report their versions directly as JSON:
            </p>

            {[
              {
                title: "Check Outdated Packages (JSON Format)",
                cmd: "python3 -m pip list --outdated --format=json",
                id: "py-check",
              },
              {
                title: "Upgrade Specific Package to Latest",
                cmd: "python3 -m pip install --upgrade <package_name>",
                id: "py-up",
              },
            ].map((block) => (
              <div key={block.id} className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e5e5] bg-[#fafafa] text-xs font-mono text-[#737373]">
                  <span>{block.title}</span>
                  <button
                    onClick={() => handleCopy(block.cmd, block.id)}
                    className="flex items-center gap-1 text-[#000000] cursor-pointer"
                  >
                    {copiedId === block.id ? <Check size={13} /> : <Copy size={13} className="text-[#737373]" />}
                    <span>{copiedId === block.id ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="p-4 font-mono text-sm text-[#000000] select-all overflow-x-auto">
                  <span className="text-[#a3a3a3] select-none mr-2">$</span>
                  {block.cmd}
                </div>
              </div>
            ))}
          </section>

          <section id="nodejs-npm" className="space-y-5 mb-14 scroll-mt-32 border-t border-[#e5e5e5] pt-8">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Node.js (npm, pnpm, yarn, bun)
              </h2>
              <a href="#nodejs-npm" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <p className="text-base text-[#525252] leading-[1.5]">
              In Node.js applications, use <code className="text-[#000000] font-mono bg-[#fafafa] px-1.5 py-0.5 rounded-[6px] border border-[#e5e5e5] text-sm">npm outdated</code> to view the currently installed version versus the maximum allowed by your <code className="font-mono text-sm text-[#000000]">package.json</code>:
            </p>

            {[
              {
                title: "Check npm Dependencies",
                cmd: "npm outdated --json",
                id: "npm-out",
              },
              {
                title: "Interactive Major Upgrade (npm-check-updates)",
                cmd: "npx npm-check-updates -u && npm install",
                id: "ncu",
              },
            ].map((block) => (
              <div key={block.id} className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e5e5] bg-[#fafafa] text-xs font-mono text-[#737373]">
                  <span>{block.title}</span>
                  <button
                    onClick={() => handleCopy(block.cmd, block.id)}
                    className="flex items-center gap-1 text-[#000000] cursor-pointer"
                  >
                    {copiedId === block.id ? <Check size={13} /> : <Copy size={13} className="text-[#737373]" />}
                    <span>{copiedId === block.id ? "Copied" : "Copy"}</span>
                  </button>
                </div>
                <div className="p-4 font-mono text-sm text-[#000000] select-all overflow-x-auto">
                  <span className="text-[#a3a3a3] select-none mr-2">$</span>
                  {block.cmd}
                </div>
              </div>
            ))}
          </section>

          <section id="rust-cargo" className="space-y-5 mb-14 scroll-mt-32 border-t border-[#e5e5e5] pt-8">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Rust (cargo)
              </h2>
              <a href="#rust-cargo" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <div className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e5e5] bg-[#fafafa] text-xs font-mono text-[#737373]">
                <span>Cargo Update</span>
                <button
                  onClick={() => handleCopy("cargo update", "cargo-up")}
                  className="flex items-center gap-1 text-[#000000] cursor-pointer"
                >
                  {copiedId === "cargo-up" ? <Check size={13} /> : <Copy size={13} className="text-[#737373]" />}
                  <span>{copiedId === "cargo-up" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-4 font-mono text-sm text-[#000000] select-all overflow-x-auto">
                <span className="text-[#a3a3a3] select-none mr-2">$</span>
                cargo update
              </div>
            </div>
          </section>

          <section id="go-modules" className="space-y-5 mb-14 scroll-mt-32 border-t border-[#e5e5e5] pt-8">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Go (modules)
              </h2>
              <a href="#go-modules" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <div className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#e5e5e5] bg-[#fafafa] text-xs font-mono text-[#737373]">
                <span>Update Go Modules</span>
                <button
                  onClick={() => handleCopy("go get -u ./... && go mod tidy", "go-up")}
                  className="flex items-center gap-1 text-[#000000] cursor-pointer"
                >
                  {copiedId === "go-up" ? <Check size={13} /> : <Copy size={13} className="text-[#737373]" />}
                  <span>{copiedId === "go-up" ? "Copied" : "Copy"}</span>
                </button>
              </div>
              <div className="p-4 font-mono text-sm text-[#000000] select-all overflow-x-auto">
                <span className="text-[#a3a3a3] select-none mr-2">$</span>
                go get -u ./... &amp;&amp; go mod tidy
              </div>
            </div>
          </section>

          <section id="next-steps" className="space-y-5 mb-16 scroll-mt-32 border-t border-[#e5e5e5] pt-8">
            <div className="flex items-center gap-2 group">
              <h2 className="font-display text-2xl font-semibold text-[#000000]">
                Next steps &amp; best practices
              </h2>
              <a href="#next-steps" className="opacity-0 group-hover:opacity-100 text-[#a3a3a3] hover:text-[#000000]">
                <LinkIcon size={16} />
              </a>
            </div>

            <div className="rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#000000] text-base font-medium">
                <ShieldCheck size={18} />
                <span>Verification &amp; Lockfile Hygiene</span>
              </div>
              <ul className="text-sm text-[#525252] space-y-2 list-disc list-inside leading-[1.5]">
                <li>Always run your automated test suite prior to committing version upgrades.</li>
                <li>Ensure lockfiles (<code className="font-mono text-[#000000]">package-lock.json</code>, <code className="font-mono text-[#000000]">poetry.lock</code>, <code className="font-mono text-[#000000]">Cargo.lock</code>) are checked into version control.</li>
                <li>Use PackPort&apos;s telemetry agent to automatically monitor outdated packages across team machines.</li>
              </ul>
            </div>
          </section>
        </main>

        {/* Right Sidebar: In this article */}
        <aside className="w-60 shrink-0 p-6 hidden lg:block sticky top-28 h-[calc(100vh-7rem)] overflow-y-auto">
          <div className="mb-6">
            <button
              onClick={() => handleCopy(fullMarkdownDoc, "copy-md")}
              className="w-full flex items-center justify-between px-4 py-2 rounded-full bg-[#ffffff] border border-[#d4d4d4] text-xs font-medium text-[#000000] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Copy size={13} className="text-[#737373]" />
                <span>Copy as Markdown</span>
              </span>
              {copiedId === "copy-md" && <Check size={13} />}
            </button>
          </div>

          <h3 className="text-xs font-medium text-[#737373] uppercase tracking-wider mb-3">
            In this article
          </h3>

          <ul className="space-y-2 text-xs">
            {filteredTocItems.map((item) => (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  className={`block py-0.5 transition-colors ${
                    activeSection === item.id
                      ? "text-[#000000] font-medium underline underline-offset-4"
                      : "text-[#737373]"
                  }`}
                >
                  {item.label}
                </a>
              </li>
            ))}
            {filteredTocItems.length === 0 && (
              <li className="text-xs text-[#a3a3a3] py-2">
                No matching sections found.
              </li>
            )}
          </ul>

          <div className="mt-8 pt-6 border-t border-[#e5e5e5] text-xs text-[#737373]">
            <a
              href="https://github.com/ShauryaG05/PackPort"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between underline py-1"
            >
              <span>View on GitHub</span>
              <ExternalLink size={12} />
            </a>
          </div>
        </aside>
      </div>
    </div>
  );
}

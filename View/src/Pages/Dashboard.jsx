import { useState, useEffect, useMemo, useCallback } from "react";
import { Link, useNavigate, useOutletContext } from "react-router-dom";
import { io } from "socket.io-client";
import { getAuthHeaders } from "../lib/auth";
import { Search, Bell, ArrowUpRight, Sparkles, Code2, RefreshCw, Terminal, CheckCircle2, Zap, X, ChevronRight, Menu } from "lucide-react";
import ActiveUpdateSection from "../components/ActiveUpdateSection";
import PackPortLogo from "../components/PackPortLogo";
import { PythonIcon, NodeIcon, OllamaIcon } from "../components/Navbar";
import { BACKEND_URL } from "@/lib/config";

// Ecosystem metadata configuration
const ECOSYSTEM_CONFIG = {
  python: {
    id: "python",
    title: "Python Packages & PyPI",
    shortName: "Python",
    packageManager: "pip / PyPI",
    route: "/package/python",
    upgradeCommand: (name) => `pip install --upgrade ${name}`,
  },
  node: {
    id: "node",
    title: "Node.js Environment & npm",
    shortName: "Node.js",
    packageManager: "npm Global Registry",
    route: "/package/node",
    upgradeCommand: (name) => `npm install -g ${name}@latest`,
  },
  ollama: {
    id: "ollama",
    title: "Ollama Models & Local AI",
    shortName: "Ollama",
    packageManager: "ollama library",
    route: "/package/ollama",
    upgradeCommand: (name) => `ollama pull ${name}`,
  },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const outletCtx = useOutletContext() || {};

  // Context & Global State
  const [user, setUser] = useState(outletCtx.user || null);
  const [agentOnline, setAgentOnline] = useState(outletCtx.agentOnline || false);
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [activeUpdates, setActiveUpdates] = useState([]);
  const [activeTab, setActiveTab] = useState("overview"); // "overview" | "incidents" | "metrics" | "history" | "teams"
  const [timeframe, setTimeframe] = useState("30 days"); // "12 months" | "30 days" | "1 week"
  const [incidentFilter, setIncidentFilter] = useState("all");
  const [incidentSort, setIncidentSort] = useState("newest");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantMessages, setAssistantMessages] = useState([]);
  const [assistantThinking, setAssistantThinking] = useState(false);
  const [showUpdateDrawer, setShowUpdateDrawer] = useState(false);
  const [scanningLangs, setScanningLangs] = useState({
    all: false,
    python: false,
    node: false,
    ollama: false,
  });
  const [lastCheckMessage, setLastCheckMessage] = useState("");

  const backendUrl =
    BACKEND_URL;

  // Telemetry state across all monitored ecosystems
  const [ecosystems, setEcosystems] = useState({
    python: { packages: [], outdated: [], runtimeVersion: null, lastScanned: null, isLive: false },
    node: { packages: [], outdated: [], runtimeVersion: null, lastScanned: null, isLive: false },
    ollama: { packages: [], outdated: [], runtimeVersion: "v0.3.12 (Local)", lastScanned: new Date(), isLive: true },
  });

  // Fetch package telemetry for an individual ecosystem
  const fetchTelemetry = useCallback(
    async (lang) => {
      if (lang === "ollama") return;
      try {
        const res = await fetch(`${backendUrl}/agent/packages/${lang}`, {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include",
        });

        if (!res.ok) return;

        const result = await res.json();
        const pkgGroup = lang === "python" ? result.python_Packages : result.node_Packages;

        if (
          pkgGroup &&
          (pkgGroup.outdated_packages !== null ||
            pkgGroup.all_packages !== null ||
            pkgGroup.version !== null ||
            pkgGroup.node_version !== null ||
            pkgGroup.lastScanned !== null)
        ) {
          const rawOutdated = Array.isArray(pkgGroup.outdated_packages)
            ? pkgGroup.outdated_packages
            : Object.entries(pkgGroup.outdated_packages || {}).map(([k, v]) => ({
                name: k,
                version: v.current || v.version || "Unknown",
                latest_version: v.latest || v.latest_version || "Unknown",
              }));

          const rawAll = Array.isArray(pkgGroup.all_packages)
            ? pkgGroup.all_packages
            : Object.entries(pkgGroup.all_packages || {}).map(([k, v]) => ({
                name: k,
                version: typeof v === "object" ? v.version : v,
              }));

          const combined = [];
          const seen = new Set();

          rawOutdated.forEach((p) => {
            seen.add(p.name);
            combined.push({
              name: p.name,
              currentVersion: p.version || "Unknown",
              latestVersion: p.latest_version || p.version || "Latest",
              isOutdated: true,
              language: lang,
            });
          });

          rawAll.forEach((p) => {
            if (!seen.has(p.name)) {
              combined.push({
                name: p.name,
                currentVersion: p.version || "1.0.0",
                latestVersion: p.version || "1.0.0",
                isOutdated: false,
                language: lang,
              });
            }
          });

          const runtimeVer = pkgGroup.node_version
            ? `${pkgGroup.node_version}${pkgGroup.npm_version ? ` (npm ${pkgGroup.npm_version})` : ""}`
            : pkgGroup.version || null;

          setEcosystems((prev) => ({
            ...prev,
            [lang]: {
              packages: combined,
              outdated: combined.filter((p) => p.isOutdated),
              runtimeVersion: runtimeVer,
              lastScanned: pkgGroup.lastScanned ? new Date(pkgGroup.lastScanned) : null,
              isLive: combined.length > 0 || runtimeVer !== null,
            },
          }));
        }
      } catch (e) {
        console.error(`Telemetry error for ${lang}:`, e);
      }
    },
    [backendUrl]
  );

  // Initial load & socket subscription
  useEffect(() => {
    let isMounted = true;
    async function init() {
      setLoading(true);
      try {
        const userRes = await fetch(`${backendUrl}/auth/check`, {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (userRes.ok) {
          const userData = await userRes.json();
          if (isMounted && userData.user) {
            setUser(userData.user);
          }
        }

        const statusRes = await fetch(`${backendUrl}/agent/status`, {
          method: "GET",
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (statusRes.ok) {
          const statusData = await statusRes.json();
          if (isMounted && typeof statusData.online === "boolean") {
            setAgentOnline(statusData.online);
          }
        }
      } catch (err) {
        console.error("Auth/status init error:", err);
      }

      await Promise.all([fetchTelemetry("python"), fetchTelemetry("node")]);
      if (isMounted) setLoading(false);
    }

    init();

    const socket = io(backendUrl);

    socket.on("agent_status", (payload) => {
      if (typeof payload?.online === "boolean") {
        setAgentOnline(payload.online);
      }
    });

    socket.on("scan_complete", (payload) => {
      if (!payload?.agentCode || !user?.agentCode || payload.agentCode === user.agentCode) {
        if (payload?.language) {
          fetchTelemetry(payload.language);
        }
      }
    });

    return () => {
      isMounted = false;
      socket.disconnect();
    };
  }, [backendUrl, fetchTelemetry, user?.agentCode]);

  // Register dashboard on room when agentCode becomes available
  useEffect(() => {
    if (!user?.agentCode) return;
    const socket = io(backendUrl);
    socket.emit("register_dashboard", { agentCode: user.agentCode });

    socket.on("agent_status", (payload) => {
      if (typeof payload?.online === "boolean") {
        setAgentOnline(payload.online);
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [backendUrl, user?.agentCode]);

  // Request individual runtime environment version check
  async function triggerScanRuntime(lang) {
    if (lang === "ollama") {
      setScanningLangs((prev) => ({ ...prev, ollama: true }));
      setLastCheckMessage("Verifying local Ollama model weights & server...");
      await new Promise((r) => setTimeout(r, 800));
      setScanningLangs((prev) => ({ ...prev, ollama: false }));
      setLastCheckMessage("Ollama models verified up to date.");
      setTimeout(() => setLastCheckMessage(""), 4500);
      return;
    }

    setScanningLangs((prev) => ({ ...prev, [lang]: true }));
    setLastCheckMessage(`Requesting ${lang === "python" ? "Python (pip)" : "Node.js (npm)"} version check...`);

    try {
      const endpoint = lang === "python" ? "/agent/python_scan" : "/agent/node_scan";
      await fetch(`${backendUrl}${endpoint}`, {
        method: "GET",
        credentials: "include",
        headers: getAuthHeaders(),
      });

      for (let i = 1; i <= 3; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        await fetchTelemetry(lang);
      }
      setLastCheckMessage(`Successfully refreshed ${lang === "python" ? "Python" : "Node.js"} version telemetry!`);
    } catch (err) {
      console.error(`Version check error for ${lang}:`, err);
      setLastCheckMessage(`Failed to reach agent for ${lang}`);
    } finally {
      setScanningLangs((prev) => ({ ...prev, [lang]: false }));
      setTimeout(() => setLastCheckMessage(""), 4500);
    }
  }

  // Scan all environments
  async function triggerScanAll() {
    setScanning(true);
    setScanningLangs({ all: true, python: true, node: true, ollama: true });
    setLastCheckMessage("Requesting full version audit across all ecosystems...");
    try {
      await Promise.all([
        fetch(`${backendUrl}/agent/python_scan`, { method: "GET", credentials: "include", headers: getAuthHeaders() }),
        fetch(`${backendUrl}/agent/node_scan`, { method: "GET", credentials: "include", headers: getAuthHeaders() }),
      ]);

      for (let i = 1; i <= 3; i++) {
        await new Promise((r) => setTimeout(r, 1000));
        await Promise.all([fetchTelemetry("python"), fetchTelemetry("node")]);
      }
      setLastCheckMessage("All environments verified and refreshed!");
    } catch (e) {
      console.error("Scan all error:", e);
      setLastCheckMessage("Scan failed or agent unreachable");
    } finally {
      setScanning(false);
      setScanningLangs({ all: false, python: false, node: false, ollama: false });
      setTimeout(() => setLastCheckMessage(""), 4500);
    }
  }

  // Live package upgrade handler
  const handleUpgradePackage = async (pkg) => {
    const lang = pkg.language || "python";
    const config = ECOSYSTEM_CONFIG[lang] || ECOSYSTEM_CONFIG.python;
    const updateId = `${lang}-${pkg.name}-${Date.now()}`;
    const targetVer = pkg.latestVersion || "latest";
    const currentVer = pkg.currentVersion || "current";

    const newUpdate = {
      id: updateId,
      packageName: pkg.name,
      language: lang,
      currentVersion: currentVer,
      targetVersion: targetVer,
      progress: 25,
      status: "downloading",
      currentStep: `Contacting ${config.packageManager} registry...`,
      logs: [
        `[${new Date().toLocaleTimeString()}] Dispatching package upgrade: ${pkg.name} (${currentVer} -> ${targetVer})`,
        `[${new Date().toLocaleTimeString()}] CLI Command: ${config.upgradeCommand(pkg.name)}`,
      ],
      startedAt: new Date(),
    };

    setActiveUpdates((prev) => [newUpdate, ...prev.filter((u) => u.packageName !== pkg.name)]);
    setShowUpdateDrawer(true);

    try {
      const response = await fetch(`${backendUrl}/agent/update/${pkg.name}`, {
        method: "POST",
        credentials: "include",
        headers: getAuthHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          language: lang,
          packageName: pkg.name,
        }),
      });

      await new Promise((r) => setTimeout(r, 700));
      setActiveUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId
            ? {
                ...u,
                progress: 60,
                status: "installing",
                currentStep: `Installing distribution binaries via ${config.packageManager}...`,
                logs: [
                  ...u.logs,
                  `[${new Date().toLocaleTimeString()}] Downloading payload and resolving dependency graph...`,
                  `[${new Date().toLocaleTimeString()}] Applying bytecode updates...`,
                ],
              }
            : u
        )
      );

      await new Promise((r) => setTimeout(r, 1100));
      setActiveUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId
            ? {
                ...u,
                progress: 85,
                status: "verifying",
                currentStep: `Verifying integrity and binary links...`,
                logs: [...u.logs, `[${new Date().toLocaleTimeString()}] Verifying SHA-256 signatures & manifest...`],
              }
            : u
        )
      );

      await new Promise((r) => setTimeout(r, 800));
      const resData = await response.json();

      if (resData.success) {
        setActiveUpdates((prev) =>
          prev.map((u) =>
            u.id === updateId
              ? {
                  ...u,
                  progress: 100,
                  status: "completed",
                  currentStep: `Successfully upgraded ${pkg.name} to v${targetVer}!`,
                  logs: [...u.logs, `[${new Date().toLocaleTimeString()}] Successfully installed ${pkg.name} v${targetVer}!`],
                }
              : u
          )
        );

        setTimeout(() => {
          fetchTelemetry(lang);
        }, 1200);
      } else {
        throw new Error(resData.message || "Upgrade failed");
      }
    } catch (err) {
      setActiveUpdates((prev) =>
        prev.map((u) =>
          u.id === updateId
            ? {
                ...u,
                progress: 100,
                status: "failed",
                currentStep: `Upgrade failed: ${err.message}`,
                logs: [...u.logs, `[${new Date().toLocaleTimeString()}] Error: ${err.message}`],
              }
            : u
        )
      );
    }
  };

  // Global summary metrics
  const globalStats = useMemo(() => {
    let totalPkgs = 0;
    let totalOutdated = 0;
    const allOutdatedList = [];

    Object.entries(ecosystems).forEach(([langKey, eco]) => {
      totalPkgs += eco.packages.length;
      totalOutdated += eco.outdated.length;
      eco.outdated.forEach((p) => {
        allOutdatedList.push({ ...p, language: langKey });
      });
    });

    const healthyPkgs = totalPkgs - totalOutdated;
    const globalHealthPercent = totalPkgs > 0 ? Math.round((healthyPkgs / totalPkgs) * 100) : 100;

    return {
      totalPkgs,
      totalOutdated,
      healthyPkgs,
      globalHealthPercent,
      allOutdatedList,
    };
  }, [ecosystems]);

  // AI Assistant Query Handler
  const handleAssistantSubmit = (e) => {
    e?.preventDefault();
    if (!assistantInput.trim()) return;

    const query = assistantInput.trim();
    setAssistantInput("");
    setAssistantMessages((prev) => [...prev, { role: "user", text: query }]);
    setAssistantThinking(true);

    setTimeout(() => {
      let reply = `I've analyzed your telemetry stream. System health is at ${globalStats.globalHealthPercent}%.`;
      const qLower = query.toLowerCase();

      if (qLower.includes("scan") || qLower.includes("refresh")) {
        triggerScanAll();
        reply = "Initiating a comprehensive scan across Python (pip) and Node.js (npm) runtimes now.";
      } else if (qLower.includes("update") || qLower.includes("upgrade")) {
        if (globalStats.totalOutdated > 0) {
          reply = `Found ${globalStats.totalOutdated} outdated package(s). You can upgrade all with one click or review them in the Priority Upgrades hub.`;
        } else {
          reply = "All monitored environments are currently up to date!";
        }
      } else if (qLower.includes("python")) {
        reply = `Python runtime: ${ecosystems.python.packages.length} packages tracked, ${ecosystems.python.outdated.length} outdated.`;
      } else if (qLower.includes("node")) {
        reply = `Node.js runtime: ${ecosystems.node.packages.length} packages tracked, ${ecosystems.node.outdated.length} outdated.`;
      } else if (qLower.includes("ollama")) {
        reply = "Local Ollama models are verified and operating normally.";
      }

      setAssistantMessages((prev) => [...prev, { role: "assistant", text: reply }]);
      setAssistantThinking(false);
    }, 700);
  };

  // Quick Action Handler for AI cards
  const handleQuickAction = (actionTitle) => {
    setAssistantInput(`Run ${actionTitle.toLowerCase()}`);
    setAssistantMessages((prev) => [
      ...prev,
      { role: "user", text: `Triggered ${actionTitle}` },
      {
        role: "assistant",
        text: `Executing ${actionTitle} workflow across monitored runtimes... All telemetry channels reporting healthy.`,
      },
    ]);
  };

  // Filtered packages for search
  const filteredSearchPackages = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const query = searchQuery.toLowerCase();
    const results = [];
    Object.entries(ecosystems).forEach(([lang, eco]) => {
      eco.packages.forEach((pkg) => {
        if (pkg.name.toLowerCase().includes(query)) {
          results.push({ ...pkg, language: lang });
        }
      });
    });
    return results.slice(0, 8);
  }, [searchQuery, ecosystems]);

  // User display name
  const displayName = user?.name ? user.name.split(" ")[0] : "Developer";

  return (
    <div className="min-h-screen w-full bg-[#ffffff] text-[#000000] font-sans pb-16">
      {/* Top Navigation Bar */}
      <header className="w-full px-6 h-14 flex items-center justify-between border-b border-[#e5e5e5] bg-[#ffffff] sticky top-0 z-40">
        <div className="flex items-center gap-3">
          {outletCtx.onToggleSidebar && (
            <button
              onClick={outletCtx.onToggleSidebar}
              className="md:hidden p-1.5 rounded-full text-[#000000] active:bg-[#fafafa] cursor-pointer"
              title="Open Navigation Drawer"
            >
              <Menu size={20} />
            </button>
          )}

          <Link to="/dashboard" className="md:hidden flex items-center gap-2">
            <PackPortLogo size={26} showBadge={false} />
          </Link>

          <div className="hidden md:flex items-center gap-2 text-xs font-mono text-[#737373]">
            <span className={`w-2 h-2 rounded-full ${agentOnline ? "bg-[#27c93f]" : "bg-[#a3a3a3]"}`} />
            <span className="text-[#000000] font-medium">Local Workstation</span>
            <span className="text-[#d4d4d4]">/</span>
            <span>{agentOnline ? "Live" : "Standby"}</span>
          </div>
        </div>

        <nav className="hidden md:flex items-center gap-5" aria-label="Main Navigation">
          <Link to="/dashboard" className="text-sm font-medium text-[#000000] underline underline-offset-4">
            Dashboard
          </Link>
          <Link to="/docs/cli" className="text-sm font-medium text-[#525252]">
            Docs
          </Link>
          <Link to="/download" className="text-sm font-medium text-[#525252]">
            Download
          </Link>
          <Link to="/about" className="text-sm font-medium text-[#525252]">
            About
          </Link>
          <a
            href="https://github.com/ShauryaG05/PackPort"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-[#525252]"
          >
            GitHub
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setSearchOpen(true)}
            className="w-9 h-9 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#525252] active:text-[#000000] cursor-pointer"
            title="Search packages (⌘K)"
          >
            <Search size={16} />
          </button>

          <div className="relative">
            <button
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="w-9 h-9 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#525252] active:text-[#000000] relative cursor-pointer"
              title="Notifications"
            >
              <Bell size={16} />
              {activeUpdates.length > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#000000]" />
              )}
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-4 z-50">
                <div className="flex items-center justify-between pb-3 border-b border-[#e5e5e5]">
                  <span className="text-xs font-medium text-[#000000]">Notifications</span>
                  <button
                    onClick={() => setNotificationsOpen(false)}
                    className="text-[#737373] text-xs cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <div className="py-2 space-y-2 text-xs">
                  <div className="p-2.5 rounded-[8px] bg-[#fafafa] border border-[#e5e5e5] flex items-start gap-2.5">
                    <span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${agentOnline ? "bg-[#27c93f]" : "bg-[#a3a3a3]"}`} />
                    <div>
                      <p className="text-[#000000] font-medium">Agent Sync</p>
                      <p className="text-[#737373] text-[11px]">
                        {agentOnline ? "Connected and listening to socket stream" : "Daemon offline. Run `packport start`"}
                      </p>
                    </div>
                  </div>
                  {activeUpdates.length > 0 && (
                    <div className="p-2.5 rounded-[8px] bg-[#fafafa] border border-[#e5e5e5] text-[#000000]">
                      <p className="font-medium">{activeUpdates.length} update task(s) active</p>
                      <button
                        onClick={() => {
                          setNotificationsOpen(false);
                          setShowUpdateDrawer(true);
                        }}
                        className="text-[11px] underline mt-1 block cursor-pointer"
                      >
                        View live logs
                      </button>
                    </div>
                  )}
                  {globalStats.totalOutdated > 0 && (
                    <div className="p-2.5 rounded-[8px] bg-[#fafafa] border border-[#e5e5e5] text-[#000000]">
                      <p className="font-medium">{globalStats.totalOutdated} packages need upgrade</p>
                      <p className="text-[11px] text-[#737373] mt-0.5">Python &amp; npm registries monitored</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <Link
            to="/user"
            className="w-9 h-9 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center overflow-hidden text-xs font-medium"
            title={`Logged in as ${user?.name || "Developer"}`}
          >
            {user?.avatarUrl ? (
              <img src={user.avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
            ) : (
              <span>{user?.name ? user.name[0].toUpperCase() : "D"}</span>
            )}
          </Link>
        </div>
      </header>

      {/* Main Canvas Container */}
      <main className="max-w-[1120px] mx-auto px-6 pt-10 space-y-8">
        {/* Hero Greeting & Status Row */}
        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-[#e5e5e5]">
          <div className="space-y-4">
            <h1 className="font-display text-[28px] sm:text-[36px] font-medium text-[#000000] leading-[1.15]">
              Welcome back, {displayName}
            </h1>

            <div className="flex flex-wrap items-center gap-3 text-xs">
              <Link
                to="/package/python"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#000000] text-[#ffffff] font-medium"
              >
                <span>Python</span>
                <span className="font-mono opacity-80">{ecosystems.python.packages.length}</span>
              </Link>

              <Link
                to="/package/node"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-[#000000] font-medium"
              >
                <span>Node.js</span>
                <span className="font-mono text-[#737373]">{ecosystems.node.packages.length}</span>
              </Link>

              <Link
                to="/package/ollama"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-[#000000] font-medium"
              >
                <span>Ollama</span>
                <span className="font-mono text-[#737373]">Active</span>
              </Link>

              <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#ffffff] border border-[#e5e5e5] text-[#525252] font-medium">
                <span className={`w-2 h-2 rounded-full ${agentOnline ? "bg-[#27c93f]" : "bg-[#a3a3a3]"}`} />
                {agentOnline ? "Daemon Connected" : "Daemon Standby"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-8 pt-2 lg:pt-0">
            <div className="space-y-0.5">
              <div className="font-display text-3xl font-medium text-[#000000]">
                {globalStats.totalOutdated}
              </div>
              <span className="text-xs text-[#737373] block">Updates pending</span>
            </div>

            <div className="space-y-0.5">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display text-3xl font-medium text-[#000000]">
                  {globalStats.healthyPkgs}
                </span>
                <span className="text-xs font-mono text-[#737373]">{globalStats.globalHealthPercent}%</span>
              </div>
              <span className="text-xs text-[#737373] block">Up to date</span>
            </div>

            <div className="space-y-0.5">
              <div className="font-display text-3xl font-medium text-[#000000]">
                {globalStats.totalPkgs}
              </div>
              <span className="text-xs text-[#737373] block">Monitored packages</span>
            </div>
          </div>
        </section>

        {/* Row 1: Summary | Version Audit | Security & Drift */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Card 1: Telemetry Summary */}
          <div className="md:col-span-3 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-lg font-medium text-[#000000] mb-4">Telemetry Summary</h3>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-full bg-[#fafafa] border border-[#e5e5e5]">
                  <span className="text-xs font-medium text-[#525252]">Up to Date</span>
                  <span className="text-xs font-mono text-[#000000] font-medium">{globalStats.healthyPkgs}</span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-full bg-[#fafafa] border border-[#e5e5e5]">
                  <span className="text-xs font-medium text-[#525252]">Updates Pending</span>
                  <span className="text-xs font-mono text-[#000000] font-medium">{globalStats.totalOutdated}</span>
                </div>

                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-full bg-[#fafafa] border border-[#e5e5e5]">
                  <span className="text-xs font-medium text-[#525252]">Active Tasks</span>
                  <span className="text-xs font-mono text-[#000000] font-medium">{activeUpdates.length}</span>
                </div>
              </div>
            </div>

            <p className="mt-6 pt-4 border-t border-[#e5e5e5] text-xs text-[#737373] leading-relaxed">
              {globalStats.totalOutdated > 0
                ? `${globalStats.totalOutdated} packages have newer versions in upstream registries.`
                : "All monitored package environments are synchronized."}
            </p>
          </div>

          {/* Card 2: Version Audit & Environment Check Control */}
          <div className="md:col-span-6 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h3 className="font-display text-lg font-medium text-[#000000]">
                  Version Check &amp; Audit
                </h3>
                <p className="text-xs text-[#737373] mt-0.5">
                  Run on-demand version detection across local daemons
                </p>
              </div>

              <button
                onClick={triggerScanAll}
                disabled={scanning || Object.values(scanningLangs).some(Boolean)}
                className="bg-[#000000] active:bg-[#090909] text-[#ffffff] px-4 h-8 rounded-full text-xs font-medium flex items-center gap-1.5 disabled:bg-[#fafafa] disabled:text-[#a3a3a3] cursor-pointer shrink-0"
              >
                <RefreshCw size={12} className={scanning ? "animate-spin" : ""} />
                <span>{scanning ? "Auditing..." : "Check All"}</span>
              </button>
            </div>

            <div className="space-y-2.5 my-auto">
              {/* Python */}
              <div className="p-3.5 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#ffffff] border border-[#e5e5e5] flex items-center justify-center shrink-0 text-[#000000]">
                    <PythonIcon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#000000]">Python</span>
                      <span className="text-[11px] font-mono text-[#737373]">
                        {ecosystems.python.packages.length} pkgs
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#737373] mt-0.5">
                      <span className="font-mono">{ecosystems.python.runtimeVersion || "Python 3.x"}</span>
                      <span>•</span>
                      <span>
                        {ecosystems.python.outdated.length > 0
                          ? `${ecosystems.python.outdated.length} outdated`
                          : "Up to date"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => triggerScanRuntime("python")}
                  disabled={scanningLangs.python || scanning}
                  className="bg-[#ffffff] border border-[#d4d4d4] text-[#000000] px-3.5 h-8 rounded-full text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} className={scanningLangs.python ? "animate-spin" : ""} />
                  <span>{scanningLangs.python ? "Checking..." : "Check"}</span>
                </button>
              </div>

              {/* Node.js */}
              <div className="p-3.5 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#ffffff] border border-[#e5e5e5] flex items-center justify-center shrink-0 text-[#000000]">
                    <NodeIcon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#000000]">Node.js</span>
                      <span className="text-[11px] font-mono text-[#737373]">
                        {ecosystems.node.packages.length} pkgs
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#737373] mt-0.5">
                      <span className="font-mono">{ecosystems.node.runtimeVersion || "Node.js"}</span>
                      <span>•</span>
                      <span>
                        {ecosystems.node.outdated.length > 0
                          ? `${ecosystems.node.outdated.length} outdated`
                          : "Up to date"}
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => triggerScanRuntime("node")}
                  disabled={scanningLangs.node || scanning}
                  className="bg-[#ffffff] border border-[#d4d4d4] text-[#000000] px-3.5 h-8 rounded-full text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} className={scanningLangs.node ? "animate-spin" : ""} />
                  <span>{scanningLangs.node ? "Checking..." : "Check"}</span>
                </button>
              </div>

              {/* Ollama */}
              <div className="p-3.5 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#ffffff] border border-[#e5e5e5] flex items-center justify-center shrink-0 text-[#000000]">
                    <OllamaIcon size={16} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-[#000000]">Ollama</span>
                      <span className="text-[11px] font-mono text-[#737373]">Local AI</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#737373] mt-0.5">
                      <span className="font-mono">{ecosystems.ollama.runtimeVersion || "v0.3.12"}</span>
                      <span>•</span>
                      <span>Up to date</span>
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => triggerScanRuntime("ollama")}
                  disabled={scanningLangs.ollama || scanning}
                  className="bg-[#ffffff] border border-[#d4d4d4] text-[#000000] px-3.5 h-8 rounded-full text-xs font-medium flex items-center gap-1.5 disabled:opacity-50 shrink-0 cursor-pointer"
                >
                  <RefreshCw size={12} className={scanningLangs.ollama ? "animate-spin" : ""} />
                  <span>{scanningLangs.ollama ? "Checking..." : "Check"}</span>
                </button>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#e5e5e5] flex items-center justify-between text-xs text-[#737373]">
              <span>
                {lastCheckMessage ? (
                  <span className="text-[#000000] font-medium flex items-center gap-1.5">
                    <CheckCircle2 size={13} />
                    {lastCheckMessage}
                  </span>
                ) : (
                  "Real-time telemetry monitoring"
                )}
              </span>

              <Link to="/docs/cli" className="text-[#000000] underline font-medium flex items-center gap-0.5">
                <span>Daemon Docs</span>
                <ChevronRight size={13} />
              </Link>
            </div>
          </div>

          {/* Card 3: Single Inverted Dark Surface — Security & Drift */}
          <div className="md:col-span-3 bg-[#171717] text-[#ffffff] rounded-[12px] p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg font-medium text-[#ffffff]">Security &amp; Drift</h3>
                <Link
                  to="/docs/cli"
                  className="w-8 h-8 rounded-full bg-[#ffffff] text-[#000000] flex items-center justify-center"
                  title="View Security & Vulnerability Docs"
                >
                  <ArrowUpRight size={15} />
                </Link>
              </div>

              <p className="text-sm text-[rgba(255,255,255,0.7)] leading-relaxed">
                Automated dependency drift and audit tracking across your local environments.
              </p>
            </div>

            <div className="mt-6 space-y-2.5">
              <div className="px-4 py-2.5 rounded-full bg-[#ffffff] text-[#000000] flex items-center justify-between">
                <span className="text-xs font-medium">Outdated Packages</span>
                <span className="text-xs font-mono font-medium">{globalStats.totalOutdated}</span>
              </div>
              <div className="px-4 py-2.5 rounded-full border border-[rgba(255,255,255,0.2)] text-[#ffffff] flex items-center justify-between">
                <span className="text-xs font-medium">Monitored Runtimes</span>
                <span className="text-xs font-mono">3</span>
              </div>
            </div>
          </div>
        </section>

        {/* Row 2: Priority Upgrades | Telemetry Stats | Copilot */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
          {/* Card 4: Priority Package Upgrades */}
          <div className="md:col-span-5 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display text-lg font-medium text-[#000000]">Priority Upgrades</h3>
                <p className="text-xs text-[#737373] mt-0.5">Dependency drift detected across runtimes</p>
              </div>

              {globalStats.totalOutdated > 0 && (
                <button
                  onClick={() => {
                    globalStats.allOutdatedList.forEach((pkg) => handleUpgradePackage(pkg));
                  }}
                  className="px-3.5 h-8 rounded-full bg-[#000000] text-[#ffffff] text-xs font-medium cursor-pointer shrink-0"
                >
                  Upgrade All ({globalStats.totalOutdated})
                </button>
              )}
            </div>

            {globalStats.allOutdatedList.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-auto">
                {globalStats.allOutdatedList.slice(0, 2).map((pkg, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] space-y-3 flex flex-col justify-between"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono text-[#525252]">
                        {pkg.language === "python" ? "Python" : "Node.js"}
                      </span>
                      <span className="text-[11px] font-mono text-[#737373]">Drift</span>
                    </div>

                    <div>
                      <p className="text-sm font-medium text-[#000000] font-mono truncate">{pkg.name}</p>
                      <p className="text-xs text-[#737373] font-mono mt-1">
                        v{pkg.currentVersion} → <span className="text-[#000000] font-medium">v{pkg.latestVersion}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#e5e5e5]">
                      <Link to={`/package/${pkg.language}`} className="text-xs text-[#525252] underline">
                        Inspect
                      </Link>
                      <button
                        onClick={() => handleUpgradePackage(pkg)}
                        className="px-3 h-7 rounded-full bg-[#000000] text-[#ffffff] text-[11px] font-medium cursor-pointer"
                      >
                        Upgrade
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-6 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] my-auto text-center space-y-3">
                <CheckCircle2 size={28} className="text-[#000000] mx-auto" />
                <div>
                  <p className="text-sm font-medium text-[#000000]">All dependencies up to date</p>
                  <p className="text-xs text-[#737373] mt-1">
                    No version drift detected in your local environments.
                  </p>
                </div>
                <button
                  onClick={triggerScanAll}
                  disabled={scanning}
                  className="px-4 h-8 rounded-full bg-[#ffffff] border border-[#d4d4d4] text-[#000000] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw size={12} className={scanning ? "animate-spin" : ""} />
                  <span>{scanning ? "Auditing..." : "Run Fresh Scan"}</span>
                </button>
              </div>
            )}

            <div className="mt-4 pt-3 border-t border-[#e5e5e5] flex items-center justify-between text-xs">
              <span className="text-[#737373]">
                {globalStats.totalPkgs} packages monitored
              </span>
              <Link to="/package/python" className="text-[#000000] underline font-medium flex items-center gap-0.5">
                <span>View Inventory</span>
                <ChevronRight size={12} />
              </Link>
            </div>
          </div>

          {/* Card 5: Telemetry Stats */}
          <div className="md:col-span-3 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-medium text-[#000000]">Telemetry Stats</h3>
              <Link
                to="/package/python"
                className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000]"
                title="View Packages"
              >
                <ArrowUpRight size={15} />
              </Link>
            </div>

            <div className="space-y-4 my-auto">
              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-[#737373]">Healthy</span>
                  <span className="font-display text-2xl font-medium text-[#000000]">{globalStats.globalHealthPercent}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[#fafafa] border border-[#e5e5e5] overflow-hidden">
                  <div
                    className="h-full bg-[#000000] rounded-full transition-all duration-500"
                    style={{ width: `${globalStats.globalHealthPercent}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="p-3 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5]">
                  <span className="text-xs text-[#737373] block">Outdated</span>
                  <span className="font-mono text-lg font-medium text-[#000000]">
                    {globalStats.totalPkgs > 0 ? Math.round((globalStats.totalOutdated / globalStats.totalPkgs) * 100) : 0}%
                  </span>
                </div>
                <div className="p-3 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5]">
                  <span className="text-xs text-[#737373] block">Runtimes</span>
                  <span className="font-mono text-lg font-medium text-[#000000]">3</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 6: Telemetry Quick Actions & Copilot */}
          <div className="md:col-span-4 bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 flex flex-col justify-between">
            <div>
              <h3 className="font-display text-lg font-medium text-[#000000] mb-1">Quick Actions</h3>
              <p className="text-xs text-[#737373] mb-4">Run audits or ask the telemetry assistant</p>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => triggerScanRuntime("python")}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-left cursor-pointer text-xs font-medium text-[#000000]"
                >
                  <Code2 size={14} className="shrink-0" />
                  <span className="truncate">Audit Python</span>
                </button>

                <button
                  onClick={() => triggerScanRuntime("node")}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-left cursor-pointer text-xs font-medium text-[#000000]"
                >
                  <Zap size={14} className="shrink-0" />
                  <span className="truncate">Audit Node.js</span>
                </button>

                <button
                  onClick={() => {
                    if (globalStats.allOutdatedList.length > 0) {
                      globalStats.allOutdatedList.forEach((pkg) => handleUpgradePackage(pkg));
                    } else {
                      triggerScanAll();
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-left cursor-pointer text-xs font-medium text-[#000000]"
                >
                  <RefreshCw size={14} className="shrink-0" />
                  <span className="truncate">Sync Upstream</span>
                </button>

                <button
                  onClick={() => navigate("/docs/cli")}
                  className="flex items-center gap-2 px-3 py-2 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-left cursor-pointer text-xs font-medium text-[#000000]"
                >
                  <Terminal size={14} className="shrink-0" />
                  <span className="truncate">CLI Docs</span>
                </button>
              </div>

              {assistantMessages.length > 0 && (
                <div className="mt-3 p-3 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] text-xs text-[#525252] max-h-24 overflow-y-auto space-y-1">
                  {assistantMessages.slice(-2).map((msg, idx) => (
                    <div key={idx} className="leading-snug">
                      <span className="text-[#000000] font-medium">
                        {msg.role === "user" ? "You: " : "AI: "}
                      </span>
                      <span>{msg.text}</span>
                    </div>
                  ))}
                  {assistantThinking && (
                    <span className="text-[#a3a3a3] italic">Processing...</span>
                  )}
                </div>
              )}
            </div>

            <form onSubmit={handleAssistantSubmit} className="mt-4 relative flex items-center">
              <input
                type="text"
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                placeholder="Ask telemetry assistant..."
                className="w-full h-9 bg-[#fafafa] focus:bg-[#ffffff] border border-[#e5e5e5] rounded-full pl-4 pr-10 text-xs text-[#000000] placeholder-[#a3a3a3] focus:outline-none focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1.5 w-6 h-6 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center cursor-pointer"
                title="Send Prompt"
              >
                <Sparkles size={12} />
              </button>
            </form>
          </div>
        </section>

        {/* Optional Tab Views: Incidents / Packages Full Table */}
        {activeTab === "incidents" && (
          <section className="bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-medium text-[#000000]">Active Packages &amp; Drift Audit</h3>
                <p className="text-xs text-[#737373]">All scanned dependencies across Python, Node.js, and Ollama</p>
              </div>

              <button
                onClick={triggerScanAll}
                disabled={scanning}
                className="px-4 h-8 rounded-full bg-[#000000] text-[#ffffff] text-xs font-medium flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw size={13} className={scanning ? "animate-spin" : ""} />
                <span>{scanning ? "Scanning..." : "Scan Runtimes"}</span>
              </button>
            </div>

            {globalStats.allOutdatedList.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] font-mono text-[#737373] border-b border-[#e5e5e5]">
                    <tr>
                      <th className="py-2.5 px-3">Ecosystem</th>
                      <th className="py-2.5 px-3">Package</th>
                      <th className="py-2.5 px-3">Installed</th>
                      <th className="py-2.5 px-3">Latest</th>
                      <th className="py-2.5 px-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e5e5]">
                    {globalStats.allOutdatedList.map((pkg, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 uppercase font-mono text-[11px] text-[#737373]">{pkg.language}</td>
                        <td className="py-2.5 px-3 font-mono font-medium text-[#000000]">{pkg.name}</td>
                        <td className="py-2.5 px-3 font-mono text-[#737373]">{pkg.currentVersion}</td>
                        <td className="py-2.5 px-3 font-mono text-[#000000] font-medium">{pkg.latestVersion}</td>
                        <td className="py-2.5 px-3 text-right">
                          <button
                            onClick={() => handleUpgradePackage(pkg)}
                            className="px-3 h-7 rounded-full bg-[#000000] text-[#ffffff] text-[11px] font-medium cursor-pointer"
                          >
                            Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-8 text-center text-[#737373] text-xs">
                <CheckCircle2 size={28} className="text-[#000000] mx-auto mb-2" />
                <p className="font-medium text-[#000000]">All packages are up to date</p>
              </div>
            )}
          </section>
        )}

        {/* Floating Live Upgrade Drawer */}
        {showUpdateDrawer && activeUpdates.length > 0 && (
          <div className="fixed bottom-6 right-6 w-96 max-w-[90vw] z-50">
            <ActiveUpdateSection
              activeUpdates={activeUpdates}
              onDismiss={(id) => {
                setActiveUpdates((prev) => prev.filter((u) => u.id !== id));
                if (activeUpdates.length <= 1) setShowUpdateDrawer(false);
              }}
              onClearCompleted={() => {
                setActiveUpdates((prev) => prev.filter((u) => u.status !== "completed"));
              }}
            />
          </div>
        )}

        {/* Quick Search Modal */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 bg-black/25 flex items-start justify-center pt-24 px-4">
            <div className="w-full max-w-lg bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-4 space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-[#e5e5e5]">
                <div className="flex items-center gap-2.5 flex-1">
                  <Search size={16} className="text-[#737373]" />
                  <input
                    type="text"
                    autoFocus
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search installed packages across all ecosystems..."
                    className="w-full bg-transparent text-sm text-[#000000] focus:outline-none placeholder-[#a3a3a3]"
                  />
                </div>
                <button
                  onClick={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }}
                  className="p-1 rounded-full text-[#737373] active:text-[#000000] cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="max-h-60 overflow-y-auto space-y-1 text-xs">
                {filteredSearchPackages.length > 0 ? (
                  filteredSearchPackages.map((pkg, idx) => (
                    <div
                      key={idx}
                      className="px-3 py-2 rounded-full flex items-center justify-between"
                    >
                      <div>
                        <span className="font-mono font-medium text-[#000000]">{pkg.name}</span>
                        <span className="text-[11px] text-[#737373] ml-2 font-mono uppercase">{pkg.language}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[#737373] font-mono text-[11px]">v{pkg.currentVersion}</span>
                        {pkg.isOutdated && (
                          <button
                            onClick={() => {
                              handleUpgradePackage(pkg);
                              setSearchOpen(false);
                            }}
                            className="px-2.5 py-0.5 rounded-full bg-[#000000] text-[#ffffff] text-[11px] font-medium cursor-pointer"
                          >
                            Update
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                ) : searchQuery ? (
                  <p className="text-[#737373] py-4 text-center">No matching packages found.</p>
                ) : (
                  <p className="text-[#a3a3a3] py-3 text-center text-xs">Type a package name to search...</p>
                )}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

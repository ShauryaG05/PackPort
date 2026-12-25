import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { io } from "socket.io-client";
import { User, Layers, AlertTriangle, RefreshCw, Copy, Check, CheckCircle2, ExternalLink, Terminal, Activity, Key } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAuthHeaders } from "../lib/auth";
import { BACKEND_URL } from "@/lib/config";

export default function UserPage() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [user, setUser] = useState(null);
  const [agentOnline, setAgentOnline] = useState(false);
  const [telemetry, setTelemetry] = useState({
    totalInstalled: 0,
    totalOutdated: 0,
    pythonVersion: null,
    nodeVersion: null,
    npmVersion: null,
    pythonInstalled: 0,
    pythonOutdated: 0,
    nodeInstalled: 0,
    nodeOutdated: 0,
    lastScanned: null,
    hasData: false,
  });

  const backendUrl =
    BACKEND_URL;

  // Fetch user auth, agent connection status & live package telemetry
  const fetchData = useCallback(async () => {
    try {
      // 1. Fetch User Profile
      const authRes = await fetch(`${backendUrl}/auth/check`, {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      });

      if (authRes.ok) {
        const authData = await authRes.json();
        if (authData.user) {
          setUser(authData.user);
        }
      }

      // 2. Fetch Live Agent Connection Status
      const statusRes = await fetch(`${backendUrl}/agent/status`, {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      });

      if (statusRes.ok) {
        const statusData = await statusRes.json();
        if (typeof statusData.online === "boolean") {
          setAgentOnline(statusData.online);
        }
        if (statusData.user) {
          setUser((prev) => ({ ...prev, ...statusData.user }));
        }
      }

      // 3. Fetch Packages & Runtime Telemetry
      const pkgRes = await fetch(`${backendUrl}/agent/packages`, {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      });

      if (pkgRes.ok) {
        const pkgData = await pkgRes.json();
        const pythonGroup = pkgData.python_Packages || {};
        const nodeGroup = pkgData.node_Packages || {};

        // Parse Python packages
        const pyOutdated = Array.isArray(pythonGroup.outdated_packages)
          ? pythonGroup.outdated_packages.length
          : Object.keys(pythonGroup.outdated_packages || {}).length;

        const pyAll = Array.isArray(pythonGroup.all_packages)
          ? pythonGroup.all_packages.length
          : Object.keys(pythonGroup.all_packages || {}).length;

        // Parse Node.js packages
        const nodeOutdated = Array.isArray(nodeGroup.outdated_packages)
          ? nodeGroup.outdated_packages.length
          : Object.keys(nodeGroup.outdated_packages || {}).length;

        const nodeAll = Array.isArray(nodeGroup.all_packages)
          ? nodeGroup.all_packages.length
          : Object.keys(nodeGroup.all_packages || {}).length;

        // Dynamic computed counts
        const totalInstalled = pyAll + nodeAll;
        const totalOutdated = pyOutdated + nodeOutdated;

        // Live Runtime Versions
        const pythonVersion = pythonGroup.version || null;
        const nodeVersion = nodeGroup.node_version || nodeGroup.version || null;
        const npmVersion = nodeGroup.npm_version || null;

        const lastScannedDate = pythonGroup.lastScanned || nodeGroup.lastScanned || null;

        setTelemetry({
          totalInstalled,
          totalOutdated,
          pythonVersion,
          nodeVersion,
          npmVersion,
          pythonInstalled: pyAll,
          pythonOutdated: pyOutdated,
          nodeInstalled: nodeAll,
          nodeOutdated: nodeOutdated,
          lastScanned: lastScannedDate ? new Date(lastScannedDate) : null,
          hasData: Boolean(pythonVersion || nodeVersion || totalInstalled > 0),
        });
      }
    } catch (err) {
      console.error("Failed to load user telemetry:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [backendUrl]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchData();
  }, [fetchData]);

  // Real-time Socket.IO room subscription for agent connection & scans
  useEffect(() => {
    if (!user?.agentCode) return;
    const socket = io(backendUrl);

    socket.emit("register_dashboard", { agentCode: user.agentCode });

    socket.on("agent_status", (payload) => {
      if (typeof payload?.online === "boolean") {
        setAgentOnline(payload.online);
      }
    });

    socket.on("scan_complete", (payload) => {
      if (!payload?.agentCode || payload.agentCode === user.agentCode) {
        fetchData();
      }
    });

    return () => {
      socket.disconnect();
    };
  }, [backendUrl, user?.agentCode, fetchData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  const handleCopyAgentCode = () => {
    if (user?.agentCode) {
      navigator.clipboard.writeText(user.agentCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCopyPairCommand = () => {
    if (user?.agentCode) {
      navigator.clipboard.writeText(`packport link "${user.agentCode}" --backend ${backendUrl} && packport start`);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 2000);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[960px] mx-auto space-y-10 font-sans">
      {/* Header: User Profile & Dynamic Agent Status */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-[#e5e5e5]">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center font-medium text-lg shrink-0">
            {user?.name ? user.name[0].toUpperCase() : (user?.email ? user.email[0].toUpperCase() : <User className="w-6 h-6" />)}
          </div>

          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-display text-2xl font-medium text-[#000000] truncate">
                {user?.name || (user?.email ? user.email.split("@")[0] : "Developer Profile")}
              </h1>
              <Badge variant="outline" className="text-xs font-mono flex items-center gap-1.5">
                <span className={`inline-flex rounded-full h-2 w-2 ${agentOnline ? "bg-[#27c93f]" : "bg-[#a3a3a3]"}`} />
                Agent {agentOnline ? "Online" : "Offline"}
              </Badge>
            </div>
            <p className="text-xs text-[#737373] font-mono truncate">
              {user?.email || "Authenticated Account"}
            </p>
          </div>
        </div>

        {/* Action: Copy Agent Code & Refresh Telemetry */}
        <div className="flex items-center gap-2.5">
          {user?.agentCode && (
            <Button
              variant="outline"
              size="sm"
              onClick={handleCopyAgentCode}
              className="font-mono gap-1.5"
              title="Copy Agent Code"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-[#000000]" /> : <Copy className="w-3.5 h-3.5 text-[#737373]" />}
              <span>Agent: {user.agentCode}</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={loading || refreshing}
            className="gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? "Syncing..." : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {/* Agent Credentials & Integration Card */}
      <Card className="bg-[#ffffff] border-[#e5e5e5] rounded-[12px] overflow-hidden">
        <CardHeader className="border-b border-[#e5e5e5] bg-[#fafafa] pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-medium text-[#000000] flex items-center gap-2">
                <Terminal className="w-4 h-4" />
                Agent Pairing &amp; Credentials
              </CardTitle>
              <CardDescription className="text-sm text-[#737373] mt-0.5">
                Your unique Agent Code authorizes telemetry streaming between your local machine and this dashboard.
              </CardDescription>
            </div>
            <Badge variant="secondary" className="self-start sm:self-auto font-mono text-xs">
              Isolated Workspace
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Agent Code Box */}
            <div className="p-4 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex flex-col justify-between space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-[#737373] flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-[#000000]" />
                  Your Agent Code
                </span>
                <Badge variant="outline" className="text-[11px]">
                  {agentOnline ? "Synced & Active" : "Waiting"}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-full bg-[#ffffff] border border-[#e5e5e5]">
                <code className="text-base font-mono font-medium text-[#000000] tracking-wider truncate">
                  {user?.agentCode || "Loading code..."}
                </code>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyAgentCode}
                  disabled={!user?.agentCode}
                  className="gap-1.5 shrink-0"
                >
                  {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedCode ? "Copied" : "Copy"}</span>
                </Button>
              </div>
            </div>

            {/* Account Details Box */}
            <div className="p-4 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex flex-col justify-between space-y-3">
              <span className="text-xs font-medium uppercase tracking-wider text-[#737373] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#000000]" />
                Account Overview
              </span>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center text-[#737373]">
                  <span>Name</span>
                  <span className="text-[#000000] font-medium truncate max-w-45">{user?.name || "Developer"}</span>
                </div>
                <div className="flex justify-between items-center text-[#737373]">
                  <span>Email</span>
                  <span className="text-[#000000] font-mono truncate max-w-45">{user?.email || "—"}</span>
                </div>
                <div className="flex justify-between items-center text-[#737373]">
                  <span>Member Since</span>
                  <span className="text-[#525252] font-mono">
                    {user?.createdAt
                      ? new Date(user.createdAt).toLocaleDateString(undefined, {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })
                      : "Active Member"}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Pairing Command snippet */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#000000]">
                Terminal Pairing Command
              </span>
              <Link to="/docs/cli" className="text-xs text-[#000000] underline flex items-center gap-1 font-medium">
                <span>CLI Guide</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
            <div className="rounded-full bg-[#fafafa] border border-[#e5e5e5] px-5 py-2.5 font-mono text-xs flex items-center justify-between gap-4 overflow-x-auto">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[#a3a3a3] select-none">$</span>
                <span className="text-[#000000] truncate">
                  packport link &quot;{user?.agentCode || "<your-agent-code>"}&quot; --backend {backendUrl} &amp;&amp; packport start
                </span>
              </div>
              <Button
                variant="outline"
                size="xs"
                onClick={handleCopyPairCommand}
                disabled={!user?.agentCode}
                className="gap-1 shrink-0"
              >
                {copiedCmd ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                <span>{copiedCmd ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Core Runtime Telemetry Metrics */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-[#737373] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#000000]" />
            Core Runtime Telemetry
          </span>
          {telemetry.lastScanned && (
            <span className="text-xs text-[#a3a3a3] font-mono">
              Last synced: {telemetry.lastScanned.toLocaleTimeString()}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="bg-[#ffffff] border-[#e5e5e5] rounded-[12px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardDescription className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Total Installed Packages
              </CardDescription>
              <div className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000]">
                <Layers className="w-4 h-4" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-medium text-[#000000]">
                  {loading ? "..." : telemetry.totalInstalled}
                </span>
                <span className="text-xs text-[#737373]">packages indexed</span>
              </div>
              <p className="text-xs text-[#737373] mt-2 font-mono">
                Python: {telemetry.pythonInstalled} • Node.js: {telemetry.nodeInstalled}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#ffffff] border-[#e5e5e5] rounded-[12px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardDescription className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Total Outdated Packages
              </CardDescription>
              <div className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000]">
                {telemetry.totalOutdated > 0 ? (
                  <AlertTriangle className="w-4 h-4" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="font-display text-3xl font-medium text-[#000000]">
                  {loading ? "..." : telemetry.totalOutdated}
                </span>
                <span className="text-xs text-[#737373]">requiring upgrade</span>
              </div>
              <p className="text-xs text-[#737373] mt-2 font-mono">
                Python: {telemetry.pythonOutdated} • Node.js: {telemetry.nodeOutdated}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-[#ffffff] border-[#e5e5e5] rounded-[12px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardDescription className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Python Version
              </CardDescription>
              <div className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000] font-mono font-medium text-xs">
                Py
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-medium font-mono text-[#000000] truncate">
                  {loading ? "..." : telemetry.pythonVersion || "Not Detected"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#e5e5e5]">
                <span className="text-xs text-[#737373]">Active Interpreter</span>
                <Link
                  to="/package/python"
                  className="text-xs text-[#000000] underline font-medium flex items-center gap-1"
                >
                  <span>View Packages</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-[#ffffff] border-[#e5e5e5] rounded-[12px]">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardDescription className="text-xs font-medium uppercase tracking-wider text-[#737373]">
                Node Version
              </CardDescription>
              <div className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000] font-mono font-medium text-xs">
                JS
              </div>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline gap-2">
                <span className="text-xl font-medium font-mono text-[#000000] truncate">
                  {loading ? "..." : telemetry.nodeVersion || "Not Detected"}
                </span>
              </div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#e5e5e5]">
                <span className="text-xs text-[#737373] font-mono">
                  {telemetry.npmVersion ? `npm v${telemetry.npmVersion}` : "npm Global"}
                </span>
                <Link
                  to="/package/node"
                  className="text-xs text-[#000000] underline font-medium flex items-center gap-1"
                >
                  <span>View Packages</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

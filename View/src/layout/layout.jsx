import { useState, useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import PackPortLogo from "../components/PackPortLogo";
import Navbar from "../components/Navbar";

import docIconWebp from "../assets/docIcon.webp";
import { ArrowDownToLine } from "lucide-react";

import { LayoutDashboard, Terminal, LogOut, X, ChevronRight, RefreshCw } from "lucide-react";

import { getAuthHeaders, clearAuthSession, setAuthSession } from "../lib/auth";

import { Button } from "@/components/ui/button";


import { BACKEND_URL } from "@/lib/config";

function OllamaIcon({ size = 17, className = "" }) {
    return (
        <span
            role="img"
            aria-label="Ollama"
            style={{
                background: "white",
                width: size,
                height: size,
                WebkitMaskImage: 'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/ollama.svg")',
                maskImage: 'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/ollama.svg")',
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                WebkitMaskSize: "contain",
                maskSize: "contain",
            }}
            className={`inline-block bg-current shrink-0 ${className}`}
        />
    );
}

function NodeIcon({ size = 17, className = "" }) {
    return (
        <span
            role="img"
            aria-label="Node.js"
            style={{
                background: "Green",
                width: size,
                height: size,
                WebkitMaskImage: 'url("https://cdn.simpleicons.org/nodedotjs/5FA04E")',
                maskImage: 'url("https://cdn.simpleicons.org/nodedotjs/5FA04E")',
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                WebkitMaskSize: "contain",
                maskSize: "contain",
            }}
            className={`inline-block bg-current shrink-0 ${className}`}
        />
    );
}

function DocIcon({ size = 16, className = "" }) {
    return (
        <img
            src={docIconWebp}
            alt="Docs"
            style={{ width: size, height: size }}
            className={`object-contain shrink-0 ${className}`}
        />
    );
}




function PythonIcon({ size = 17, className = "" }) {
    return (
        <span
            role="img"
            aria-label="Python"
            style={{
                background: "white",
                width: size,
                height: size,
                WebkitMaskImage: 'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/webp/python.webp")',
                maskImage: 'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/webp/python.webp")',
                WebkitMaskRepeat: "no-repeat",
                maskRepeat: "no-repeat",
                WebkitMaskPosition: "center",
                maskPosition: "center",
                WebkitMaskSize: "contain",
                maskSize: "contain",
            }}
            className={`inline-block bg-current shrink-0 ${className}`}
        />
    );
}



export default function Layout({ children }) {
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();
    const [user, setUser] = useState(null);
    const [agentOnline, setAgentOnline] = useState(false);
    const [authChecking, setAuthChecking] = useState(true);

    async function handleLogout() {
        try {
            const backendUrl = BACKEND_URL;
            await fetch(`${backendUrl}/auth/logout`, {
                method: "GET",
                headers: getAuthHeaders(),
                credentials: "include"
            });
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            clearAuthSession();
            setUser(null);
            setAgentOnline(false);
            navigate("/auth/login", { replace: true });
        }
    }

    useEffect(() => {
        let isMounted = true;
        async function fetchUser() {
            try {
                const backendUrl = BACKEND_URL;
                const res = await fetch(`${backendUrl}/auth/check`, {
                    method: "GET",
                    headers: getAuthHeaders(),
                    credentials: "include",
                });
                const data = await res.json();
                if (isMounted && data.status && data.user) {
                    setUser(data.user);
                    setAuthSession(undefined, data.user);
                    setAuthChecking(false);
                } else {
                    if (isMounted) {
                        clearAuthSession();
                        setUser(null);
                        setAuthChecking(false);
                        navigate("/auth/login", { replace: true, state: { from: location.pathname } });
                    }
                    return;
                }

                // Initial agent status check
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
            } catch (error) {
                console.error("Failed to fetch user or agent status:", error);
                if (isMounted) {
                    clearAuthSession();
                    setUser(null);
                    setAuthChecking(false);
                    navigate("/auth/login", { replace: true, state: { from: location.pathname } });
                }
            }
        }

        fetchUser();
        return () => {
            isMounted = false;
        };
        // Re-verify the session with the server on every dashboard navigation.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [location.pathname]);

    // Real-time agent status via Socket.IO
    useEffect(() => {
        if (!user?.agentCode) return;
        const backendUrl = BACKEND_URL;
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
    }, [user?.agentCode]);

    const navigationItems = [
        {
            name: "Dashboard",
            path: "/dashboard",
            icon: LayoutDashboard,
        },
        {
            name: "CLI Docs & Guide",
            path: "/docs/cli",
            icon: Terminal,
        },
        {
            name: "Install Agent",
            path: "/download",
            icon: ArrowDownToLine,
        }
    ];

    const secondaryNav = [
        {
            name: "Python (PyPI)",
            path: "/package/python",
            icon: PythonIcon,
        },
        {
            name: "Node.js (npm)",
            path: "/package/node",
            icon: NodeIcon,
        },
        {
            name: "Ollama (Local AI)",
            path: "/package/ollama",
            icon: OllamaIcon,
        }
    ];

    const ecosystemTabs = [
        {
            name: "DashBoard",
            path: "/dashboard",
            icon: PythonIcon,
            activeClass: "bg-blue-600/20 text-blue-400 border-blue-500/40 shadow-xs",
        },
        {
            name: "Docs",
            path: "/docs/cli",
            icon: DocIcon,
            activeClass: "bg-emerald-600/20 text-emerald-400 border-emerald-500/40 shadow-xs",
        },
        {
            name: "Download",
            path: "/download",
            icon: ArrowDownToLine,
            activeClass: "bg-purple-600/20 text-purple-400 border-purple-500/40 shadow-xs",
        },
    ];

    if (authChecking) {
        return (
            <div className="min-h-screen bg-[#ffffff] flex flex-col items-center justify-center text-[#000000] font-sans">
                <div className="mb-4 flex items-center justify-center">
                    <PackPortLogo size={36} showBadge={false} />
                </div>
                <div className="flex items-center gap-2 text-xs text-[#737373] font-mono">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#000000]" />
                    <span>Verifying session...</span>
                </div>
            </div>
        );
    }

    if (!user) {
        return null;
    }

    const isDashboardRoute = location.pathname === "/dashboard";

    return (
        <div className="flex h-screen w-full bg-[#ffffff] text-[#000000] overflow-hidden font-sans">
            {/* Mobile / Flyout Backdrop */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/25"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* SIDEBAR - Accessible across all routes including Dashboard */}
            <aside
                className={`fixed md:static inset-y-0 left-0 z-50 flex flex-col w-64 shrink-0 bg-[#ffffff] border-r border-[#e5e5e5] transition-transform duration-300 ease-in-out ${
                    sidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
                }`}
            >
                {/* Sidebar Header / Brand */}
                <div className="flex items-center justify-between h-14 px-5 border-b border-[#e5e5e5]">
                    <NavLink
                        to="/dashboard"
                        className="flex items-center gap-2.5"
                        onClick={() => setSidebarOpen(false)}
                    >
                        <PackPortLogo size={28} showBadge={false} />
                    </NavLink>

                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="md:hidden p-1.5 rounded-full text-[#525252] active:bg-[#fafafa] cursor-pointer"
                        aria-label="Close sidebar"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* Agent Status Card */}
                <div className="px-4 pt-4 pb-3">
                    <div className="rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] p-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <span
                                    className={`inline-flex rounded-full h-2 w-2 ${
                                        agentOnline ? "bg-[#27c93f]" : "bg-[#a3a3a3]"
                                    }`}
                                />
                                <span className="text-xs font-medium text-[#000000]">Telemetry Daemon</span>
                            </div>
                            <span className="text-[11px] font-mono px-2 py-0.5 rounded-full border border-[#e5e5e5] bg-[#ffffff] text-[#525252]">
                                {agentOnline ? "Online" : "Standby"}
                            </span>
                        </div>
                        {user?.agentCode && (
                            <div className="mt-2 pt-2 border-t border-[#e5e5e5] flex items-center justify-between text-[11px] font-mono text-[#737373]">
                                <span>Agent ID</span>
                                <span className="text-[#000000] font-medium">{user.agentCode}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Navigation Section */}
                <div className="flex-1 overflow-y-auto px-3 py-2 space-y-6">
                    {/* Control Center */}
                    <div className="space-y-1">
                        <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#a3a3a3] mb-2">
                            Control Center
                        </p>
                        <nav className="space-y-1">
                            {navigationItems.map((item) => {
                                const Icon = item.icon;
                                const isActive = location.pathname === item.path;

                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        onClick={() => setSidebarOpen(false)}
                                        className={`group flex items-center justify-between px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                                            isActive
                                                ? "bg-[#000000] text-[#ffffff]"
                                                : "text-[#525252] active:bg-[#fafafa]"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <Icon size={16} />
                                            <span>{item.name}</span>
                                        </div>
                                    </NavLink>
                                );
                            })}
                        </nav>
                    </div>

                    {/* Languages & Frameworks */}
                    <div className="space-y-1">
                        <p className="px-3 text-[11px] font-medium uppercase tracking-wider text-[#a3a3a3] mb-2">
                            Ecosystems
                        </p>
                        <nav className="space-y-1">
                            {secondaryNav.map((item) => {
                                const Icon = item.icon;
                                const isActive = location.pathname === item.path;
                                return (
                                    <NavLink
                                        key={item.path}
                                        to={item.path}
                                        onClick={() => setSidebarOpen(false)}
                                        className={`flex items-center justify-between px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${
                                            isActive
                                                ? "bg-[#000000] text-[#ffffff]"
                                                : "text-[#525252] active:bg-[#fafafa]"
                                        }`}
                                    >
                                        <div className="flex items-center gap-2.5">
                                            <Icon size={16} />
                                            <span>{item.name}</span>
                                        </div>
                                        <ChevronRight size={14} className={isActive ? "text-[#ffffff]" : "text-[#a3a3a3]"} />
                                    </NavLink>
                                );
                            })}
                        </nav>
                    </div>
                </div>

                {/* Footer / Real User Profile section */}
                <div className="p-3 border-t border-[#e5e5e5]">
                    <div className="flex items-center justify-between p-2 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5]">
                        <NavLink to="/user" className="flex items-center gap-2.5 min-w-0 flex-1">
                            <div className="w-8 h-8 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center font-medium text-xs shrink-0">
                                {user?.name ? user.name[0].toUpperCase() : (user?.email ? user.email[0].toUpperCase() : "U")}
                            </div>
                            <div className="truncate">
                                <p className="text-xs font-medium text-[#000000] truncate">
                                    {user?.name || (user?.email ? user.email.split('@')[0] : "Developer")}
                                </p>
                                <p className="text-[11px] text-[#737373] font-mono truncate">
                                    {user?.email || "Local Workstation"}
                                </p>
                            </div>
                        </NavLink>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={handleLogout}
                            className="text-[#525252] shrink-0"
                            title="Log Out"
                        >
                            <LogOut size={14} />
                        </Button>
                    </div>
                </div>
            </aside>

            {/* RIGHT SIDE MAIN CONTAINER */}
            <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#ffffff]">
                {/* Standard Top Navbar only on non-dashboard pages */}
                {!isDashboardRoute && (
                    <Navbar
                        isDashboard={true}
                        onToggleSidebar={() => setSidebarOpen(true)}
                        authenticated={Boolean(user)}
                        user={user}
                        onLogout={handleLogout}
                    />
                )}

                {/* Dynamic Route Content Area */}
                <main className={`flex-1 overflow-y-auto bg-[#ffffff] ${isDashboardRoute ? "p-0" : "p-4 md:p-8"}`}>
                    {children || (
                        <Outlet
                            context={{
                                user,
                                agentOnline,
                                onLogout: handleLogout,
                                onToggleSidebar: () => setSidebarOpen(true),
                            }}
                        />
                    )}
                </main>
            </div>
        </div>
    );
}

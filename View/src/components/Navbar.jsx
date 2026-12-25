import { useState, useEffect, useRef } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import PackPortLogo from "./PackPortLogo";
import { LayoutDashboard, Terminal, Download, Info, ChevronDown, LogOut, Menu, X, ExternalLink, User, Layers } from "lucide-react";
import { getAuthHeaders, clearAuthSession, setAuthSession, getStoredUser } from "../lib/auth";
import { BACKEND_URL } from "@/lib/config";

export function GithubIcon({ size = 16, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
      />
    </svg>
  );
}

export function PythonIcon({ size = 18, className = "" }) {
  return (
    <span
      role="img"
      aria-label="Python"
      style={{
        background: "currentColor",
        width: size,
        height: size,
        WebkitMaskImage:
          'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/webp/python.webp")',
        maskImage:
          'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/webp/python.webp")',
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
      className={`inline-block shrink-0 ${className}`}
    />
  );
}

export function NodeIcon({ size = 18, className = "" }) {
  return (
    <span
      role="img"
      aria-label="NodeJS"
      style={{
        background: "currentColor",
        width: size,
        height: size,
        WebkitMaskImage:
          'url("https://cdn.simpleicons.org/nodedotjs/5FA04E")',
        maskImage:
          'url("https://cdn.simpleicons.org/nodedotjs/5FA04E")',
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
      className={`inline-block shrink-0 ${className}`}
    />
  );
}

export function OllamaIcon({ size = 18, className = "" }) {
  return (
    <span
      role="img"
      aria-label="Ollama"
      style={{
        background: "currentColor",
        width: size,
        height: size,
        WebkitMaskImage:
          'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/ollama.svg")',
        maskImage:
          'url("https://cdn.jsdelivr.net/gh/homarr-labs/dashboard-icons/svg/ollama.svg")',
        WebkitMaskRepeat: "no-repeat",
        maskRepeat: "no-repeat",
        WebkitMaskPosition: "center",
        maskPosition: "center",
        WebkitMaskSize: "contain",
        maskSize: "contain",
      }}
      className={`inline-block shrink-0 ${className}`}
    />
  );
}

export default function Navbar({
  authenticated: propAuth,
  setAuthenticated: propSetAuth,
  isDashboard = false,
  onToggleSidebar,
  user: propUser,
  onLogout: propOnLogout,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [internalUser, setInternalUser] = useState(() => getStoredUser() || null);
  const [internalAuth, setInternalAuth] = useState(() => Boolean(getStoredUser()));
  const profileMenuRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const isAuth = propAuth !== undefined ? propAuth : internalAuth;
  const currentUser = propUser || internalUser;

  useEffect(() => {
    let isMounted = true;
    if (propAuth === undefined) {
      async function checkAuthStatus() {
        try {
          const backendUrl = BACKEND_URL;
          const response = await fetch(`${backendUrl}/auth/check`, {
            method: "GET",
            headers: getAuthHeaders(),
            credentials: "include",
          });

          const data = await response.json();
          if (isMounted) {
            if (data.status) {
              setInternalAuth(true);
              if (propSetAuth) propSetAuth(true);
              if (data.user) {
                setInternalUser(data.user);
                setAuthSession(undefined, data.user);
              }
            } else {
              clearAuthSession();
              setInternalAuth(false);
              if (propSetAuth) propSetAuth(false);
              setInternalUser(null);
            }
          }
        } catch {
          if (isMounted) {
            clearAuthSession();
            setInternalAuth(false);
            if (propSetAuth) propSetAuth(false);
          }
        }
      }
      checkAuthStatus();
    }

    return () => {
      isMounted = false;
    };
  }, [propAuth, propSetAuth, propUser]);

  async function handleLogout() {
    if (propOnLogout) {
      propOnLogout();
      setProfileDropdownOpen(false);
      return;
    }
    try {
      const backendUrl = BACKEND_URL;
      await fetch(`${backendUrl}/auth/logout`, {
        method: "GET",
        headers: getAuthHeaders(),
        credentials: "include",
      });
    } catch (e) {
      console.error("Logout failed:", e);
    } finally {
      clearAuthSession();
      setInternalAuth(false);
      if (propSetAuth) propSetAuth(false);
      setInternalUser(null);
      setProfileDropdownOpen(false);
      navigate("/auth/login");
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfileDropdownOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setProfileDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setProfileDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  const navLinks = [
    {
      name: "Dashboard",
      to: "/dashboard",
      icon: LayoutDashboard,
      isActive: location.pathname === "/dashboard",
    },
    {
      name: "Docs",
      to: "/docs/cli",
      icon: Terminal,
      isActive: location.pathname.startsWith("/docs"),
    },
    {
      name: "Download",
      to: "/download",
      icon: Download,
      isActive: location.pathname === "/download",
    },
    {
      name: "About",
      to: "/about",
      icon: Info,
      isActive: location.pathname === "/about",
    },
    {
      name: "GitHub",
      href: "https://github.com/ShauryaG05/PackPort",
      icon: GithubIcon,
      isExternal: true,
    },
  ];

  return (
    <header className="sticky top-0 z-50 w-full bg-[#ffffff] border-b border-[#e5e5e5] select-none">
      <div className="max-w-[75rem] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Logo + Primary Nav Links */}
        <div className="flex items-center gap-6 lg:gap-10 shrink-0">
          <div className="flex items-center gap-2.5">
            {isDashboard && onToggleSidebar && (
              <button
                type="button"
                onClick={onToggleSidebar}
                className="md:hidden p-1.5 rounded-full text-[#000000] active:bg-[#fafafa] cursor-pointer"
                aria-label="Open sidebar"
              >
                <Menu size={20} />
              </button>
            )}

            <Link
              to="/"
              className="flex items-center gap-2 focus:outline-none"
              aria-label="PackPort Home"
            >
              <PackPortLogo size={32} showBadge={false} />
            </Link>
          </div>

          <nav className="hidden md:flex items-center gap-5 lg:gap-8" aria-label="Main Navigation">
            {navLinks.map((item) => {
              if (item.isExternal) {
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm lg:text-base font-medium text-[#525252] transition-colors"
                  >
                    {item.name}
                  </a>
                );
              }

              return (
                <Link
                  key={item.name}
                  to={item.to}
                  className={`text-sm lg:text-base font-medium transition-colors ${
                    item.isActive
                      ? "text-[#000000] underline underline-offset-4"
                      : "text-[#525252]"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Right: Auth & Download CTAs */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!isAuth ? (
            <div className="flex items-center gap-2">
              <Link
                to="/auth/login"
                className="hidden sm:inline-flex items-center justify-center h-10 px-5 rounded-full border border-[#d4d4d4] bg-[#ffffff] text-sm font-medium text-[#000000] active:bg-[#fafafa] transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/download"
                className="inline-flex items-center justify-center h-10 px-5 rounded-full bg-[#000000] text-sm font-medium text-[#ffffff] active:bg-[#090909] transition-colors"
              >
                Download
              </Link>
            </div>
          ) : (
            <div className="relative flex items-center gap-2" ref={profileMenuRef}>
              {location.pathname !== "/dashboard" && (
                <Link
                  to="/dashboard"
                  className="hidden sm:inline-flex items-center justify-center h-10 px-5 rounded-full bg-[#000000] text-sm font-medium text-[#ffffff] active:bg-[#090909] transition-colors"
                >
                  Dashboard
                </Link>
              )}

              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 h-10 px-3 rounded-full border border-[#e5e5e5] bg-[#fafafa] text-sm font-medium text-[#000000] cursor-pointer transition-colors"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
                title="Account Settings"
              >
                <span className="w-6 h-6 rounded-full bg-[#000000] text-[#ffffff] flex items-center justify-center text-xs font-medium shrink-0">
                  {currentUser?.name
                    ? currentUser.name[0].toUpperCase()
                    : currentUser?.email
                    ? currentUser.email[0].toUpperCase()
                    : "U"}
                </span>
                <span className="hidden sm:inline max-w-28 truncate text-sm font-medium">
                  {currentUser?.name || "Profile"}
                </span>
                <ChevronDown
                  size={14}
                  className={`text-[#737373] transition-transform duration-150 ${
                    profileDropdownOpen ? "rotate-180 text-[#000000]" : ""
                  }`}
                />
              </button>

              {profileDropdownOpen && (
                <div className="absolute right-0 top-full mt-2 w-60 rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] p-2 z-50 text-left">
                  <div className="p-2.5 rounded-[8px] bg-[#fafafa] border border-[#e5e5e5] mb-1.5">
                    <p className="text-sm font-medium text-[#000000] truncate">
                      {currentUser?.name || "Developer"}
                    </p>
                    <p className="text-xs text-[#737373] font-mono truncate">
                      {currentUser?.email || "Local Workstation"}
                    </p>
                  </div>

                  <div className="space-y-0.5 text-sm">
                    <Link
                      to="/dashboard"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-[#525252] active:bg-[#fafafa]"
                    >
                      <LayoutDashboard size={14} />
                      <span>Dashboard</span>
                    </Link>

                    <Link
                      to="/user"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-[#525252] active:bg-[#fafafa]"
                    >
                      <User size={14} />
                      <span>Profile & API</span>
                    </Link>

                    <Link
                      to="/package/python"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-[#525252] active:bg-[#fafafa]"
                    >
                      <Layers size={14} />
                      <span>Packages</span>
                    </Link>

                    <Link
                      to="/docs/cli"
                      onClick={() => setProfileDropdownOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 rounded-full text-[#525252] active:bg-[#fafafa]"
                    >
                      <Terminal size={14} />
                      <span>CLI Guide</span>
                    </Link>
                  </div>

                  <div className="mt-1.5 pt-1.5 border-t border-[#e5e5e5]">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium text-[#000000] active:bg-[#fafafa] cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 rounded-full text-[#000000] active:bg-[#fafafa] cursor-pointer"
            aria-label="Toggle Navigation Menu"
          >
            {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#ffffff] border-b border-[#e5e5e5] px-4 py-4 space-y-4">
          <div className="flex flex-col gap-3">
            {navLinks.map((item) => {
              const Icon = item.icon;
              if (item.isExternal) {
                return (
                  <a
                    key={item.name}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3 py-2 rounded-full text-sm font-medium text-[#525252]"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon size={16} />
                      <span>{item.name}</span>
                    </span>
                    <ExternalLink size={14} className="text-[#a3a3a3]" />
                  </a>
                );
              }

              return (
                <Link
                  key={item.name}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-full text-sm font-medium ${
                    item.isActive
                      ? "bg-[#fafafa] text-[#000000] border border-[#e5e5e5]"
                      : "text-[#525252]"
                  }`}
                >
                  <Icon size={16} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t border-[#e5e5e5] flex flex-col gap-2">
            {isAuth ? (
              <>
                <div className="p-3 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#000000]">
                      {currentUser?.name || "Developer"}
                    </p>
                    <p className="text-xs text-[#737373] font-mono">
                      {currentUser?.email || "Local Workstation"}
                    </p>
                  </div>
                  <Link
                    to="/user"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xs font-medium text-[#000000] underline"
                  >
                    Profile
                  </Link>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleLogout();
                  }}
                  className="w-full h-10 px-5 rounded-full border border-[#d4d4d4] bg-[#ffffff] text-sm font-medium text-[#000000] cursor-pointer"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/auth/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 h-10 flex items-center justify-center rounded-full border border-[#d4d4d4] bg-[#ffffff] text-sm font-medium text-[#000000]"
                >
                  Sign in
                </Link>
                <Link
                  to="/auth/signup"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 h-10 flex items-center justify-center rounded-full bg-[#000000] text-sm font-medium text-[#ffffff]"
                >
                  Create account
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { PackPortIcon } from "../components/PackPortLogo";
import { Eye, EyeOff, RefreshCw, ArrowLeft, AlertCircle } from "lucide-react";
import { setAuthSession } from "../lib/auth";
import { BACKEND_URL } from "@/lib/config";

function Login() {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState("Input");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const navigate = useNavigate();
    const from = useLocation().state?.from;

    async function loginHandler(e) {
        e.preventDefault();
        setIsSubmitting(true);

        await new Promise((resolve) => setTimeout(resolve, 250));
        setLoading("Checking");

        const backendUrl = BACKEND_URL;

        try {
            const response = await fetch(`${backendUrl}/auth/login`, {
                method: "POST",
                headers: {
                    "content-type": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    email: email,
                    password: password,
                })
            });

            const data = await response.json();

            if (data.success) {
                if (data.token) {
                    setAuthSession(data.token, data.user);
                }
                setLoading("Success");
                navigate(typeof from === "string" && from.startsWith("/") && !from.startsWith("/auth") ? from : "/dashboard", { replace: true });
            } else {
                setErrorMessage(data.message || "Invalid credentials. Please try again.");
                setLoading("Failed");
            }
        } catch (err) {
            console.error("Login error:", err);
            setErrorMessage("Could not connect to the server. Please check your network or try again.");
            setLoading("Failed");
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <div className="min-h-screen bg-[#ffffff] text-[#000000] flex flex-col justify-between items-center px-4 py-8 font-sans">
            <header className="w-full max-w-[960px] flex items-center justify-start text-xs text-[#737373] px-2">
                <Link
                    to="/"
                    className="inline-flex items-center gap-1.5 text-[#525252] hover:text-[#000000] transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Back to Home</span>
                </Link>
            </header>

            <main className="w-full max-w-[380px] flex flex-col items-center my-auto py-8">
                <div className="mb-6 flex flex-col items-center text-center">
                    <div className="mb-3">
                        <PackPortIcon size={48} />
                    </div>
                    <h1 className="font-display text-2xl font-medium text-[#000000]">
                        Sign in to PackPort
                    </h1>
                </div>

                {loading === "Checking" ? (
                    <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <RefreshCw className="w-7 h-7 animate-spin text-[#000000]" />
                        <h2 className="font-display text-lg font-medium text-[#000000]">Checking credentials</h2>
                        <p className="text-sm text-[#737373]">Please wait while we verify your account...</p>
                    </div>
                ) : loading === "Input" ? (
                    <>
                        <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6">
                            <form onSubmit={loginHandler} className="space-y-4">
                                <div>
                                    <label htmlFor="login-email" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Email
                                    </label>
                                    <input
                                        id="login-email"
                                        name="email"
                                        type="email"
                                        autoComplete="username"
                                        spellCheck={false}
                                        enterKeyHint="next"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="Enter your email"
                                        required
                                        className="w-full h-10 bg-[#ffffff] border border-[#e5e5e5] focus:border-[#000000] focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] rounded-full px-4 text-sm text-[#000000] placeholder-[#a3a3a3] outline-none transition-colors"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="login-password" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="login-password"
                                            name="password"
                                            type={showPassword ? "text" : "password"}
                                            autoComplete="current-password"
                                            enterKeyHint="done"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="Enter your password"
                                            required
                                            className="w-full h-10 bg-[#ffffff] border border-[#e5e5e5] focus:border-[#000000] focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] rounded-full pl-4 pr-10 text-sm text-[#000000] placeholder-[#a3a3a3] outline-none transition-colors"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] p-1 cursor-pointer"
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                        >
                                            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="w-full h-10 px-5 rounded-full font-medium text-sm bg-[#000000] active:bg-[#090909] text-[#ffffff] transition-colors cursor-pointer flex items-center justify-center gap-2 mt-2 disabled:bg-[#fafafa] disabled:text-[#a3a3a3] disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? (
                                        <>
                                            <RefreshCw className="w-4 h-4 animate-spin" />
                                            <span>Signing in...</span>
                                        </>
                                    ) : (
                                        <span>Sign in</span>
                                    )}
                                </button>
                            </form>

                            <div className="relative my-5 text-center">
                                <div className="w-full border-t border-[#e5e5e5] absolute top-1/2 -translate-y-1/2" />
                                <span className="bg-[#ffffff] px-3 text-xs text-[#a3a3a3] relative z-10">
                                    or
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => navigate("/dashboard")}
                                className="w-full h-9 px-4 rounded-full bg-[#ffffff] border border-[#d4d4d4] active:bg-[#fafafa] text-xs font-medium text-[#000000] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                            >
                                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                                </svg>
                                <span>Continue with Google</span>
                            </button>
                        </div>

                        <div className="mt-4 p-4 border border-[#e5e5e5] rounded-[12px] bg-[#ffffff] text-center w-full text-sm text-[#737373]">
                            <span>New to PackPort? </span>
                            <Link
                                to="/auth/signup"
                                className="text-[#000000] underline font-medium"
                            >
                                Create an account
                            </Link>
                        </div>
                    </>
                ) : loading === "Success" ? (
                    <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <RefreshCw className="w-7 h-7 animate-spin text-[#000000]" />
                        <h2 className="font-display text-lg font-medium text-[#000000]">Redirecting to Dashboard...</h2>
                    </div>
                ) : loading === "Failed" ? (
                    <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <div className="w-10 h-10 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#dc2626]">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                        <h2 className="font-display text-lg font-medium text-[#000000]">Login failed</h2>
                        <p className="text-sm text-[#737373] max-w-xs">{errorMessage || "Please check your credentials and try again."}</p>
                        <button
                            type="button"
                            onClick={() => setLoading("Input")}
                            className="w-full h-10 px-5 rounded-full font-medium text-sm bg-[#000000] active:bg-[#090909] text-[#ffffff] cursor-pointer mt-2"
                        >
                            Try again
                        </button>
                    </div>
                ) : null}
            </main>

            <footer className="w-full mt-auto pt-8 text-xs text-[#737373] flex flex-wrap items-center justify-center gap-5 text-center">
                <Link to="/docs/cli" className="underline">Docs</Link>
                <Link to="/download" className="underline">Download</Link>
                <Link to="/about" className="underline">About</Link>
            </footer>
        </div>
    );
}

export default Login;

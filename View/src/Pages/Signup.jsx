import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { PackPortIcon } from "../components/PackPortLogo";
import {
    Eye,
    EyeOff,
    AlertCircle,
    CheckCircle2,
    RefreshCw,
    ArrowLeft,
} from "lucide-react";
import { setAuthSession } from "../lib/auth";
import { BACKEND_URL } from "@/lib/config";

function SuccessVerification({ onRedirect }) {
    const [countdown, setCountdown] = useState(3);

    useEffect(() => {
        if (countdown <= 0) {
            onRedirect();
            return;
        }
        const timer = setTimeout(() => {
            setCountdown((prev) => prev - 1);
        }, 1000);
        return () => clearTimeout(timer);
    }, [countdown, onRedirect]);

    return (
        <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-4 text-center">
            <div className="w-12 h-12 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#000000]">
                <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
                <h2 className="font-display text-lg font-medium text-[#000000]">Account created</h2>
                <p className="text-sm text-[#737373] mt-1">Install the PackPort CLI from npm to connect your machine.</p>
            </div>
            <div className="w-full bg-[#fafafa] border border-[#e5e5e5] rounded-full py-2.5 px-4 text-xs text-[#525252] flex items-center justify-between">
                <span>Redirecting to Install Guide</span>
                <span className="font-mono font-medium text-[#000000]">{countdown}s</span>
            </div>
            <button
                type="button"
                onClick={onRedirect}
                className="text-xs text-[#000000] underline cursor-pointer mt-1"
            >
                Click here if not redirected automatically
            </button>
        </div>
    );
}

function Signup() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [phase, setPhase] = useState(1);
    const navigate = useNavigate();

    const getPasswordMetrics = (pass) => {
        let score = 0;
        if (!pass) return { score: 0, label: "", color: "" };
        if (pass.length >= 8) score++;
        if (/[A-Z]/.test(pass)) score++;
        if (/[0-9]/.test(pass)) score++;
        if (/[^A-Za-z0-9]/.test(pass)) score++;

        if (score <= 1) return { score: 1, label: "Weak", color: "bg-[#dc2626]", text: "text-[#dc2626]" };
        if (score === 2 || score === 3) return { score: 2, label: "Medium", color: "bg-[#525252]", text: "text-[#525252]" };
        return { score: 3, label: "Strong", color: "bg-[#000000]", text: "text-[#000000]" };
    };

    const pwdMetrics = getPasswordMetrics(password);

    async function handleSignup(e) {
        if (e) e.preventDefault();
        setPhase(2);
        const backendUrl = BACKEND_URL;
        try {
            const response = await fetch(`${backendUrl}/auth/signup`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                credentials: "include",
                body: JSON.stringify({
                    name: name,
                    email: email,
                    password: password,
                    confirm_password: confirmPassword,
                    confirmPassword: confirmPassword
                })
            });

            const data = await response.json();

            if (data.success) {
                if (data.token) {
                    setAuthSession(data.token, data.user);
                }
                setPhase(3);
            } else {
                setErrorMessage(data.message || "Failed to create account. Please try again.");
                setPhase(4);
            }
        } catch (err) {
            console.error("Signup error:", err);
            setErrorMessage("Network error. Please try again.");
            setPhase(4);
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

            <main className="w-full max-w-[400px] flex flex-col items-center my-auto py-8">
                <div className="mb-6 flex flex-col items-center text-center">
                    <div className="mb-3">
                        <PackPortIcon size={48} />
                    </div>
                    <h1 className="font-display text-2xl font-medium text-[#000000]">
                        Create your PackPort account
                    </h1>
                </div>

                {phase === 1 ? (
                    <>
                        <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-6">
                            <form onSubmit={handleSignup} className="space-y-4">
                                <div>
                                    <label htmlFor="signup-name" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Full name
                                    </label>
                                    <input
                                        id="signup-name"
                                        type="text"
                                        name="name"
                                        autoComplete="name"
                                        enterKeyHint="next"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Jane Doe"
                                        required
                                        className="w-full h-10 bg-[#ffffff] border border-[#e5e5e5] focus:border-[#000000] focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] rounded-full px-4 text-sm text-[#000000] placeholder-[#a3a3a3] outline-none transition-colors"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="signup-email" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Work email
                                    </label>
                                    <input
                                        id="signup-email"
                                        type="email"
                                        name="email"
                                        autoComplete="username"
                                        spellCheck={false}
                                        enterKeyHint="next"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="name@company.com"
                                        required
                                        className="w-full h-10 bg-[#ffffff] border border-[#e5e5e5] focus:border-[#000000] focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] rounded-full px-4 text-sm text-[#000000] placeholder-[#a3a3a3] outline-none transition-colors"
                                    />
                                </div>

                                <div>
                                    <label htmlFor="signup-password" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Password
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="signup-password"
                                            type={showPassword ? "text" : "password"}
                                            name="password"
                                            autoComplete="new-password"
                                            enterKeyHint="next"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            placeholder="At least 6 characters"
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

                                    {password.length > 0 && (
                                        <div className="mt-2 p-2.5 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] space-y-1.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-[#737373]">Password strength</span>
                                                <span className={`font-medium ${pwdMetrics.text}`}>{pwdMetrics.label}</span>
                                            </div>
                                            <div className="w-full bg-[#e5e5e5] h-1 rounded-full overflow-hidden flex gap-1">
                                                <div className={`h-full transition-all duration-300 ${pwdMetrics.score >= 1 ? pwdMetrics.color : "bg-transparent"} flex-1`} />
                                                <div className={`h-full transition-all duration-300 ${pwdMetrics.score >= 2 ? pwdMetrics.color : "bg-transparent"} flex-1`} />
                                                <div className={`h-full transition-all duration-300 ${pwdMetrics.score >= 3 ? pwdMetrics.color : "bg-transparent"} flex-1`} />
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label htmlFor="signup-confirm-password" className="block text-sm font-medium text-[#000000] mb-1.5">
                                        Confirm password
                                    </label>
                                    <div className="relative">
                                        <input
                                            id="signup-confirm-password"
                                            type={showConfirmPassword ? "text" : "password"}
                                            name="confirmPassword"
                                            autoComplete="new-password"
                                            enterKeyHint="done"
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            placeholder="Re-enter password"
                                            required
                                            className="w-full h-10 bg-[#ffffff] border border-[#e5e5e5] focus:border-[#000000] focus:ring-2 focus:ring-[rgba(59,130,246,0.5)] rounded-full pl-4 pr-10 text-sm text-[#000000] placeholder-[#a3a3a3] outline-none transition-colors"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-[#737373] p-1 cursor-pointer"
                                            aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                                        >
                                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                        </button>
                                    </div>
                                </div>

                                <button
                                    type="submit"
                                    className="w-full h-10 px-5 rounded-full font-medium text-sm bg-[#000000] active:bg-[#090909] text-[#ffffff] transition-colors cursor-pointer flex items-center justify-center mt-2"
                                >
                                    Create account
                                </button>
                            </form>

                            <div className="relative my-5 text-center">
                                <div className="w-full border-t border-[#e5e5e5] absolute top-1/2 -translate-y-1/2" />
                                <span className="bg-[#ffffff] px-3 text-xs text-[#a3a3a3] relative z-10">
                                    or
                                </span>
                            </div>

                            <div className="space-y-2">
                                <button
                                    type="button"
                                    onClick={() => navigate("/home")}
                                    className="w-full h-9 px-4 rounded-full bg-[#ffffff] border border-[#d4d4d4] active:bg-[#fafafa] text-xs font-medium text-[#000000] transition-colors flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <svg className="w-4 h-4 fill-current text-[#000000] shrink-0" viewBox="0 0 24 24">
                                        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
                                    </svg>
                                    <span>Continue with GitHub</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => navigate("/home")}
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
                        </div>

                        <div className="mt-4 p-4 border border-[#e5e5e5] rounded-[12px] bg-[#ffffff] text-center w-full text-sm text-[#737373]">
                            <span>Already have an account? </span>
                            <Link
                                to="/auth/login"
                                className="text-[#000000] underline font-medium"
                            >
                                Sign in
                            </Link>
                        </div>
                    </>
                ) : phase === 2 ? (
                    <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <RefreshCw className="w-7 h-7 animate-spin text-[#000000]" />
                        <h2 className="font-display text-lg font-medium text-[#000000]">Creating your account...</h2>
                        <p className="text-sm text-[#737373]">Setting up your workspace and credentials</p>
                    </div>
                ) : phase === 3 ? (
                    <SuccessVerification onRedirect={() => navigate("/download")} />
                ) : phase === 4 ? (
                    <div className="w-full bg-[#ffffff] border border-[#e5e5e5] rounded-[12px] p-8 flex flex-col items-center justify-center gap-3 text-center">
                        <div className="w-10 h-10 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center text-[#dc2626]">
                            <AlertCircle className="w-5 h-5" />
                        </div>
                        <h2 className="font-display text-lg font-medium text-[#000000]">Signup failed</h2>
                        <p className="text-sm text-[#737373] max-w-xs">{errorMessage}</p>
                        <button
                            type="button"
                            onClick={() => setPhase(1)}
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

export default Signup;

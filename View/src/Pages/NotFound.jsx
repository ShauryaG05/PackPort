import { Link, useNavigate } from "react-router-dom";
import PackPortLogo from "../components/PackPortLogo";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#ffffff] text-[#000000] flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="flex justify-center">
          <Link to="/">
            <PackPortLogo size={36} showBadge={false} />
          </Link>
        </div>

        <div className="rounded-[12px] bg-[#ffffff] border border-[#e5e5e5] p-8 space-y-5">
          <div className="font-mono text-xs text-[#737373] uppercase tracking-wider">
            404 — Route not found
          </div>

          <h1 className="font-display text-[30px] font-medium text-[#000000] leading-[1.2]">
            Page not found
          </h1>

          <p className="text-base text-[#737373] leading-[1.5]">
            The endpoint or page you requested does not exist on this PackPort instance.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              onClick={() => navigate(-1)}
              variant="outline"
              className="w-full sm:w-auto"
            >
              Go back
            </Button>

            <Button asChild className="w-full sm:w-auto">
              <Link to="/dashboard">Open Dashboard</Link>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-[#737373]">
          <Link to="/package/python" className="underline">Python</Link>
          <Link to="/package/node" className="underline">Node.js</Link>
          <Link to="/package/ollama" className="underline">Ollama</Link>
          <Link to="/docs/cli" className="underline">CLI Docs</Link>
        </div>
      </div>
    </div>
  );
}

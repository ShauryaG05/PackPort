import { useState } from "react";
import { Terminal, RefreshCw, CheckCircle2, AlertCircle, ArrowRight, X, ChevronDown, ChevronUp } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

export default function ActiveUpdateSection({
  activeUpdates = [],
  onDismiss,
  onClearCompleted,
  className = "",
}) {
  const [expandedLogs, setExpandedLogs] = useState({});

  if (!activeUpdates || activeUpdates.length === 0) {
    return null;
  }

  const toggleLog = (id) => {
    setExpandedLogs((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const inProgressCount = activeUpdates.filter((u) => u.status !== "completed" && u.status !== "failed").length;
  const completedCount = activeUpdates.filter((u) => u.status === "completed").length;

  return (
    <Card className={`bg-[#ffffff] border-[#e5e5e5] rounded-[12px] overflow-hidden ${className}`}>
      {/* Header Bar */}
      <div className="bg-[#fafafa] px-4 py-3 border-b border-[#e5e5e5] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex rounded-full h-2 w-2 ${
              inProgressCount > 0 ? "bg-[#000000] animate-pulse" : "bg-[#27c93f]"
            }`}
          />
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[#000000]">
              Active Package Updates
            </span>
            <Badge variant="secondary" className="text-[11px] font-mono">
              {inProgressCount > 0 ? `${inProgressCount} Upgrading` : "All Complete"}
            </Badge>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {completedCount > 0 && onClearCompleted && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearCompleted}
              className="text-xs text-[#525252]"
            >
              Clear Finished ({completedCount})
            </Button>
          )}
        </div>
      </div>

      {/* Update Items Stream */}
      <CardContent className="p-4 space-y-4 divide-y divide-[#e5e5e5]">
        {activeUpdates.map((item) => {
          const isComplete = item.status === "completed";
          const isFailed = item.status === "failed";
          const isExpanded = expandedLogs[item.id];

          const statusLabel = {
            queued: "Queued",
            downloading: "Downloading...",
            installing: "Installing...",
            verifying: "Verifying...",
            completed: "Upgraded",
            failed: "Failed",
          }[item.status] || "Processing...";

          return (
            <div key={item.id} className="pt-4 first:pt-0 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#fafafa] border border-[#e5e5e5] flex items-center justify-center shrink-0 text-[#000000]">
                    {isComplete ? (
                      <CheckCircle2 className="w-4 h-4 text-[#000000]" />
                    ) : isFailed ? (
                      <AlertCircle className="w-4 h-4 text-[#dc2626]" />
                    ) : (
                      <RefreshCw className="w-4 h-4 animate-spin text-[#000000]" />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-sm text-[#000000] font-mono">{item.packageName}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#fafafa] border border-[#e5e5e5] text-[#525252] uppercase font-mono">
                        {item.language || "package"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-[#737373] font-mono mt-0.5">
                      <span className="line-through">{item.currentVersion || "current"}</span>
                      <ArrowRight className="w-3 h-3 text-[#a3a3a3]" />
                      <span className="text-[#000000] font-medium">{item.targetVersion || "latest"}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-center">
                  <Badge variant={isFailed ? "destructive" : "secondary"} className="text-xs font-medium">
                    {statusLabel}
                  </Badge>

                  {item.logs && item.logs.length > 0 && (
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => toggleLog(item.id)}
                      className="gap-1"
                      title="Toggle Terminal Logs"
                    >
                      <Terminal className="w-3 h-3" />
                      <span className="hidden sm:inline">Log</span>
                      {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                    </Button>
                  )}

                  {onDismiss && (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      onClick={() => onDismiss(item.id)}
                      className="text-[#737373]"
                    >
                      <X className="w-3.5 h-3.5" />
                    </Button>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#737373]">
                  <span className="truncate">{item.currentStep || "Processing package binaries..."}</span>
                  <span className="font-medium text-[#000000]">{item.progress || 0}%</span>
                </div>
                <Progress
                  value={item.progress || 10}
                  className={`h-1.5 bg-[#fafafa] ${
                    isFailed ? "[&>div]:bg-[#dc2626]" : "[&>div]:bg-[#000000]"
                  }`}
                />
              </div>

              {isExpanded && item.logs && item.logs.length > 0 && (
                <div className="p-3 rounded-[12px] bg-[#fafafa] border border-[#e5e5e5] font-mono text-xs space-y-1 text-[#525252] max-h-36 overflow-y-auto terminal-scroll">
                  <div className="flex items-center justify-between text-[10px] text-[#a3a3a3] pb-1 border-b border-[#e5e5e5] mb-1">
                    <span>TERMINAL OUTPUT</span>
                    <span>AGENT ACTIVE</span>
                  </div>
                  {item.logs.map((log, lIdx) => (
                    <div key={lIdx} className="flex items-start gap-2 leading-relaxed">
                      <span className="text-[#a3a3a3] select-none">&gt;</span>
                      <span className={log.includes("Successfully") ? "text-[#000000] font-medium" : log.includes("Error") ? "text-[#dc2626]" : "text-[#525252]"}>
                        {log}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

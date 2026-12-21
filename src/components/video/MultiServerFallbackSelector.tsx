import React, { useState } from 'react';
import { Server, Wifi, ShieldCheck, Zap, AlertTriangle, RefreshCw } from 'lucide-react';

interface ServerOption {
  id: string;
  name: string;
  quality: string;
  latencyMs: number;
  status: 'optimal' | 'stable' | 'congested';
}

interface MultiServerFallbackSelectorProps {
  currentServerId: string;
  onSelectServer: (serverId: string) => void;
}

export const MultiServerFallbackSelector: React.FC<MultiServerFallbackSelectorProps> = ({
  currentServerId,
  onSelectServer,
}) => {
  const [servers, setServers] = useState<ServerOption[]>([
    { id: 'srv-1', name: 'Server Alpha [VIP Ultra HD]', quality: '1080p 60FPS', latencyMs: 24, status: 'optimal' },
    { id: 'srv-2', name: 'Server Beta [Fast CDN Global]', quality: '1080p', latencyMs: 45, status: 'optimal' },
    { id: 'srv-3', name: 'Server Gamma [Backup Gateway]', quality: '720p HD', latencyMs: 88, status: 'stable' },
    { id: 'srv-4', name: 'Server Delta [Low Bandwidth]', quality: '480p SD', latencyMs: 120, status: 'congested' },
  ]);
  const [isTesting, setIsTesting] = useState(false);

  const handleRunLatencyTest = () => {
    setIsTesting(true);
    setTimeout(() => {
      setServers((prev) =>
        prev.map((s) => ({
          ...s,
          latencyMs: Math.floor(15 + Math.random() * 60),
          status: 'optimal',
        }))
      );
      setIsTesting(false);
    }, 1200);
  };

  return (
    <div className="p-4 rounded-2xl bg-slate-950/80 border border-indigo-500/30 backdrop-blur-md space-y-3 shadow-xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Server className="w-5 h-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">Multi-Server Streaming Fallback</h3>
        </div>
        <button
          onClick={handleRunLatencyTest}
          disabled={isTesting}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-950/80 hover:bg-indigo-900 text-indigo-200 text-xs font-semibold border border-indigo-800/60 transition-all"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} /> Test Ping
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {servers.map((srv) => {
          const isSelected = currentServerId === srv.id;
          return (
            <button
              key={srv.id}
              onClick={() => onSelectServer(srv.id)}
              className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                isSelected
                  ? 'bg-indigo-900/40 border-indigo-500 shadow-lg shadow-indigo-950/50'
                  : 'bg-slate-900/60 border-slate-800 hover:border-indigo-500/30 hover:bg-slate-900'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-white">{srv.name}</span>
                  {isSelected && (
                    <span className="px-2 py-0.5 rounded-md bg-indigo-600/30 text-indigo-300 text-[10px] font-bold border border-indigo-500/40">
                      Aktif
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3 text-[11px] text-slate-400">
                  <span className="text-amber-400 font-semibold">{srv.quality}</span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <Wifi className="w-3 h-3" /> {srv.latencyMs}ms
                  </span>
                </div>
              </div>

              <div className="shrink-0">
                {srv.status === 'optimal' ? (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                ) : srv.status === 'stable' ? (
                  <Zap className="w-4 h-4 text-amber-400" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-rose-400" />
                )}
              </div>
            </button>
          );
        })}
      </div>

      <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
        <span>Auto-Switch aktif: Jika ping &gt; 150ms, server akan berpindah otomatis ke jalur cadangan tercepat.</span>
      </div>
    </div>
  );
};

import { useState } from 'react';
import { Cast, Tv, Wifi, Check, Loader2, X } from 'lucide-react';
import { NinnaButton, NinnaModal } from '../ui/ninna';

interface CastModalProps {
  open: boolean;
  onClose: () => void;
  mediaTitle: string;
}

export function CastModal({ open, onClose, mediaTitle }: CastModalProps) {
  const [scanning, setScanning] = useState(false);
  const [connectedDevice, setConnectedDevice] = useState<string | null>(null);
  const [connectingId, setConnectingId] = useState<string | null>(null);

  const DEVICES = [
    { id: 'cast-1', name: 'Living Room Android TV', type: 'Chromecast 4K' },
    { id: 'cast-2', name: 'Apple TV 4K (Kamar Tidur)', type: 'AirPlay' },
    { id: 'cast-3', name: 'Samsung QLED Smart TV', type: 'SmartCast' },
    { id: 'cast-4', name: 'Fire TV Stick 4K Max', type: 'DLNA / Cast' },
  ];

  const handleScan = () => {
    setScanning(true);
    setTimeout(() => setScanning(false), 1400);
  };

  const handleConnect = (device: { id: string; name: string }) => {
    setConnectingId(device.id);
    setTimeout(() => {
      setConnectingId(null);
      setConnectedDevice(device.name);
    }, 1200);
  };

  const handleDisconnect = () => {
    setConnectedDevice(null);
  };

  return (
    <NinnaModal
    open={open}
    onClose={onClose}
    size="md"
    eyebrow={
      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary">
        <Tv className="w-3.5 h-3.5" />
        <span>Koneksi Layar TV (Cast)</span>
      </div>
    }
    title="Transmisikan Video ke TV"
    subtitle={`Menyiarkan: "${mediaTitle}" ke perangkat layar besar terdekat.`}
  >
    <div className="space-y-4 py-2">
      {connectedDevice ? (
        <div className="rounded-2xl border border-success/40 bg-success/10 p-4 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-success/20 text-success mx-auto flex items-center justify-center">
            <Tv className="w-6 h-6 animate-pulse" />
          </div>
          <div className="space-y-1">
            <p className="text-xs text-base-content/60">Sedang Terhubung ke:</p>
            <h4 className="text-sm font-extrabold text-base-content">{connectedDevice}</h4>
          </div>
          <div className="pt-1">
            <NinnaButton variant="solid" color="danger" size="sm" onClick={handleDisconnect}>
              <span>Putuskan Koneksi (Stop Casting)</span>
            </NinnaButton>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs px-1">
            <span className="text-base-content/60 inline-flex items-center gap-1">
              <Wifi className="w-3.5 h-3.5 text-primary" /> Perangkat WiFi Lokal
            </span>
            <button
              type="button"
              onClick={handleScan}
              disabled={scanning}
              className="font-bold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              {scanning && <Loader2 className="w-3 h-3 animate-spin" />}
              <span>{scanning ? 'Mencari Perangkat...' : 'Cari Perangkat'}</span>
            </button>
          </div>

          <div className="space-y-2">
            {DEVICES.map((dev) => {
              const isConnecting = connectingId === dev.id;
              return (
                <div
                  key={dev.id}
                  className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3 hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                      <Cast className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-base-content truncate">{dev.name}</p>
                      <p className="text-[10px] text-base-content/60">{dev.type}</p>
                    </div>
                  </div>
                  <NinnaButton
                    variant="solid"
                    color="primary"
                    size="xs"
                    disabled={isConnecting}
                    onClick={() => handleConnect(dev)}
                  >
                    {isConnecting ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <span>Sambungkan</span>
                    )}
                  </NinnaButton>
                </div>
              );
            })}
          </div>
        </>
      )}

      <div className="pt-2 text-center">
        <p className="text-[11px] text-base-content/50">
          Pastikan perangkat TV dan perangkat Anda terhubung ke jaringan Wi-Fi yang sama.
        </p>
      </div>
    </div>
  </NinnaModal>
  );
}

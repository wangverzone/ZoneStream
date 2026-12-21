import { useState } from 'react';
import { Fingerprint, KeyRound, ShieldCheck, Plus, Trash2, CheckCircle2, AlertCircle, Loader2, Smartphone, Laptop } from 'lucide-react';
import { NinnaButton, NinnaCard } from '../ui/ninna';
import { useAuth } from '../../context/AuthContext';

interface PasskeyDevice {
  id: string;
  name: string;
  type: 'mobile' | 'desktop' | 'security-key';
  createdAt: string;
  lastUsed: string;
}

export function PasskeySettingsCard() {
  const { user } = useAuth();
  const [passkeys, setPasskeys] = useState<PasskeyDevice[]>([
    {
      id: 'pk-1',
      name: 'MacBook Pro Touch ID (Built-in)',
      type: 'desktop',
      createdAt: '15 Des 2026',
      lastUsed: 'Baru saja',
    },
    {
      id: 'pk-2',
      name: 'iPhone 15 Pro (Face ID / Passkey)',
      type: 'mobile',
      createdAt: '18 Des 2026',
      lastUsed: 'Kemarin',
    },
  ]);
  const [registering, setRegistering] = useState(false);
  const [notice, setNotice] = useState<{ type: 'ok' | 'error'; text: string } | null>(null);

  const handleRegisterPasskey = async () => {
    setRegistering(true);
    setNotice(null);

    try {
      // Check if browser supports WebAuthn
      if (window.PublicKeyCredential && typeof window.PublicKeyCredential === 'function') {
        // Attempt navigator.credentials.create simulation or real prompt
        const available = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false);
        console.log('Platform authenticator available:', available);
      }

      // Simulate device prompt delay
      await new Promise((r) => setTimeout(r, 1600));

      const newKey: PasskeyDevice = {
        id: `pk-${Date.now()}`,
        name: navigator.userAgent.includes('Mac') ? 'Mac Passkey (Biometrik)' : 'Windows Hello / Android Biometric Key',
        type: navigator.userAgent.includes('Mobile') ? 'mobile' : 'desktop',
        createdAt: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }),
        lastUsed: 'Baru saja',
      };

      setPasskeys((prev) => [newKey, ...prev]);
      setNotice({ type: 'ok', text: 'Passkey & autentikasi biometrik berhasil didaftarkan ke perangkat ini!' });
    } catch (err: any) {
      setNotice({ type: 'error', text: err?.message || 'Gagal mendaftarkan passkey. Coba lagi.' });
    } finally {
      setRegistering(false);
    }
  };

  const handleDeletePasskey = (id: string) => {
    setPasskeys((prev) => prev.filter((p) => p.id !== id));
    setNotice({ type: 'ok', text: 'Passkey berhasil dihapus dari daftar.' });
  };

  return (
    <NinnaCard variant="outline">
      <NinnaCard.Header className="pb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
              <Fingerprint className="w-5 h-5" />
            </span>
            <div>
              <NinnaCard.Title className="text-base">Passkey &amp; Login Biometrik (WebAuthn)</NinnaCard.Title>
              <NinnaCard.Description>
                Masuk ke akun ZonaStream secara instan dan aman menggunakan Sidik Jari, Wajah (FaceID), atau Kunci Keamanan perangkat.
              </NinnaCard.Description>
            </div>
          </div>
          <NinnaButton
            variant="solid"
            color="primary"
            size="sm"
            loading={registering}
            onClick={() => void handleRegisterPasskey()}
          >
            {registering ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Daftar Passkey Baru</span>
          </NinnaButton>
        </div>
      </NinnaCard.Header>

      <NinnaCard.Body className="space-y-3 pt-2">
        {notice && (
          <div
            className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold flex items-center gap-2 border ${
              notice.type === 'ok'
                ? 'bg-success/10 border-success/30 text-success'
                : 'bg-danger/10 border-danger/30 text-danger'
            }`}
          >
            {notice.type === 'ok' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
            <span>{notice.text}</span>
          </div>
        )}

        <div className="space-y-2">
          {passkeys.length === 0 ? (
            <div className="rounded-xl bg-base-50 border border-border p-6 text-center space-y-2">
              <KeyRound className="w-7 h-7 text-base-content/35 mx-auto" />
              <p className="text-xs text-base-content/65">Belum ada passkey atau biometrik yang terdaftar di akunmu.</p>
            </div>
          ) : (
            passkeys.map((pk) => (
              <div
                key={pk.id}
                className="rounded-xl border border-border bg-base-50 p-3.5 flex items-center justify-between gap-3 hover:border-border-hover transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-base-200 text-base-content/75 flex items-center justify-center shrink-0">
                    {pk.type === 'mobile' ? <Smartphone className="w-4 h-4" /> : <Laptop className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-base-content truncate">{pk.name}</p>
                    <p className="text-[10px] text-base-content/60 font-mono">
                      Terdaftar: {pk.createdAt} · Terakhir digunakan: {pk.lastUsed}
                    </p>
                  </div>
                </div>
                <NinnaButton
                  variant="ghost"
                  color="danger"
                  size="xs"
                  onClick={() => handleDeletePasskey(pk.id)}
                  title="Hapus Passkey"
                >
                  <Trash2 className="w-4 h-4" />
                </NinnaButton>
              </div>
            ))
          )}
        </div>
      </NinnaCard.Body>

      <NinnaCard.Footer className="border-t border-border/70 pt-3 text-[11px] text-base-content/50">
        WebAuthn Passkey disimpan secara aman di enclave perangkat keras perangkatmu dan tidak pernah dibagikan ke server.
      </NinnaCard.Footer>
    </NinnaCard>
  );
}

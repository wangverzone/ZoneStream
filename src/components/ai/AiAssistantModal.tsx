import { useState } from 'react';
import { Bot, Sparkles, Wand2, Loader2, Play, Check, X } from 'lucide-react';
import { NinnaButton, NinnaCard, NinnaModal } from '../ui/ninna';

interface AiAssistantModalProps {
  open: boolean;
  onClose: () => void;
  mediaTitle?: string;
}

export function AiAssistantModal({ open, onClose, mediaTitle = 'Anime & Donghua Terpopuler' }: AiAssistantModalProps) {
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'summary' | 'recommend' | 'chat'>('summary');
  const [summaryText, setSummaryText] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<Array<{ title: string; genre: string; reason: string }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState<Array<{ role: 'user' | 'ai'; text: string }>>([
    { role: 'ai', text: 'Halo! Saya AI Assistant ZonaStream. Ada episode donghua atau anime yang ingin saya rangkumkan atau rekomendasikan untukmu?' },
  ]);

  const handleGenerateSummary = () => {
    setLoading(true);
    setTimeout(() => {
      setSummaryText(
        `Ringkasan AI untuk "${mediaTitle}": Episode ini menampilkan pertarungan kultivasi tingkat tinggi saat sang protagonist membangkitkan kekuatan roh naga purba demi melindungi sekte dari invasi aliansi kegelapan. Alanimasi jurus pedang dan transisi sinematik sangat memukau dengan alur cerita yang semakin menegangkan.`
      );
      setLoading(false);
    }, 1200);
  };

  const handleGenerateRecommendations = () => {
    setLoading(true);
    setTimeout(() => {
      setRecommendations([
        { title: 'Soul Land / Douluo Dalu', genre: 'Action / Fantasy', reason: 'Mirip dalam hal sistem kultivasi jiwa bela diri dan pertempuran tim.' },
        { title: 'A Record of a Mortal Journey to Immortality', genre: 'Cultivation / Adventure', reason: 'Menampilkan perjalanan kultivasi realistis dari manusia biasa menjadi dewa.' },
        { title: 'Swallowed Star', genre: 'Sci-Fi / Action', reason: 'Pertarungan monster futuristik dengan kualitas 3D Unreal Engine terbaik.' },
      ]);
      setLoading(false);
    }, 1200);
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setChatInput('');
    setLoading(true);

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        {
          role: 'ai',
          text: `Berdasarkan pertanyaanmu tentang "${userMsg}", saya merekomendasikan untuk menonton episode terbaru dengan resolusi 4K dan mengaktifkan sub Indo agar pengalaman menontonmu semakin maksimal!`,
        },
      ]);
      setLoading(false);
    }, 1000);
  };

  return (
    <NinnaModal
      open={open}
      onClose={onClose}
      size="lg"
      eyebrow={
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400">
          <Bot className="w-3.5 h-3.5" />
          <span>Gemini AI Smart Assistant</span>
        </div>
      }
      title="Asisten Pintar AI ZonaStream"
      subtitle="Rangkuman episode otomatis, rekomendasi personal, dan chatbot interaktif."
    >
      <div className="space-y-4 py-2">
        {/* Sub Tabs */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-base-100 border border-border">
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`flex-1 min-h-[36px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'summary' ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:text-base-content'
            }`}
          >
            Rangkuman Episode
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('recommend');
              if (recommendations.length === 0) handleGenerateRecommendations();
            }}
            className={`flex-1 min-h-[36px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'recommend' ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:text-base-content'
            }`}
          >
            Rekomendasi AI
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex-1 min-h-[36px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
              activeTab === 'chat' ? 'bg-primary text-primary-content' : 'text-base-content/70 hover:text-base-content'
            }`}
          >
            Chat Asisten
          </button>
        </div>

        {activeTab === 'summary' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-base-50 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-base-content">{mediaTitle}</h4>
                <NinnaButton
                  variant="solid"
                  color="primary"
                  size="xs"
                  disabled={loading}
                  onClick={handleGenerateSummary}
                >
                  {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Wand2 className="w-3 h-3" />}
                  <span>{summaryText ? 'Buat Ulang Rangkuman' : 'Analisis & Rangkum'}</span>
                </NinnaButton>
              </div>
              <p className="text-xs text-base-content/75 leading-relaxed">
                {summaryText || 'Klik tombol "Analisis & Rangkum" untuk menghasilkan poin-poin cerita penting dari episode ini secara instan.'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'recommend' && (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-base-content/65">Rekomendasi Berdasarkan Selera Anda:</p>
              <NinnaButton variant="soft" color="primary" size="xs" disabled={loading} onClick={handleGenerateRecommendations}>
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                <span>Refresh Rekomendasi</span>
              </NinnaButton>
            </div>
            <div className="space-y-2">
              {recommendations.map((rec, i) => (
                <div key={i} className="rounded-xl border border-border bg-base-50 p-3 flex items-center justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-extrabold text-base-content">{rec.title}</h5>
                    <p className="text-[10px] text-base-content/60">{rec.reason}</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-primary/15 text-primary text-[10px] font-bold shrink-0">
                    {rec.genre}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'chat' && (
          <div className="space-y-3">
            <div className="rounded-2xl border border-border bg-base-50 p-3 h-64 overflow-y-auto space-y-2.5">
              {chatMessages.map((msg, i) => (
                <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-content rounded-br-sm'
                        : 'bg-base-200 text-base-content rounded-bl-sm border border-border'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl px-3.5 py-2 text-xs bg-base-200 text-base-content/60 inline-flex items-center gap-1.5">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" /> Asisten sedang mengetik...
                  </div>
                </div>
              )}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tanya apa saja tentang anime atau episode ini..."
                className="flex-1 h-10 px-3.5 rounded-xl bg-base-50 border border-border text-xs text-base-content focus:outline-none focus:border-primary"
              />
              <NinnaButton type="submit" variant="solid" color="primary" size="md" disabled={loading || !chatInput.trim()}>
                <span>Kirim</span>
              </NinnaButton>
            </form>
          </div>
        )}
      </div>
    </NinnaModal>
  );
}

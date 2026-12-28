'use client';

import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from 'react';
import { Check, Copy, Send, Trash2 } from 'lucide-react';
import {
  clearChatHistory,
  deleteChatMessage,
  getChatHistory,
  type ChatView,
} from '@/server/assistant-actions';

const sampleQuestions = [
  'Bu ay en çok nereye harcadım?',
  'Yaklaşan ödemelerim neler?',
  'Bütçem nasıl gidiyor?',
  'Ne kadar biriktirebilirim?',
  'Geçen aya göre harcamalarım nasıl?',
  'Aboneliklerim toplam ne kadar?',
];

export function AssistantChat({ initialMessages }: { initialMessages: ChatView[] }) {
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const liveRef = useRef<HTMLDivElement>(null);
  const temporaryIdRef = useRef(0);
  const loadingRef = useRef(false);
  const pendingRequestRef = useRef<{ message: string; idempotencyKey: string } | null>(null);

  useEffect(() => {
    liveRef.current?.scrollTo({ top: liveRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, loading]);

  async function send(messageText = input) {
    const message = messageText.trim();
    if (!message || loadingRef.current) return;
    loadingRef.current = true;
    const pendingRequest =
      pendingRequestRef.current?.message === message
        ? pendingRequestRef.current
        : { message, idempotencyKey: crypto.randomUUID() };
    pendingRequestRef.current = pendingRequest;
    setLoading(true);
    setStatus('');
    setInput('');
    temporaryIdRef.current += 1;
    setMessages((current) => [
      ...current,
      {
        id: `gecici-kullanici-${temporaryIdRef.current}`,
        role: 'USER',
        content: message,
        createdAt: new Date().toISOString(),
      },
    ]);

    try {
      const response = await fetch('/api/asistan', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message, idempotencyKey: pendingRequest.idempotencyKey }),
      });
      if (!response.ok) {
        const payload = (await response.json()) as { message?: string };
        setStatus(payload.message ?? 'Asistan şu anda kullanılamıyor.');
        setMessages(await getChatHistory());
        return;
      }
      const reader = response.body?.getReader();
      if (!reader) throw new Error('STREAM_NOT_AVAILABLE');
      const decoder = new TextDecoder();
      temporaryIdRef.current += 1;
      const assistantId = `gecici-asistan-${temporaryIdRef.current}`;
      setMessages((current) => [
        ...current,
        { id: assistantId, role: 'ASSISTANT', content: '', createdAt: new Date().toISOString() },
      ]);
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        const decoded = decoder.decode(chunk.value, { stream: true });
        setMessages((current) =>
          current.map((item) =>
            item.id === assistantId ? { ...item, content: `${item.content}${decoded}` } : item,
          ),
        );
      }
      setMessages(await getChatHistory());
      pendingRequestRef.current = null;
    } catch {
      setStatus(
        'Asistan şu anda kullanılamıyor. İşlemler, bütçe, borçlar veya tahmin ekranlarından bilgilerinize ulaşabilirsiniz.',
      );
      setMessages(await getChatHistory());
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void send();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void send();
    }
  }

  async function copyMessage(id: string, content: string) {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      setStatus('Mesaj kopyalanamadı.');
    }
  }

  async function clear() {
    if (!window.confirm('Tüm sohbet geçmişi temizlensin mi?')) return;
    setLoading(true);
    const result = await clearChatHistory();
    setStatus(result.message);
    if (result.ok) setMessages([]);
    setLoading(false);
  }

  async function remove(id: string) {
    if (id.startsWith('gecici-')) return;
    if (!window.confirm('Bu mesaj silinsin mi?')) return;
    const result = await deleteChatMessage(id);
    setStatus(result.message);
    if (result.ok) setMessages((current) => current.filter((item) => item.id !== id));
  }

  return (
    <div className="assistant-chat">
      <div className="assistant-chat__header">
        <div>
          <p className="summary-header__eyebrow">Kişisel finans asistanı</p>
          <h1>Asistan</h1>
        </div>
        <button
          className="button button--secondary"
          type="button"
          onClick={clear}
          disabled={loading || messages.length === 0}
        >
          <Trash2 size={18} aria-hidden="true" /> Sohbeti temizle
        </button>
      </div>

      {messages.length === 0 && (
        <section className="assistant-samples" aria-label="Örnek sorular">
          {sampleQuestions.map((question) => (
            <button
              key={question}
              type="button"
              onClick={() => void send(question)}
              disabled={loading}
            >
              {question}
            </button>
          ))}
        </section>
      )}

      <div
        className="assistant-chat__messages"
        ref={liveRef}
        aria-live="polite"
        aria-label="Sohbet mesajları"
      >
        {messages.map((message) => (
          <article
            className={`assistant-message assistant-message--${message.role.toLowerCase()}`}
            key={message.id}
          >
            <div className="assistant-message__meta">
              <span>{message.role === 'USER' ? 'Siz' : 'FinAsist'}</span>
              <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                {message.role === 'ASSISTANT' && message.content && (
                  <button
                    type="button"
                    onClick={() => void copyMessage(message.id, message.content)}
                    aria-label="Yanıtı kopyala"
                    title="Yanıtı kopyala"
                  >
                    {copiedId === message.id ? (
                      <Check size={14} aria-hidden="true" />
                    ) : (
                      <Copy size={14} aria-hidden="true" />
                    )}
                  </button>
                )}
                {!message.id.startsWith('gecici-') && (
                  <button
                    type="button"
                    onClick={() => void remove(message.id)}
                    aria-label="Bu mesajı sil"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <p>{message.content}</p>
          </article>
        ))}
        {loading && (
          <p className="assistant-chat__typing" role="status">
            FinAsist yazıyor…
          </p>
        )}
      </div>

      {status && (
        <p className="assistant-chat__status" role="status">
          {status}
        </p>
      )}

      <form className="assistant-chat__composer" onSubmit={submit}>
        <label htmlFor="assistant-message" className="sr-only">
          Asistanına sor
        </label>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
          <textarea
            id="assistant-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={500}
            rows={2}
            placeholder="Finansınızla ilgili bir soru sorun (Göndermek için Enter, yeni satır için Shift+Enter)"
          />
          <span
            style={{
              fontSize: '0.75rem',
              opacity: 0.7,
              textAlign: 'right',
            }}
          >
            {input.length} / 500
          </span>
        </div>
        <button
          className="button"
          type="submit"
          disabled={loading || input.trim().length === 0}
          aria-label="Mesajı gönder"
        >
          <Send size={20} aria-hidden="true" />
        </button>
      </form>
    </div>
  );
}
import { Send, Sparkles } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { askMechanicAI } from '../lib/aiGarage';
import type { CarProfile, Guide, ServiceLog } from '../types';
import { ModalDialog } from './Dialog';

interface MechanicModalProps {
  open: boolean;
  onClose: () => void;
  profile: CarProfile;
  logs: ServiceLog[];
  guides: Guide[];
}

interface ChatMsg {
  role: 'user' | 'ai';
  text: string;
}

export function MechanicModal({ open, onClose, profile, logs, guides }: MechanicModalProps) {
  const [question, setQuestion] = useState('');
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q || loading) return;

    setError('');
    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setQuestion('');
    setLoading(true);
    try {
      const answer = await askMechanicAI(q, { profile, logs, guides });
      setMessages((prev) => [...prev, { role: 'ai', text: answer }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка ИИ-механика');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalDialog open={open} onClose={onClose} title="ИИ-Механик по ВАЗ-21099">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        <div className="muted" style={{ fontSize: '0.82rem' }}>
          Знает ваш паспорт ({profile.mileage.toLocaleString('ru-RU')} км, карб 21083, {profile.panel}) и{' '}
          {logs.length} последних записей из бортжурнала.
        </div>

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            maxHeight: '48dvh',
            overflowY: 'auto',
          }}
        >
          {messages.length === 0 && (
            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '0.85rem',
                fontSize: '0.9rem',
                color: 'var(--muted)',
              }}
            >
              Примеры: «Пропал холостой ход на горячую, что смотреть первым делом?», «Какой зазор
              клапанов на 21083?», «Почему греется монтажный блок на печке?»
            </div>
          )}

          {messages.map((m, i) => (
            <div
              key={i}
              style={{
                alignSelf: m.role === 'user' ? 'flex-end' : 'stretch',
                maxWidth: m.role === 'user' ? '85%' : '100%',
                background: m.role === 'user' ? 'var(--accent-soft)' : 'var(--bg)',
                border: `1px solid ${m.role === 'user' ? 'var(--accent)' : 'var(--border)'}`,
                borderRadius: 12,
                padding: '0.7rem 0.85rem',
                whiteSpace: 'pre-wrap',
                fontSize: '0.92rem',
              }}
            >
              {m.role === 'ai' && (
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: 'var(--accent)',
                    marginBottom: 4,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                  }}
                >
                  <Sparkles size={13} /> Механик
                </div>
              )}
              {m.text}
            </div>
          ))}
        </div>

        {error && <div className="warning-box">{error}</div>}

        <form onSubmit={handleAsk} style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-end' }}>
          <div style={{ flex: 1 }}>
            <label htmlFor="ai-question" className="muted" style={{ display: 'none' }}>
              Вопрос механику
            </label>
            <input
              id="ai-question"
              placeholder="Спроси про симптом, узел или ключ..."
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
            />
          </div>
          <button type="submit" className="btn-primary" disabled={loading || !question.trim()}>
            <Send size={18} />
            {loading ? '...' : 'Спросить'}
          </button>
        </form>
      </div>
    </ModalDialog>
  );
}

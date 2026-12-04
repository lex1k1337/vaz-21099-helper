import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Circle,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Video,
  Wrench,
  X,
} from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import { parseGuideWithAI } from '../lib/aiGarage';
import { downloadGuideAsHtml } from '../lib/exportGuide';
import { deleteGuidePhoto, uploadGuidePhoto } from '../lib/garageStore';
import {
  CATEGORIES,
  STATUS_LABELS,
  type Category,
  type Guide,
  type GuidePart,
  type GuideStatus,
  type VideoLink,
} from '../types';
import { CAR_ZONES, CarBlueprint, matchGuidesForZone } from './CarBlueprint';
import { ModalDialog } from './Dialog';

interface GuidesTabProps {
  guides: Guide[];
  onSaveGuide: (guide: Guide) => Promise<void>;
  onDeleteGuide: (id: string) => Promise<void>;
}

const EMPTY_GUIDE = (): Guide => ({
  id: `guide-${Date.now()}`,
  title: '',
  category: 'Движок и Карб',
  status: 'planned',
  warnings: '',
  tools: [],
  parts: [],
  steps: [],
  videoLinks: [],
  photos: [],
  updatedAt: new Date().toISOString().slice(0, 10),
});

export function GuidesTab({ guides, onSaveGuide, onDeleteGuide }: GuidesTabProps) {
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState<Category | 'Все'>('Все');
  const [statusFilter, setStatusFilter] = useState<GuideStatus | 'all'>('all');
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [activeGuideId, setActiveGuideId] = useState<string | null>(null);
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null);
  const [uploading, setUploading] = useState(false);

  // Form text buffers for editing
  const [toolsText, setToolsText] = useState('');
  const [stepsText, setStepsText] = useState('');
  const [partsText, setPartsText] = useState('');
  const [videosText, setVideosText] = useState('');

  // AI auto-fill state
  const [aiUrl, setAiUrl] = useState('');
  const [aiRaw, setAiRaw] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState('');

  const activeGuide = guides.find((g) => g.id === activeGuideId) || null;
  const activeZone = selectedZoneId ? CAR_ZONES[selectedZoneId] : null;
  const zonePool = activeZone ? matchGuidesForZone(guides, activeZone) : guides;

  const filtered = zonePool.filter((g) => {
    if (catFilter !== 'Все' && g.category !== catFilter) return false;
    if (statusFilter !== 'all' && g.status !== statusFilter) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = [
        g.title,
        g.warnings,
        ...g.tools,
        ...g.parts.map((p) => `${p.name} ${p.code || ''} ${p.brandNote || ''}`),
        ...g.steps.map((s) => s.text),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const openEditor = (guide?: Guide, defaultCategory?: Category) => {
    const target = guide
      ? structuredClone(guide)
      : { ...EMPTY_GUIDE(), ...(defaultCategory ? { category: defaultCategory } : {}) };
    setEditingGuide(target);
    setToolsText(target.tools.join('\n'));
    setStepsText(target.steps.map((s) => s.text).join('\n'));
    setPartsText(
      target.parts
        .map((p) => [p.name, p.code || '', p.brandNote || ''].filter(Boolean).join(' | '))
        .join('\n')
    );
    setVideosText(
      target.videoLinks
        .map((v) => [v.title, v.url, v.timestamp || ''].filter(Boolean).join(' | '))
        .join('\n')
    );
    setAiUrl('');
    setAiRaw('');
    setAiError('');
  };

  const handleAiParse = async () => {
    if (!editingGuide || (!aiUrl.trim() && !aiRaw.trim())) return;
    setAiLoading(true);
    setAiError('');
    try {
      const draft = await parseGuideWithAI({ url: aiUrl.trim(), rawText: aiRaw.trim() });
      setEditingGuide({
        ...editingGuide,
        title: draft.title || editingGuide.title,
        category: draft.category,
        warnings: draft.warnings || editingGuide.warnings,
      });
      setToolsText(draft.tools.join('\n'));
      setStepsText(draft.steps.join('\n'));
      setPartsText(
        draft.parts
          .map((p) => [p.name, p.code || '', p.brandNote || ''].filter(Boolean).join(' | '))
          .join('\n')
      );
      setVideosText(
        draft.videoLinks
          .map((v) => [v.title, v.url, v.timestamp || ''].filter(Boolean).join(' | '))
          .join('\n')
      );
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Не удалось распарсить');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingGuide || !editingGuide.title.trim()) return;

    const tools = toolsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const steps = stepsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text, idx) => ({
        text,
        done: editingGuide.steps[idx]?.done || false,
      }));

    const parts: GuidePart[] = partsText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line) => {
        const [name = '', code = '', brandNote = ''] = line.split('|').map((x) => x.trim());
        return { name, code, brandNote, verdict: 'neutral' };
      });

    const videoLinks: VideoLink[] = videosText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((line) => {
        const [title = 'Видео', url = '', timestamp = ''] = line.split('|').map((x) => x.trim());
        return { title, url: url || title, timestamp };
      });

    await onSaveGuide({
      ...editingGuide,
      tools,
      steps,
      parts,
      videoLinks,
      updatedAt: new Date().toISOString().slice(0, 10),
    });

    setEditingGuide(null);
  };

  const toggleStep = async (guide: Guide, idx: number) => {
    const updated: Guide = {
      ...guide,
      steps: guide.steps.map((s, i) => (i === idx ? { ...s, done: !s.done } : s)),
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    await onSaveGuide(updated);
  };

  const cycleStatus = async (guide: Guide) => {
    const order: GuideStatus[] = ['planned', 'in_progress', 'done'];
    const next = order[(order.indexOf(guide.status) + 1) % order.length];
    await onSaveGuide({ ...guide, status: next, updatedAt: new Date().toISOString().slice(0, 10) });
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>, guide: Guide) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadGuidePhoto(file, guide.id);
      await onSaveGuide({
        ...guide,
        photos: [...guide.photos, url],
        updatedAt: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Не удалось загрузить фото');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <>
      <div className="row-between">
        <search style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <label htmlFor="guide-search" className="muted" style={{ display: 'none' }}>
            Поиск по методичкам
          </label>
          <div style={{ position: 'relative' }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--muted)',
                pointerEvents: 'none',
              }}
            />
            <input
              id="guide-search"
              type="search"
              placeholder="Поиск: датчик, карб, ЧЯ, кран..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ paddingLeft: '2.35rem' }}
            />
          </div>
        </search>
        <button type="button" className="btn-primary" onClick={() => openEditor()}>
          <Plus size={18} />
          Новая методичка
        </button>
      </div>

      <div className="chips-row" aria-label="Фильтр по узлу">
        {(['Все', ...CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            className={`chip ${catFilter === cat ? 'active' : ''}`}
            onClick={() => setCatFilter(cat)}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="chips-row" aria-label="Фильтр по статусу">
        {(
          [
            ['all', 'Все статусы'],
            ['planned', 'В планах'],
            ['in_progress', 'В процессе'],
            ['done', 'Сделано'],
          ] as const
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            className={`chip ${statusFilter === val ? 'active' : ''}`}
            onClick={() => setStatusFilter(val)}
          >
            {label}
          </button>
        ))}
      </div>

      <CarBlueprint
        guides={guides}
        selectedZoneId={selectedZoneId}
        onSelectZone={setSelectedZoneId}
      />

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
          <p style={{ margin: 0, fontWeight: 600 }}>Методичек не найдено</p>
          <p className="muted" style={{ marginTop: '0.35rem' }}>
            {activeZone
              ? `По зоне «${activeZone.label}» пока нет подходящих гайдов.`
              : 'Попробуй сбросить фильтр или добавь первую инструкцию.'}
          </p>
          {activeZone && (
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: '0.75rem' }}
              onClick={() => openEditor(undefined, activeZone.category)}
            >
              <Plus size={18} />
              Создать гайд ({activeZone.category})
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {filtered.map((g) => {
            const doneSteps = g.steps.filter((s) => s.done).length;
            return (
              <button
                key={g.id}
                type="button"
                className="card-interactive"
                onClick={() => setActiveGuideId(g.id)}
              >
                <div className="row-between" style={{ marginBottom: '0.45rem' }}>
                  <span className="badge badge-neutral">{g.category}</span>
                  <span className={`badge badge-${g.status}`}>{STATUS_LABELS[g.status]}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '1.02rem', marginBottom: '0.35rem' }}>
                  {g.title}
                </div>
                {g.warnings && (
                  <div
                    className="muted"
                    style={{
                      color: '#fca5a5',
                      fontSize: '0.82rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      marginBottom: '0.4rem',
                    }}
                  >
                    <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {g.warnings}
                    </span>
                  </div>
                )}
                <div className="muted" style={{ display: 'flex', gap: '0.9rem', flexWrap: 'wrap' }}>
                  <span>Шаги: {doneSteps}/{g.steps.length}</span>
                  <span>Инструмент: {g.tools.length}</span>
                  <span>Запчасти: {g.parts.length}</span>
                  {g.photos.length > 0 && <span>Фото: {g.photos.length}</span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Просмотр методички */}
      <ModalDialog
        open={Boolean(activeGuide)}
        onClose={() => setActiveGuideId(null)}
        title={activeGuide?.title || ''}
      >
        {activeGuide && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="row-between">
              <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap' }}>
                <span className="badge badge-neutral">{activeGuide.category}</span>
                <button
                  type="button"
                  className={`badge badge-${activeGuide.status}`}
                  style={{ minHeight: 32, padding: '0.2rem 0.65rem' }}
                  onClick={() => cycleStatus(activeGuide)}
                  title="Нажми, чтобы сменить статус"
                >
                  {STATUS_LABELS[activeGuide.status]} (сменить)
                </button>
              </div>
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => downloadGuideAsHtml(activeGuide)}
                  title="Скачать автономный HTML-файл для чтения без интернета"
                >
                  <Download size={16} />
                  HTML
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    const g = activeGuide;
                    setActiveGuideId(null);
                    openEditor(g);
                  }}
                >
                  <Pencil size={16} />
                  Править
                </button>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={async () => {
                    if (confirm(`Удалить методичку «${activeGuide.title}»?`)) {
                      await onDeleteGuide(activeGuide.id);
                      setActiveGuideId(null);
                    }
                  }}
                  aria-label="Удалить методичку"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            </div>

            {activeGuide.warnings && (
              <div className="warning-box">
                <strong style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.25rem' }}>
                  <AlertTriangle size={16} /> Подводные камни / Грабли
                </strong>
                <div>{activeGuide.warnings}</div>
              </div>
            )}

            {activeGuide.tools.length > 0 && (
              <section>
                <h2 style={{ fontSize: '0.95rem', margin: '0 0 0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Wrench size={16} /> Что взять из инструмента
                </h2>
                <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.25rem' }}>
                  {activeGuide.tools.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              </section>
            )}

            {activeGuide.parts.length > 0 && (
              <section>
                <h2 style={{ fontSize: '0.95rem', margin: '0 0 0.45rem' }}>Запчасти и артикулы</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {activeGuide.parts.map((p, i) => (
                    <div
                      key={i}
                      style={{
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 10,
                        padding: '0.65rem 0.8rem',
                      }}
                    >
                      <div style={{ fontWeight: 600 }}>
                        {p.name}{' '}
                        {p.code && (
                          <code style={{ color: 'var(--accent)', fontSize: '0.85rem' }}>
                            {p.code}
                          </code>
                        )}
                      </div>
                      {p.brandNote && <div className="muted" style={{ marginTop: 2 }}>{p.brandNote}</div>}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {activeGuide.steps.length > 0 && (
              <section>
                <h2 style={{ fontSize: '0.95rem', margin: '0 0 0.5rem' }}>
                  Пошаговый план (нажимай по ходу дела)
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {activeGuide.steps.map((s, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => toggleStep(activeGuide, i)}
                      style={{
                        justifyContent: 'flex-start',
                        textAlign: 'left',
                        padding: '0.7rem 0.8rem',
                        background: s.done ? 'var(--success-soft)' : 'var(--bg)',
                        borderColor: s.done ? 'rgba(34, 197, 94, 0.35)' : 'var(--border)',
                        fontWeight: 400,
                      }}
                    >
                      {s.done ? (
                        <CheckCircle2 size={20} style={{ color: 'var(--success)', flexShrink: 0 }} />
                      ) : (
                        <Circle size={20} style={{ color: 'var(--muted)', flexShrink: 0 }} />
                      )}
                      <span style={{ textDecoration: s.done ? 'line-through' : 'none', opacity: s.done ? 0.78 : 1 }}>
                        {i + 1}. {s.text}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {activeGuide.videoLinks.length > 0 && (
              <section>
                <h2 style={{ fontSize: '0.95rem', margin: '0 0 0.45rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Video size={16} /> Видео и ссылки
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
                  {activeGuide.videoLinks.map((v, i) => (
                    <a
                      key={i}
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '0.5rem',
                        padding: '0.65rem 0.85rem',
                        borderRadius: 10,
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        color: '#93c5fd',
                        textDecoration: 'none',
                      }}
                    >
                      <span>
                        {v.title} {v.timestamp && <strong style={{ color: 'var(--accent)' }}>[{v.timestamp}]</strong>}
                      </span>
                      <ExternalLink size={16} style={{ flexShrink: 0 }} />
                    </a>
                  ))}
                </div>
              </section>
            )}

            <section>
              <div className="row-between" style={{ marginBottom: '0.5rem' }}>
                <h2 style={{ fontSize: '0.95rem', margin: 0 }}>Фотки из гаража ({activeGuide.photos.length})</h2>
                <label className="btn-secondary" style={{ cursor: 'pointer' }}>
                  <Camera size={16} />
                  {uploading ? 'Сжимаю и гружу...' : 'Добавить фото'}
                  <input
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    disabled={uploading}
                    onChange={(e) => handlePhotoUpload(e, activeGuide)}
                  />
                </label>
              </div>
              {activeGuide.photos.length > 0 && (
                <div className="photo-grid">
                  {activeGuide.photos.map((src, i) => (
                    <div key={i} className="photo-thumb">
                      <a href={src} target="_blank" rel="noreferrer" style={{ display: 'block', width: '100%', height: '100%' }}>
                        <img src={src} alt={`Фото ${i + 1}`} loading="lazy" />
                      </a>
                      <button
                        type="button"
                        aria-label={`Удалить фото ${i + 1}`}
                        onClick={async () => {
                          if (!confirm('Удалить это фото?')) return;
                          await deleteGuidePhoto(src);
                          await onSaveGuide({
                            ...activeGuide,
                            photos: activeGuide.photos.filter((_, idx) => idx !== i),
                            updatedAt: new Date().toISOString().slice(0, 10),
                          });
                        }}
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          minHeight: 28,
                          width: 28,
                          padding: 0,
                          borderRadius: '50%',
                          background: 'rgba(11, 15, 23, 0.82)',
                          border: '1px solid rgba(239, 68, 68, 0.65)',
                          color: '#fca5a5',
                        }}
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </ModalDialog>

      {/* Создание / редактирование методички */}
      <ModalDialog
        open={Boolean(editingGuide)}
        onClose={() => setEditingGuide(null)}
        title={editingGuide?.title ? `Правка: ${editingGuide.title}` : 'Новая методичка'}
      >
        {editingGuide && (
          <form onSubmit={handleSaveForm}>
            <div
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border)',
                borderRadius: 12,
                padding: '0.85rem',
                marginBottom: '1rem',
              }}
            >
              <div
                style={{
                  fontWeight: 700,
                  fontSize: '0.92rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  marginBottom: '0.55rem',
                  color: 'var(--accent)',
                }}
              >
                <Sparkles size={16} /> Заполнить через ИИ (ссылка или заметки)
              </div>
              <div className="form-field" style={{ marginBottom: '0.55rem' }}>
                <label htmlFor="ai-url">Ссылка на статью (Drive2, Twokarburators и т.д.)</label>
                <input
                  id="ai-url"
                  type="url"
                  placeholder="https://..."
                  value={aiUrl}
                  onChange={(e) => setAiUrl(e.target.value)}
                />
              </div>
              <div className="form-field" style={{ marginBottom: '0.6rem' }}>
                <label htmlFor="ai-raw">Или сырой текст / свои заметки</label>
                <textarea
                  id="ai-raw"
                  style={{ minHeight: 64 }}
                  placeholder="Например: меняли краб, ключ на 10, сломали шпильку..."
                  value={aiRaw}
                  onChange={(e) => setAiRaw(e.target.value)}
                />
              </div>
              {aiError && (
                <div className="warning-box" style={{ marginBottom: '0.6rem', padding: '0.55rem' }}>
                  {aiError}
                </div>
              )}
              <button
                type="button"
                className="btn-secondary"
                style={{ width: '100%' }}
                disabled={aiLoading || (!aiUrl.trim() && !aiRaw.trim())}
                onClick={handleAiParse}
              >
                <Sparkles size={16} />
                {aiLoading ? 'Читаю и раскладываю по полкам...' : 'Распарсить через ИИ'}
              </button>
            </div>

            <div className="form-field">
              <label htmlFor="g-title">Название *</label>
              <input
                id="g-title"
                required
                placeholder="Например: Замена датчика Холла / трамблёра"
                value={editingGuide.title}
                onChange={(e) => setEditingGuide({ ...editingGuide, title: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="form-field">
                <label htmlFor="g-cat">Узел</label>
                <select
                  id="g-cat"
                  value={editingGuide.category}
                  onChange={(e) =>
                    setEditingGuide({ ...editingGuide, category: e.target.value as Category })
                  }
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="g-status">Статус</label>
                <select
                  id="g-status"
                  value={editingGuide.status}
                  onChange={(e) =>
                    setEditingGuide({ ...editingGuide, status: e.target.value as GuideStatus })
                  }
                >
                  <option value="planned">В планах</option>
                  <option value="in_progress">В процессе</option>
                  <option value="done">Сделано</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="g-warn">Грабли / предупреждения (что не сломать)</label>
              <textarea
                id="g-warn"
                placeholder="Например: Не крутить стартером со снятым ВВ-проводом, сгорит коммутатор"
                value={editingGuide.warnings}
                onChange={(e) => setEditingGuide({ ...editingGuide, warnings: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label htmlFor="g-tools">Инструмент (каждый с новой строки)</label>
              <textarea
                id="g-tools"
                placeholder={'Ключ на 10\nОтвёртка крестовая\nWD-40'}
                value={toolsText}
                onChange={(e) => setToolsText(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="g-parts">Запчасти (формат: Название | Артикул | Заметка по бренду)</label>
              <textarea
                id="g-parts"
                placeholder="Кран печки | LVC 0108 | Лузар керамика ок"
                value={partsText}
                onChange={(e) => setPartsText(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="g-steps">Шаги ремонта (каждый шаг с новой строки)</label>
              <textarea
                id="g-steps"
                style={{ minHeight: 120 }}
                placeholder={'Скинуть клемму АКБ\nОткрутить 2 болта...\nПоставить новое'}
                value={stepsText}
                onChange={(e) => setStepsText(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="g-videos">Ссылки на видео (формат: Описание | URL | Таймкод)</label>
              <textarea
                id="g-videos"
                placeholder="Разборка трамблёра | https://youtube.com/... | 03:45"
                value={videosText}
                onChange={(e) => setVideosText(e.target.value)}
              />
            </div>

            <div className="row-between" style={{ marginTop: '0.5rem' }}>
              <button type="button" className="btn-secondary" onClick={() => setEditingGuide(null)}>
                Отмена
              </button>
              <button type="submit" className="btn-primary">
                Сохранить методичку
              </button>
            </div>
          </form>
        )}
      </ModalDialog>
    </>
  );
}

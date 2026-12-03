import { Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CATEGORIES, type Category, type ServiceLog } from '../types';
import { ModalDialog } from './Dialog';

interface LogsTabProps {
  logs: ServiceLog[];
  currentMileage: number;
  onSaveLog: (log: ServiceLog) => Promise<void>;
  onDeleteLog: (id: string) => Promise<void>;
}

export function LogsTab({ logs, currentMileage, onSaveLog, onDeleteLog }: LogsTabProps) {
  const [openAdd, setOpenAdd] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Category>('Движок и Карб');
  const [mileage, setMileage] = useState(String(currentMileage));
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [brand, setBrand] = useState('');
  const [partCode, setPartCode] = useState('');
  const [price, setPrice] = useState('');
  const [notes, setNotes] = useState('');

  const totalSpent = logs.reduce((sum, l) => sum + (Number(l.price) || 0), 0);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await onSaveLog({
      id: `log-${Date.now()}`,
      title: title.trim(),
      category,
      mileage: Number(mileage) || currentMileage,
      date,
      brand: brand.trim(),
      partCode: partCode.trim(),
      price: Number(price) || 0,
      notes: notes.trim(),
    });
    setTitle('');
    setBrand('');
    setPartCode('');
    setPrice('');
    setNotes('');
    setOpenAdd(false);
  };

  return (
    <>
      <div className="card row-between">
        <div>
          <div className="muted">Всего записей: {logs.length}</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 700, marginTop: 2 }}>
            Потрачено: {totalSpent.toLocaleString('ru-RU')} ₽
          </div>
        </div>
        <button
          type="button"
          className="btn-primary"
          onClick={() => {
            setMileage(String(currentMileage));
            setOpenAdd(true);
          }}
        >
          <Plus size={18} />
          Добавить замену
        </button>
      </div>

      {logs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
          Пока пусто. Записывай сюда замены, чтобы видеть, сколько прожила каждая деталь.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          {logs.map((log) => {
            const kmSince = Math.max(0, currentMileage - log.mileage);
            return (
              <div key={log.id} className="card">
                <div className="row-between" style={{ marginBottom: '0.35rem' }}>
                  <span className="badge badge-neutral">{log.category}</span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="muted">{log.date}</span>
                    <button
                      type="button"
                      className="btn-danger"
                      style={{ minHeight: 34, padding: '0.25rem 0.45rem' }}
                      aria-label={`Удалить запись ${log.title}`}
                      onClick={() => {
                        if (confirm(`Удалить запись «${log.title}»?`)) {
                          onDeleteLog(log.id);
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ fontWeight: 700, fontSize: '1rem' }}>{log.title}</div>

                <div
                  style={{
                    display: 'flex',
                    gap: '0.85rem',
                    flexWrap: 'wrap',
                    marginTop: '0.35rem',
                    fontSize: '0.86rem',
                  }}
                >
                  <span>
                    Пробег: <strong>{log.mileage.toLocaleString('ru-RU')} км</strong>
                  </span>
                  <span style={{ color: '#86efac' }}>
                    Прошла: <strong>+{kmSince.toLocaleString('ru-RU')} км</strong>
                  </span>
                  {log.price > 0 && (
                    <span style={{ color: '#fdba74' }}>
                      <strong>{log.price.toLocaleString('ru-RU')} ₽</strong>
                    </span>
                  )}
                </div>

                {(log.brand || log.partCode) && (
                  <div className="muted" style={{ marginTop: '0.35rem' }}>
                    Бренд: {log.brand || '—'} {log.partCode && `(${log.partCode})`}
                  </div>
                )}
                {log.notes && (
                  <div className="muted" style={{ marginTop: '0.3rem', color: '#cbd5e1' }}>
                    {log.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ModalDialog open={openAdd} onClose={() => setOpenAdd(false)} title="Новая запись в бортжурнал">
        <form onSubmit={handleAdd}>
          <div className="form-field">
            <label htmlFor="log-title">Что сделали / поменяли *</label>
            <input
              id="log-title"
              required
              placeholder="Например: Замена бегунка и крышки трамблёра"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="log-mileage">Пробег (км)</label>
              <input
                id="log-mileage"
                type="text"
                inputMode="numeric"
                value={mileage}
                onChange={(e) => setMileage(e.target.value.replace(/\D/g, ''))}
              />
            </div>
            <div className="form-field">
              <label htmlFor="log-date">Дата</label>
              <input id="log-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="log-cat">Узел</label>
              <select
                id="log-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="log-price">Цена (₽)</label>
              <input
                id="log-price"
                type="text"
                inputMode="numeric"
                placeholder="0"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="log-brand">Производитель / бренд</label>
              <input
                id="log-brand"
                placeholder="ДААЗ, Luzar, SS20..."
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="log-code">Артикул</label>
              <input
                id="log-code"
                placeholder="2108-..."
                value={partCode}
                onChange={(e) => setPartCode(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="log-notes">Заметка</label>
            <textarea
              id="log-notes"
              placeholder="Впечатления, нюансы установки, когда проверить снова"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="row-between">
            <button type="button" className="btn-secondary" onClick={() => setOpenAdd(false)}>
              Отмена
            </button>
            <button type="submit" className="btn-primary">
              Сохранить запись
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}

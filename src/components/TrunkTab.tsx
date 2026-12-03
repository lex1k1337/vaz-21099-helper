import { Check, Package, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { CATEGORIES, type Category, type TrunkPart } from '../types';
import { ModalDialog } from './Dialog';

interface TrunkTabProps {
  parts: TrunkPart[];
  onSavePart: (part: TrunkPart) => Promise<void>;
  onDeletePart: (id: string) => Promise<void>;
}

export function TrunkTab({ parts, onSavePart, onDeletePart }: TrunkTabProps) {
  const [filter, setFilter] = useState<'all' | 'stock' | 'buy'>('all');
  const [openAdd, setOpenAdd] = useState(false);

  const [name, setName] = useState('');
  const [partCode, setPartCode] = useState('');
  const [brand, setBrand] = useState('');
  const [category, setCategory] = useState<Category>('Движок и Карб');
  const [quantity, setQuantity] = useState('1');
  const [inStock, setInStock] = useState(true);
  const [note, setNote] = useState('');

  const filtered = parts.filter((p) => {
    if (filter === 'stock') return p.inStock;
    if (filter === 'buy') return !p.inStock;
    return true;
  });

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await onSavePart({
      id: `part-${Date.now()}`,
      name: name.trim(),
      partCode: partCode.trim(),
      brand: brand.trim(),
      category,
      quantity: Math.max(1, Number(quantity) || 1),
      inStock,
      note: note.trim(),
    });
    setName('');
    setPartCode('');
    setBrand('');
    setQuantity('1');
    setInStock(true);
    setNote('');
    setOpenAdd(false);
  };

  return (
    <>
      <div className="row-between">
        <div className="chips-row" style={{ flex: 1 }}>
          <button
            type="button"
            className={`chip ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            Все ({parts.length})
          </button>
          <button
            type="button"
            className={`chip ${filter === 'stock' ? 'active' : ''}`}
            onClick={() => setFilter('stock')}
          >
            В багажнике ({parts.filter((p) => p.inStock).length})
          </button>
          <button
            type="button"
            className={`chip ${filter === 'buy' ? 'active' : ''}`}
            onClick={() => setFilter('buy')}
          >
            Купить ({parts.filter((p) => !p.inStock).length})
          </button>
        </div>

        <button type="button" className="btn-primary" onClick={() => setOpenAdd(true)}>
          <Plus size={18} />
          Добавить
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2rem 1rem' }}>
          Список пуст. Закидывай сюда запчасти, которые уже лежат в запасе или нужно купить.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
          {filtered.map((p) => (
            <div key={p.id} className="card">
              <div className="row-between" style={{ marginBottom: '0.4rem' }}>
                <span className="badge badge-neutral">{p.category}</span>
                <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`badge ${p.inStock ? 'badge-done' : 'badge-planned'}`}
                    style={{ minHeight: 32, padding: '0.2rem 0.6rem' }}
                    onClick={() => onSavePart({ ...p, inStock: !p.inStock })}
                  >
                    {p.inStock ? <Package size={14} /> : <ShoppingCart size={14} />}
                    {p.inStock ? 'В наличии' : 'Надо купить'}
                  </button>
                  <button
                    type="button"
                    className="btn-danger"
                    style={{ minHeight: 32, padding: '0.2rem 0.45rem' }}
                    aria-label={`Удалить ${p.name}`}
                    onClick={() => onDeletePart(p.id)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>

              <div style={{ fontWeight: 700 }}>
                {p.name} <span className="muted">× {p.quantity}</span>
              </div>

              {(p.brand || p.partCode) && (
                <div className="muted" style={{ marginTop: 3 }}>
                  {p.brand} {p.partCode && <code style={{ color: 'var(--accent)' }}>{p.partCode}</code>}
                </div>
              )}

              {p.note && <div className="muted" style={{ marginTop: 3, color: '#cbd5e1' }}>{p.note}</div>}
            </div>
          ))}
        </div>
      )}

      <ModalDialog open={openAdd} onClose={() => setOpenAdd(false)} title="Добавить деталь">
        <form onSubmit={handleAdd}>
          <div className="form-field">
            <label htmlFor="p-name">Название детали *</label>
            <input
              id="p-name"
              required
              placeholder="Например: Прокладка клапанной крышки"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="p-cat">Узел</label>
              <select
                id="p-cat"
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
              <label htmlFor="p-qty">Количество</label>
              <input
                id="p-qty"
                type="text"
                inputMode="numeric"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value.replace(/\D/g, ''))}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-field">
              <label htmlFor="p-brand">Бренд</label>
              <input
                id="p-brand"
                placeholder="БРТ, Luzar..."
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="p-code">Артикул</label>
              <input
                id="p-code"
                placeholder="2108-..."
                value={partCode}
                onChange={(e) => setPartCode(e.target.value)}
              />
            </div>
          </div>

          <div className="form-field">
            <label htmlFor="p-note">Заметка</label>
            <input
              id="p-note"
              placeholder="Где лежит / какую именно брать"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <input
              id="p-stock"
              type="checkbox"
              checked={inStock}
              onChange={(e) => setInStock(e.target.checked)}
              style={{ width: 20, height: 20, accentColor: 'var(--accent)' }}
            />
            <label htmlFor="p-stock" style={{ fontWeight: 600 }}>
              Уже куплено (лежит в багажнике / гараже)
            </label>
          </div>

          <div className="row-between">
            <button type="button" className="btn-secondary" onClick={() => setOpenAdd(false)}>
              Отмена
            </button>
            <button type="submit" className="btn-primary">
              <Check size={18} />
              Сохранить
            </button>
          </div>
        </form>
      </ModalDialog>
    </>
  );
}

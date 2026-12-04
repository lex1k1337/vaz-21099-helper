import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { Category, Guide } from '../types';

export type BlueprintView = 'side' | 'front' | 'rear' | 'top';

export interface CarZone {
  id: string;
  label: string;
  category: Category;
  keywords: string[];
}

export const CAR_ZONES: Record<string, CarZone> = {
  engine: {
    id: 'engine',
    label: 'Движок и Карб (под капотом)',
    category: 'Движок и Карб',
    keywords: ['карб', 'солекс', 'двиг', 'мотор', 'грм', 'свеч', 'эмк', 'хх', 'холост', 'клапан', 'масл', 'термостат', 'трамбл'],
  },
  headlights: {
    id: 'headlights',
    label: 'Фары и передняя оптика',
    category: 'Электрика / ЧЯ',
    keywords: ['фар', 'ламп', 'свет', 'поворот', 'габарит', 'масс', 'реле'],
  },
  wipers: {
    id: 'wipers',
    label: 'Дворники и лобовое',
    category: 'Электрика / ЧЯ',
    keywords: ['дворник', 'стеклоочистител', 'щетк', 'омывател', 'моторчик', 'лобов'],
  },
  chya: {
    id: 'chya',
    label: 'Монтажный блок (ЧЯ) и проводка',
    category: 'Электрика / ЧЯ',
    keywords: ['чя', 'блок', 'предохранител', 'реле', 'провод', 'масс', 'акб', 'генератор', 'стартер'],
  },
  interior: {
    id: 'interior',
    label: 'Салон, печка и панель',
    category: 'Салон и Печка',
    keywords: ['печк', 'кран', 'панел', 'торпед', 'салон', 'прибор', 'трос', 'радиатор печ'],
  },
  front_susp: {
    id: 'front_susp',
    label: 'Передняя ходовка и тормоза',
    category: 'Ходовка и Тормоза',
    keywords: ['стойк', 'шаров', 'шрус', 'гранат', 'тормоз', 'суппорт', 'колодк', 'рулев', 'краб', 'рычаг', 'подшипник', 'колес'],
  },
  rear_susp: {
    id: 'rear_susp',
    label: 'Задняя ходовка и тормоза',
    category: 'Ходовка и Тормоза',
    keywords: ['барабан', 'ручник', 'трос ручник', 'балка', 'амортизатор', 'пружин', 'колдун', 'задн', 'подшипник'],
  },
  body: {
    id: 'body',
    label: 'Кузов, двери и пороги',
    category: 'Кузов',
    keywords: ['двер', 'порог', 'кузов', 'замок', 'ручк', 'стеклопод', 'бампер', 'арк', 'днищ'],
  },
  rear_lights: {
    id: 'rear_lights',
    label: 'Задние фонари и багажник',
    category: 'Электрика / ЧЯ',
    keywords: ['фонар', 'стоп', 'задн', 'багажник', 'подсветк', 'плат'],
  },
  exhaust: {
    id: 'exhaust',
    label: 'Выхлоп и топливный бак',
    category: 'Движок и Карб',
    keywords: ['глушител', 'выхлоп', 'резонатор', 'штаны', 'бак', 'бензо', 'топлив'],
  },
};

export function matchGuidesForZone(guides: Guide[], zone: CarZone): Guide[] {
  // 1. Сначала отсекаем по категории узла (чтобы печка и дворники не лезли в ходовку)
  const inCategory = guides.filter((g) => g.category === zone.category);

  // 2. Внутри категории ищем точное совпадение по ключевым словам зоны (в названии, запчастях и граблях)
  return inCategory.filter((g) => {
    const hay = [
      g.title,
      g.warnings,
      ...g.parts.map((p) => `${p.name} ${p.code || ''}`),
    ]
      .join(' ')
      .toLowerCase();
    return zone.keywords.some((kw) => hay.includes(kw));
  });
}

interface CarBlueprintProps {
  guides: Guide[];
  selectedZoneId: string | null;
  onSelectZone: (zoneId: string | null) => void;
}

const VIEW_LABELS: { id: BlueprintView; label: string }[] = [
  { id: 'side', label: 'Сбоку' },
  { id: 'front', label: 'Спереди' },
  { id: 'rear', label: 'Сзади' },
  { id: 'top', label: 'Схема' },
];

export function CarBlueprint({ guides, selectedZoneId, onSelectZone }: CarBlueprintProps) {
  const [view, setView] = useState<BlueprintView>('side');
  const [collapsed, setCollapsed] = useState(false);

  const toggleZone = (zoneId: string) => {
    onSelectZone(selectedZoneId === zoneId ? null : zoneId);
  };

  const zoneStyle = (zoneId: string) => {
    const active = selectedZoneId === zoneId;
    return {
      fill: active ? 'rgba(249, 115, 22, 0.34)' : 'rgba(249, 115, 22, 0.08)',
      stroke: active ? '#f97316' : 'rgba(249, 115, 22, 0.55)',
      strokeWidth: active ? 2.4 : 1.4,
      cursor: 'pointer',
      transition: 'all 0.15s ease',
    };
  };

  const selectedZone = selectedZoneId ? CAR_ZONES[selectedZoneId] : null;
  const matchedCount = selectedZone ? matchGuidesForZone(guides, selectedZone).length : 0;

  return (
    <section className="card" style={{ padding: '0.8rem 0.9rem' }} aria-label="Интерактивная схема ВАЗ-21099">
      <div className="row-between" style={{ marginBottom: collapsed ? 0 : '0.6rem' }}>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          style={{
            minHeight: 34,
            padding: '0.2rem 0.4rem',
            fontSize: '0.92rem',
            fontWeight: 700,
            color: 'var(--text)',
          }}
        >
          Схема ВАЗ-21099
          {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </button>

        {!collapsed && (
          <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
            {VIEW_LABELS.map((v) => (
              <button
                key={v.id}
                type="button"
                className={`chip ${view === v.id ? 'active' : ''}`}
                style={{ minHeight: 30, padding: '0.2rem 0.6rem', fontSize: '0.78rem' }}
                onClick={() => setView(v.id)}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!collapsed && (
        <>
          <div
            style={{
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              padding: '0.5rem',
            }}
          >
            {view === 'side' && (
              <svg viewBox="0 0 767 253" width="100%" style={{ display: 'block', maxHeight: 205 }}>
                <image href="./vaz-side.png" x="0" y="0" width="767" height="253" />

                {/* Кликабельные зоны (сбоку, подогнано под чертёж 21099) */}
                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Фары и поворотники">
                  <rect x="16" y="104" width="42" height="36" rx="6" style={zoneStyle('headlights')} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Движок и Карб">
                  <rect x="62" y="84" width="150" height="60" rx="10" style={zoneStyle('engine')} />
                  <title>Движок и Карб</title>
                </g>

                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <rect x="208" y="24" width="104" height="58" rx="8" style={zoneStyle('wipers')} />
                  <title>Дворники и лобовое</title>
                </g>

                <g onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <rect x="318" y="18" width="96" height="70" rx="8" style={zoneStyle('interior')} />
                  <title>Салон, печка и панель</title>
                </g>

                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Двери и кузов">
                  <rect x="228" y="96" width="308" height="92" rx="10" style={zoneStyle('body')} />
                  <title>Кузов, двери и пороги</title>
                </g>

                <g onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя ходовка">
                  <circle cx="145" cy="196" r="50" style={zoneStyle('front_susp')} />
                  <title>Передняя ходовка и тормоза</title>
                </g>

                <g onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <circle cx="585" cy="196" r="50" style={zoneStyle('rear_susp')} />
                  <title>Задняя ходовка и тормоза</title>
                </g>

                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Задние фонари и багажник">
                  <rect x="676" y="106" width="68" height="42" rx="6" style={zoneStyle('rear_lights')} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="642" y="180" width="88" height="28" rx="6" style={zoneStyle('exhaust')} />
                  <title>Выхлоп и топливный бак</title>
                </g>
              </svg>
            )}

            {view === 'front' && (
              <svg viewBox="0 0 334 248" width="100%" style={{ display: 'block', maxHeight: 205 }}>
                <image href="./vaz-front.png" x="0" y="0" width="334" height="248" />

                {/* Кликабельные зоны (спереди, подогнано под чертёж 21099) */}
                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <rect x="46" y="20" width="242" height="62" rx="8" style={zoneStyle('wipers')} />
                  <title>Дворники и лобовое</title>
                </g>

                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Левая фара">
                  <rect x="34" y="108" width="76" height="34" rx="6" style={zoneStyle('headlights')} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Правая фара">
                  <rect x="224" y="108" width="76" height="34" rx="6" style={zoneStyle('headlights')} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и ДВС">
                  <rect x="114" y="86" width="106" height="58" rx="8" style={zoneStyle('engine')} />
                  <title>Движок и Карб</title>
                </g>

                <g onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя подвеска">
                  <rect x="24" y="186" width="42" height="54" rx="6" style={zoneStyle('front_susp')} />
                  <rect x="268" y="186" width="42" height="54" rx="6" style={zoneStyle('front_susp')} />
                  <title>Передняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'rear' && (
              <svg viewBox="0 0 334 243" width="100%" style={{ display: 'block', maxHeight: 205 }}>
                <image href="./vaz-rear.png" x="0" y="0" width="334" height="243" />

                {/* Кликабельные зоны (сзади, подогнано под чертёж 21099) */}
                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Левый фонарь">
                  <rect x="34" y="116" width="72" height="36" rx="6" style={zoneStyle('rear_lights')} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Правый фонарь">
                  <rect x="228" y="116" width="72" height="36" rx="6" style={zoneStyle('rear_lights')} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника и кузов">
                  <rect x="110" y="116" width="114" height="36" rx="6" style={zoneStyle('body')} />
                  <title>Кузов и крышка багажника</title>
                </g>

                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="68" y="184" width="198" height="30" rx="6" style={zoneStyle('exhaust')} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                <g onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <rect x="30" y="184" width="40" height="52" rx="6" style={zoneStyle('rear_susp')} />
                  <rect x="264" y="184" width="40" height="52" rx="6" style={zoneStyle('rear_susp')} />
                  <title>Задняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'top' && (
              <svg viewBox="0 0 420 155" width="100%" style={{ display: 'block', maxHeight: 175 }}>
                {/* Контур кузова сверху */}
                <rect
                  x="30"
                  y="24"
                  width="360"
                  height="107"
                  rx="14"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="2.4"
                />
                {/* Лобовое и заднее стекло */}
                <path d="M138 30 L156 38 L156 117 L138 125" fill="none" stroke="#64748b" strokeWidth="1.8" />
                <path d="M298 30 L280 38 L280 117 L298 125" fill="none" stroke="#64748b" strokeWidth="1.8" />

                {/* Моторный отсек */}
                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Мотор и Карб">
                  <rect x="44" y="40" width="68" height="75" rx="8" style={zoneStyle('engine')} />
                  <text x="78" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" pointerEvents="none">
                    ДВС
                  </text>
                  <text x="78" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="8.5" pointerEvents="none">
                    Солекс
                  </text>
                </g>

                {/* ЧЯ / Электрика */}
                <g onClick={() => toggleZone('chya')} role="button" tabIndex={0} aria-label="ЧЯ и проводка">
                  <rect x="116" y="32" width="34" height="36" rx="6" style={zoneStyle('chya')} />
                  <text x="133" y="53" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" pointerEvents="none">
                    ЧЯ
                  </text>
                </g>

                {/* Дворники */}
                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники">
                  <rect x="116" y="86" width="34" height="36" rx="6" style={zoneStyle('wipers')} />
                  <text x="133" y="107" textAnchor="middle" fill="#cbd5e1" fontSize="8" pointerEvents="none">
                    Щётки
                  </text>
                </g>

                {/* Печка и панель */}
                <g onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Печка и панель">
                  <rect x="160" y="38" width="52" height="79" rx="8" style={zoneStyle('interior')} />
                  <text x="186" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" pointerEvents="none">
                    Печка
                  </text>
                  <text x="186" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="8" pointerEvents="none">
                    Панель
                  </text>
                </g>

                {/* Кузов / салон */}
                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Кузов и двери">
                  <rect x="218" y="38" width="60" height="79" rx="8" style={zoneStyle('body')} />
                  <text x="248" y="81" textAnchor="middle" fill="#cbd5e1" fontSize="9.5" pointerEvents="none">
                    Кузов
                  </text>
                </g>

                {/* Бак / Выхлоп */}
                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Бак и выхлоп">
                  <rect x="298" y="42" width="76" height="71" rx="8" style={zoneStyle('exhaust')} />
                  <text x="336" y="75" textAnchor="middle" fill="#cbd5e1" fontSize="9" pointerEvents="none">
                    Бак /
                  </text>
                  <text x="336" y="88" textAnchor="middle" fill="#cbd5e1" fontSize="9" pointerEvents="none">
                    Выхлоп
                  </text>
                </g>
              </svg>
            )}
          </div>

          <div className="row-between" style={{ marginTop: '0.55rem' }}>
            {selectedZone ? (
              <>
                <span style={{ fontSize: '0.84rem', color: '#fdba74', fontWeight: 600 }}>
                  Зона: {selectedZone.label} ({matchedCount})
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ minHeight: 30, padding: '0.2rem 0.55rem', fontSize: '0.78rem' }}
                  onClick={() => onSelectZone(null)}
                >
                  <RotateCcw size={13} />
                  Сбросить
                </button>
              </>
            ) : (
              <span className="muted" style={{ fontSize: '0.8rem' }}>
                Нажми на любой узел на схеме, чтобы отфильтровать гайды
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

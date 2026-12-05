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
  { id: 'top', label: 'Сверху' },
];

export function CarBlueprint({ guides, selectedZoneId, onSelectZone }: CarBlueprintProps) {
  const [view, setView] = useState<BlueprintView>('side');
  const [collapsed, setCollapsed] = useState(false);

  const toggleZone = (zoneId: string) => {
    onSelectZone(selectedZoneId === zoneId ? null : zoneId);
  };

  const zoneStyle = (zoneId: string, scale = 1) => {
    const active = selectedZoneId === zoneId;
    return {
      fill: 'transparent',
      pointerEvents: 'all' as const,
      stroke: active ? '#fb923c' : 'rgba(249, 115, 22, 0.78)',
      strokeWidth: (active ? 3.2 : 1.7) * scale,
      filter: active ? 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.85))' : 'none',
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
              <svg viewBox="0 0 612 224" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-side.png?v=3" x="0" y="0" width="612" height="224" />

                {/* Задние фонари (слева) */}
                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Задние фонари и багажник">
                  <rect x="14" y="98" width="32" height="30" rx="5" style={zoneStyle('rear_lights', 1.3)} />
                  <title>Задние фонари и багажник</title>
                </g>

                {/* Выхлоп и бак */}
                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="40" y="156" width="62" height="22" rx="5" style={zoneStyle('exhaust', 1.3)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Заднее колесо / ходовка */}
                <g onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <circle cx="144" cy="168" r="42" style={zoneStyle('rear_susp', 1.3)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>

                {/* Двери и кузов */}
                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Кузов и двери">
                  <rect x="172" y="84" width="234" height="76" rx="8" style={zoneStyle('body', 1.3)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Салон и печка */}
                <g onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <rect x="200" y="14" width="144" height="64" rx="8" style={zoneStyle('interior', 1.3)} />
                  <title>Салон, печка и панель</title>
                </g>

                {/* Дворники и лобовое (чётко по наклону стекла) */}
                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="348,18 368,18 450,74 426,74" style={zoneStyle('wipers', 1.3)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* Движок и Карб (справа) */}
                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Движок и Карб">
                  <rect x="438" y="68" width="124" height="54" rx="8" style={zoneStyle('engine', 1.3)} />
                  <title>Движок и Карб</title>
                </g>

                {/* Переднее колесо / ходовка */}
                <g onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя ходовка">
                  <circle cx="490" cy="168" r="42" style={zoneStyle('front_susp', 1.3)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>

                {/* Фары и поворотники */}
                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Фары и передняя оптика">
                  <rect x="564" y="92" width="34" height="32" rx="5" style={zoneStyle('headlights', 1.3)} />
                  <title>Фары и передняя оптика</title>
                </g>
              </svg>
            )}

            {view === 'front' && (
              <svg viewBox="0 0 256 222" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-front.png?v=3" x="0" y="0" width="256" height="222" />

                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="56,20 200,20 222,74 34,74" style={zoneStyle('wipers', 0.9)} />
                  <title>Дворники и лобовое</title>
                </g>

                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Левая фара">
                  <rect x="28" y="94" width="60" height="28" rx="5" style={zoneStyle('headlights', 0.9)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Правая фара">
                  <rect x="168" y="94" width="60" height="28" rx="5" style={zoneStyle('headlights', 0.9)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и ДВС">
                  <rect x="92" y="82" width="72" height="52" rx="6" style={zoneStyle('engine', 0.9)} />
                  <title>Движок и Карб</title>
                </g>

                <g onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя подвеска">
                  <rect x="18" y="148" width="34" height="60" rx="5" style={zoneStyle('front_susp', 0.9)} />
                  <rect x="204" y="148" width="34" height="60" rx="5" style={zoneStyle('front_susp', 0.9)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'rear' && (
              <svg viewBox="0 0 256 220" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-rear.png?v=3" x="0" y="0" width="256" height="220" />

                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Левый фонарь">
                  <rect x="24" y="100" width="62" height="28" rx="5" style={zoneStyle('rear_lights', 0.9)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Правый фонарь">
                  <rect x="170" y="100" width="62" height="28" rx="5" style={zoneStyle('rear_lights', 0.9)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника и кузов">
                  <rect x="90" y="96" width="76" height="34" rx="5" style={zoneStyle('body', 0.9)} />
                  <title>Кузов и крышка багажника</title>
                </g>

                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="54" y="154" width="148" height="22" rx="5" style={zoneStyle('exhaust', 0.9)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                <g onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <rect x="20" y="154" width="34" height="54" rx="5" style={zoneStyle('rear_susp', 0.9)} />
                  <rect x="202" y="154" width="34" height="54" rx="5" style={zoneStyle('rear_susp', 0.9)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'top' && (
              <svg viewBox="0 0 612 248" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-top.png?v=3" x="0" y="0" width="612" height="248" />

                {/* Выхлоп / бак (слева) */}
                <g onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Бак и выхлоп">
                  <rect x="16" y="34" width="76" height="180" rx="10" style={zoneStyle('exhaust', 1.3)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Кузов / крыша */}
                <g onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Кузов и двери">
                  <rect x="162" y="24" width="184" height="200" rx="10" style={zoneStyle('body', 1.3)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Дворники / лобовое (по контуру стекла) */}
                <g onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники">
                  <polygon points="354,46 426,28 442,124 426,220 354,202 362,124" style={zoneStyle('wipers', 1.3)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* ЧЯ / электрика */}
                <g onClick={() => toggleZone('chya')} role="button" tabIndex={0} aria-label="ЧЯ и проводка">
                  <rect x="444" y="26" width="60" height="72" rx="8" style={zoneStyle('chya', 1.3)} />
                  <title>Монтажный блок (ЧЯ) и проводка</title>
                </g>

                {/* Движок / Солекс (справа) */}
                <g onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Мотор и Карб">
                  <rect x="444" y="106" width="144" height="114" rx="10" style={zoneStyle('engine', 1.3)} />
                  <title>Движок и Карб</title>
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

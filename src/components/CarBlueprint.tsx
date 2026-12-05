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
    keywords: ['двер', 'порог', 'кузов', 'замок', 'ручк', 'стеклопод', 'арк', 'днищ', 'багажник'],
  },
  bumpers: {
    id: 'bumpers',
    label: 'Бампера и обвес',
    category: 'Кузов',
    keywords: ['бампер', 'креплени', 'клык', 'решётк', 'решетк', 'губа', 'фартук'],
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
      fill: active ? 'rgba(249, 115, 22, 0.28)' : 'transparent',
      pointerEvents: 'all' as const,
      stroke: active ? '#f97316' : 'transparent',
      strokeWidth: active ? 2.2 * scale : 0,
      filter: active ? 'drop-shadow(0 0 6px rgba(249, 115, 22, 0.75))' : 'none',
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

                {/* Задние фонари */}
                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Задние фонари">
                  <polygon points="20,101 36,101 36,123 16,123" style={zoneStyle('rear_lights', 1.3)} />
                  <title>Задние фонари и багажник</title>
                </g>

                {/* Задний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <polygon points="14,128 66,128 66,145 18,145" style={zoneStyle('bumpers', 1.3)} />
                  <title>Бампера и обвес</title>
                </g>

                {/* Выхлоп и бак */}
                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="44" y="151" width="56" height="14" rx="4" style={zoneStyle('exhaust', 1.3)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Заднее колесо / ходовка */}
                <g className="car-zone" onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <ellipse cx="149" cy="164" rx="43" ry="42" style={zoneStyle('rear_susp', 1.3)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>

                {/* Двери и кузов */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Двери и кузов">
                  <polygon points="162,86 427,86 427,153 195,153 186,126 162,110" style={zoneStyle('body', 1.3)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Салон и печка */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <polygon points="184,23 336,23 386,71 166,71" style={zoneStyle('interior', 1.3)} />
                  <title>Салон, печка и панель</title>
                </g>

                {/* Дворники и лобовое (по контуру) */}
                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="348,20 364,20 438,73 416,73" style={zoneStyle('wipers', 1.3)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* Капот / Движок и Карб (по контуру капота и арки) */}
                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и Движок">
                  <polygon points="435,76 564,96 564,118 535,118 518,111 454,111 439,120 435,120" style={zoneStyle('engine', 1.3)} />
                  <title>Движок и Карб</title>
                </g>

                {/* Переднее колесо / ходовка */}
                <g className="car-zone" onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя ходовка">
                  <ellipse cx="486" cy="164" rx="45" ry="43" style={zoneStyle('front_susp', 1.3)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>

                {/* Фара (чётко по контуру) */}
                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Фары и поворотники">
                  <polygon points="568,97 579,97 590,118 568,118" style={zoneStyle('headlights', 1.3)} />
                  <title>Фары и передняя оптика</title>
                </g>

                {/* Передний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <polygon points="537,125 596,125 592,144 537,144" style={zoneStyle('bumpers', 1.3)} />
                  <title>Бампера и обвес</title>
                </g>
              </svg>
            )}

            {view === 'front' && (
              <svg viewBox="0 0 256 222" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-front.png?v=3" x="0" y="0" width="256" height="222" />

                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="56,24 200,24 218,70 38,70" style={zoneStyle('wipers', 0.9)} />
                  <title>Дворники и лобовое</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Левая фара">
                  <rect x="29" y="95" width="56" height="23" rx="3" style={zoneStyle('headlights', 0.9)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Правая фара">
                  <rect x="171" y="95" width="56" height="23" rx="3" style={zoneStyle('headlights', 0.9)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и ДВС">
                  <rect x="91" y="88" width="74" height="31" rx="4" style={zoneStyle('engine', 0.9)} />
                  <title>Движок и Карб</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <rect x="20" y="124" width="216" height="20" rx="4" style={zoneStyle('bumpers', 0.9)} />
                  <title>Бампера и обвес</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя подвеска">
                  <rect x="22" y="156" width="24" height="50" rx="4" style={zoneStyle('front_susp', 0.9)} />
                  <rect x="210" y="156" width="24" height="50" rx="4" style={zoneStyle('front_susp', 0.9)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'rear' && (
              <svg viewBox="0 0 256 220" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-rear.png?v=3" x="0" y="0" width="256" height="220" />

                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Заднее стекло">
                  <polygon points="58,24 198,24 214,68 42,68" style={zoneStyle('body', 0.9)} />
                  <title>Кузов и заднее стекло</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Левый фонарь">
                  <rect x="27" y="103" width="57" height="22" rx="3" style={zoneStyle('rear_lights', 0.9)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Правый фонарь">
                  <rect x="172" y="103" width="57" height="22" rx="3" style={zoneStyle('rear_lights', 0.9)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника и кузов">
                  <rect x="90" y="98" width="76" height="29" rx="4" style={zoneStyle('body', 0.9)} />
                  <title>Кузов и крышка багажника</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <rect x="20" y="132" width="216" height="21" rx="4" style={zoneStyle('bumpers', 0.9)} />
                  <title>Бампера и обвес</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="58" y="156" width="140" height="16" rx="4" style={zoneStyle('exhaust', 0.9)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <rect x="24" y="160" width="24" height="46" rx="4" style={zoneStyle('rear_susp', 0.9)} />
                  <rect x="208" y="160" width="24" height="46" rx="4" style={zoneStyle('rear_susp', 0.9)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'top' && (
              <svg viewBox="0 0 612 248" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-top.png?v=3" x="0" y="0" width="612" height="248" />

                {/* Задний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <rect x="16" y="40" width="12" height="168" rx="4" style={zoneStyle('bumpers', 1.3)} />
                  <title>Бампера и обвес</title>
                </g>

                {/* Выхлоп / бак */}
                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Бак и выхлоп">
                  <rect x="32" y="36" width="58" height="176" rx="8" style={zoneStyle('exhaust', 1.3)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Заднее стекло / салон */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <polygon points="98,46 148,40 148,208 98,202" style={zoneStyle('interior', 1.3)} />
                  <title>Салон, печка и панель</title>
                </g>

                {/* Кузов / крыша */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Кузов и двери">
                  <rect x="166" y="34" width="182" height="180" rx="8" style={zoneStyle('body', 1.3)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Дворники / лобовое (по контуру стекла) */}
                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="358,48 424,32 438,124 424,216 358,200 365,124" style={zoneStyle('wipers', 1.3)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* ЧЯ / электрика */}
                <g className="car-zone" onClick={() => toggleZone('chya')} role="button" tabIndex={0} aria-label="ЧЯ и проводка">
                  <rect x="444" y="36" width="56" height="64" rx="8" style={zoneStyle('chya', 1.3)} />
                  <title>Монтажный блок (ЧЯ) и проводка</title>
                </g>

                {/* Движок / Солекс */}
                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Мотор и Карб">
                  <rect x="444" y="106" width="132" height="106" rx="8" style={zoneStyle('engine', 1.3)} />
                  <title>Движок и Карб</title>
                </g>

                {/* Передний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <rect x="580" y="40" width="13" height="168" rx="4" style={zoneStyle('bumpers', 1.3)} />
                  <title>Бампера и обвес</title>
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
                Нажми на любую деталь машины — она подсветится и отфильтрует гайды
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}

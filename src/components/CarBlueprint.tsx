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
              <svg viewBox="0 0 435 159" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-side.png?v=3" x="0" y="0" width="435" height="159" />

                {/* Задние фонари */}
                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Задние фонари">
                  <polygon points="14,72 26,72 26,88 11,88" style={zoneStyle('rear_lights', 1)} />
                  <title>Задние фонари и багажник</title>
                </g>

                {/* Задний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <polygon points="10,91 47,91 47,103 13,103" style={zoneStyle('bumpers', 1)} />
                  <title>Бампера и обвес</title>
                </g>

                {/* Выхлоп и бак */}
                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="31" y="107" width="40" height="10" rx="3" style={zoneStyle('exhaust', 1)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Заднее колесо / ходовка */}
                <g className="car-zone" onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <ellipse cx="106" cy="119" rx="30" ry="27" style={zoneStyle('rear_susp', 1)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>

                {/* Двери и кузов */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Двери и кузов">
                  <polygon points="115,61 303,61 303,109 139,109 132,90 115,78" style={zoneStyle('body', 1)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Салон и печка */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <polygon points="131,16 239,16 274,50 118,50" style={zoneStyle('interior', 1)} />
                  <title>Салон, печка и панель</title>
                </g>

                {/* Дворники и лобовое (по контуру) */}
                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="247,14 259,14 311,52 296,52" style={zoneStyle('wipers', 1)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* Капот / Движок и Карб */}
                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и Движок">
                  <polygon points="309,54 401,68 401,84 380,84 368,79 323,79 312,85 309,85" style={zoneStyle('engine', 1)} />
                  <title>Движок и Карб</title>
                </g>

                {/* Переднее колесо / ходовка */}
                <g className="car-zone" onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя ходовка">
                  <ellipse cx="347" cy="119" rx="30" ry="27" style={zoneStyle('front_susp', 1)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>

                {/* Фара (чётко по контуру) */}
                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Фары и поворотники">
                  <polygon points="404,69 411,69 419,84 404,84" style={zoneStyle('headlights', 1)} />
                  <title>Фары и передняя оптика</title>
                </g>

                {/* Передний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <polygon points="382,89 424,89 421,102 382,102" style={zoneStyle('bumpers', 1)} />
                  <title>Бампера и обвес</title>
                </g>
              </svg>
            )}

            {view === 'front' && (
              <svg viewBox="0 0 183 158" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-front.png?v=3" x="0" y="0" width="183" height="158" />

                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="40,17 143,17 156,50 27,50" style={zoneStyle('wipers', 0.7)} />
                  <title>Дворники и лобовое</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Левая фара">
                  <rect x="21" y="68" width="40" height="16" rx="2" style={zoneStyle('headlights', 0.7)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('headlights')} role="button" tabIndex={0} aria-label="Правая фара">
                  <rect x="122" y="68" width="40" height="16" rx="2" style={zoneStyle('headlights', 0.7)} />
                  <title>Фары и передняя оптика</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Капот и ДВС">
                  <rect x="65" y="63" width="53" height="22" rx="3" style={zoneStyle('engine', 0.7)} />
                  <title>Движок и Карб</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <rect x="14" y="88" width="155" height="14" rx="3" style={zoneStyle('bumpers', 0.7)} />
                  <title>Бампера и обвес</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('front_susp')} role="button" tabIndex={0} aria-label="Передняя подвеска">
                  <rect x="16" y="111" width="17" height="36" rx="3" style={zoneStyle('front_susp', 0.7)} />
                  <rect x="150" y="111" width="17" height="36" rx="3" style={zoneStyle('front_susp', 0.7)} />
                  <title>Передняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'rear' && (
              <svg viewBox="0 0 183 157" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-rear.png?v=3" x="0" y="0" width="183" height="157" />

                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Заднее стекло">
                  <polygon points="41,17 142,17 153,48 30,48" style={zoneStyle('body', 0.7)} />
                  <title>Кузов и заднее стекло</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Левый фонарь">
                  <rect x="19" y="73" width="41" height="16" rx="2" style={zoneStyle('rear_lights', 0.7)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Правый фонарь">
                  <rect x="123" y="73" width="41" height="16" rx="2" style={zoneStyle('rear_lights', 0.7)} />
                  <title>Задние фонари и багажник</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника и кузов">
                  <rect x="64" y="70" width="54" height="21" rx="3" style={zoneStyle('body', 0.7)} />
                  <title>Кузов и крышка багажника</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <rect x="14" y="94" width="155" height="15" rx="3" style={zoneStyle('bumpers', 0.7)} />
                  <title>Бампера и обвес</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Выхлоп и бак">
                  <rect x="41" y="111" width="100" height="11" rx="3" style={zoneStyle('exhaust', 0.7)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_susp')} role="button" tabIndex={0} aria-label="Задняя ходовка">
                  <rect x="17" y="114" width="17" height="33" rx="3" style={zoneStyle('rear_susp', 0.7)} />
                  <rect x="149" y="114" width="17" height="33" rx="3" style={zoneStyle('rear_susp', 0.7)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>
              </svg>
            )}

            {view === 'top' && (
              <svg viewBox="0 0 435 176" width="100%" style={{ display: 'block', maxHeight: 210 }}>
                <image href="./vaz-top.png?v=3" x="0" y="0" width="435" height="176" />

                {/* Задний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <rect x="11" y="28" width="9" height="120" rx="3" style={zoneStyle('bumpers', 1)} />
                  <title>Бампера и обвес</title>
                </g>

                {/* Выхлоп / бак */}
                <g className="car-zone" onClick={() => toggleZone('exhaust')} role="button" tabIndex={0} aria-label="Бак и выхлоп">
                  <rect x="23" y="26" width="41" height="124" rx="5" style={zoneStyle('exhaust', 1)} />
                  <title>Выхлоп и топливный бак</title>
                </g>

                {/* Заднее стекло / салон */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и печка">
                  <polygon points="70,33 105,28 105,148 70,143" style={zoneStyle('interior', 1)} />
                  <title>Салон, печка и панель</title>
                </g>

                {/* Кузов / крыша */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Кузов и двери">
                  <rect x="118" y="24" width="129" height="128" rx="6" style={zoneStyle('body', 1)} />
                  <title>Кузов, двери и пороги</title>
                </g>

                {/* Дворники / лобовое (по контуру стекла) */}
                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="254,34 301,23 311,88 301,153 254,142 259,88" style={zoneStyle('wipers', 1)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* ЧЯ / электрика */}
                <g className="car-zone" onClick={() => toggleZone('chya')} role="button" tabIndex={0} aria-label="ЧЯ и проводка">
                  <rect x="315" y="26" width="40" height="45" rx="5" style={zoneStyle('chya', 1)} />
                  <title>Монтажный блок (ЧЯ) и проводка</title>
                </g>

                {/* Движок / Солекс */}
                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Мотор и Карб">
                  <rect x="315" y="75" width="94" height="75" rx="6" style={zoneStyle('engine', 1)} />
                  <title>Движок и Карб</title>
                </g>

                {/* Передний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <rect x="412" y="28" width="9" height="120" rx="3" style={zoneStyle('bumpers', 1)} />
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

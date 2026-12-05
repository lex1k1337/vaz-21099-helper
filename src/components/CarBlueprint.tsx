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
    label: 'Движок и Карб',
    category: 'Движок и Карб',
    keywords: ['карб', 'солекс', 'двиг', 'мотор', 'грм', 'свеч', 'эмк', 'хх', 'холост', 'клапан', 'масл', 'термостат', 'трамбл', 'радиатор', 'охлажд'],
  },
  headlights: {
    id: 'headlights',
    label: 'Фары и поворотники',
    category: 'Электрика / ЧЯ',
    keywords: ['фар', 'ламп', 'ближн', 'дальн', 'поворот', 'габарит', 'птф'],
  },
  wipers: {
    id: 'wipers',
    label: 'Дворники и лобовое',
    category: 'Электрика / ЧЯ',
    keywords: ['дворник', 'стеклоочистител', 'щетк', 'омывател', 'моторчик', 'лобов'],
  },
  chya: {
    id: 'chya',
    label: 'Электрика, ЧЯ и проводка',
    category: 'Электрика / ЧЯ',
    keywords: ['чя', 'монтажный блок', 'предохранител', 'реле', 'провод', 'масс', 'акб', 'генератор', 'стартер', 'электрооборуд', 'схем', 'зажиган', 'вентилятор'],
  },
  interior: {
    id: 'interior',
    label: 'Салон и Печка',
    category: 'Салон и Печка',
    keywords: ['печк', 'кран', 'панел', 'торпед', 'салон', 'прибор', 'магнитол', 'музык', 'сиден', 'руль', 'подсветк'],
  },
  front_susp: {
    id: 'front_susp',
    label: 'Передняя ходовка и тормоза',
    category: 'Ходовка и Тормоза',
    keywords: ['стойк', 'шаров', 'шрус', 'гранат', 'суппорт', 'рулев', 'краб', 'рычаг', 'передн', 'ступиц', 'диск'],
  },
  rear_susp: {
    id: 'rear_susp',
    label: 'Задняя ходовка и тормоза',
    category: 'Ходовка и Тормоза',
    keywords: ['барабан', 'ручник', 'трос ручник', 'балка', 'амортизатор', 'пружин', 'колдун', 'задн'],
  },
  body: {
    id: 'body',
    label: 'Кузов, двери и багажник',
    category: 'Кузов',
    keywords: ['двер', 'порог', 'кузов', 'замок', 'ручк', 'стеклопод', 'арк', 'днищ', 'багажник', 'крышк', 'стекл'],
  },
  bumpers: {
    id: 'bumpers',
    label: 'Бампера и обвес',
    category: 'Кузов',
    keywords: ['бампер', 'креплени', 'клык', 'решётк', 'решетк', 'губа', 'фартук'],
  },
  rear_lights: {
    id: 'rear_lights',
    label: 'Задние фонари',
    category: 'Электрика / ЧЯ',
    keywords: ['фонар', 'стоп', 'задний ход', 'подсветк номер', 'плат'],
  },
  exhaust: {
    id: 'exhaust',
    label: 'Выхлоп и топливный бак',
    category: 'Движок и Карб',
    keywords: ['глушител', 'выхлоп', 'резонатор', 'штаны', 'топливный бак', 'бензобак', 'бензопровод'],
  },
};

function guideSearchText(g: Guide): string {
  return [
    g.title,
    g.warnings,
    ...g.tools,
    ...g.parts.map((p) => `${p.name} ${p.code || ''} ${p.brandNote || ''}`),
    ...g.steps.map((s) => s.text),
  ]
    .join(' ')
    .toLowerCase();
}

export function matchGuidesForZone(guides: Guide[], zone: CarZone): Guide[] {
  // 1. Сначала отсекаем строго по категории узла
  const inCategory = guides.filter((g) => g.category === zone.category);

  // Для «Салон и Печка» зона единственная — отдаём все гайды этой категории без потерь
  if (zone.id === 'interior') {
    return inCategory;
  }

  // Для «Движок и Карб» отдаём всё, кроме чисто выхлопа/бака
  if (zone.id === 'engine') {
    const exhaustKws = CAR_ZONES.exhaust.keywords;
    return inCategory.filter((g) => {
      const titleLower = g.title.toLowerCase();
      return !exhaustKws.some((kw) => titleLower.includes(kw));
    });
  }

  // Для «Кузов, двери и багажник» отдаём всё, кроме чисто бамперов
  if (zone.id === 'body') {
    const bumperKws = CAR_ZONES.bumpers.keywords;
    return inCategory.filter((g) => {
      const titleLower = g.title.toLowerCase();
      return !bumperKws.some((kw) => titleLower.includes(kw));
    });
  }

  // Для «Электрика, ЧЯ и проводка» показываем все гайды раздела, которые подходят по ключам ИЛИ не относятся к фарам/дворникам/фонарям
  if (zone.id === 'chya') {
    const subKws = [
      ...CAR_ZONES.headlights.keywords,
      ...CAR_ZONES.wipers.keywords,
      ...CAR_ZONES.rear_lights.keywords,
    ];
    return inCategory.filter((g) => {
      const text = guideSearchText(g);
      return zone.keywords.some((kw) => text.includes(kw)) || !subKws.some((kw) => text.includes(kw));
    });
  }

  // Для ходовки: общие тормозные/колёсные гайды без привязки к оси показываем на обеих осях
  if (zone.id === 'front_susp' || zone.id === 'rear_susp') {
    const otherKws =
      zone.id === 'front_susp' ? CAR_ZONES.rear_susp.keywords : CAR_ZONES.front_susp.keywords;
    return inCategory.filter((g) => {
      const text = guideSearchText(g);
      const hitsOwn = zone.keywords.some((kw) => text.includes(kw));
      const hitsOther = otherKws.some((kw) => text.includes(kw));
      return hitsOwn || !hitsOther;
    });
  }

  // 2. Остальные подзоны фильтруем по ключевым словам внутри категории
  return inCategory.filter((g) => {
    const text = guideSearchText(g);
    return zone.keywords.some((kw) => text.includes(kw));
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
                  <title>Задние фонари</title>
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
                  <circle cx="103.5" cy="119" r="27.5" style={zoneStyle('rear_susp', 1)} />
                  <title>Задняя ходовка и тормоза</title>
                </g>

                {/* Двери и кузов */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Двери и кузов">
                  <polygon points="115,61 303,61 303,109 139,109 132,90 115,78" style={zoneStyle('body', 1)} />
                  <title>Кузов, двери и багажник</title>
                </g>

                {/* Салон и печка */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и Печка">
                  <polygon points="131,16 239,16 274,50 118,50" style={zoneStyle('interior', 1)} />
                  <title>Салон и Печка</title>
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
                  <circle cx="350" cy="119" r="27.5" style={zoneStyle('front_susp', 1)} />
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
                  <rect x="15" y="114" width="18" height="33" rx="3" style={zoneStyle('front_susp', 0.7)} />
                  <rect x="150" y="114" width="18" height="33" rx="3" style={zoneStyle('front_susp', 0.7)} />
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
                  <title>Задние фонари</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('rear_lights')} role="button" tabIndex={0} aria-label="Правый фонарь">
                  <rect x="123" y="73" width="41" height="16" rx="2" style={zoneStyle('rear_lights', 0.7)} />
                  <title>Задние фонари</title>
                </g>

                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника и кузов">
                  <rect x="64" y="70" width="54" height="21" rx="3" style={zoneStyle('body', 0.7)} />
                  <title>Кузов, двери и багажник</title>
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
                <image href="./vaz-top.png?v=4" x="0" y="0" width="435" height="176" />

                {/* Передний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Передний бампер">
                  <rect x="11" y="28" width="8" height="120" rx="3" style={zoneStyle('bumpers', 1)} />
                  <title>Бампера и обвес</title>
                </g>

                {/* Движок / Солекс (весь капот кроме ЧЯ) */}
                <g className="car-zone" onClick={() => toggleZone('engine')} role="button" tabIndex={0} aria-label="Мотор и Карб">
                  <polygon points="25,24 114,24 109,88 111,102 74,102 74,152 25,152" style={zoneStyle('engine', 1)} />
                  <title>Движок и Карб</title>
                </g>

                {/* ЧЯ / электрика */}
                <g className="car-zone" onClick={() => toggleZone('chya')} role="button" tabIndex={0} aria-label="ЧЯ и проводка">
                  <polygon points="78,105 116,105 118,150 78,150" style={zoneStyle('chya', 1)} />
                  <title>Электрика, ЧЯ и проводка</title>
                </g>

                {/* Дворники / лобовое (по контуру стекла) */}
                <g className="car-zone" onClick={() => toggleZone('wipers')} role="button" tabIndex={0} aria-label="Дворники и лобовое">
                  <polygon points="124,88 134,23 181,34 176,88 181,142 134,153" style={zoneStyle('wipers', 1)} />
                  <title>Дворники и лобовое</title>
                </g>

                {/* Крыша / салон и печка */}
                <g className="car-zone" onClick={() => toggleZone('interior')} role="button" tabIndex={0} aria-label="Салон и Печка">
                  <rect x="188" y="24" width="128" height="128" rx="6" style={zoneStyle('interior', 1)} />
                  <title>Салон и Печка</title>
                </g>

                {/* Заднее стекло (Кузов) */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Заднее стекло и кузов">
                  <polygon points="329,34 363,25 366,88 363,151 329,142 325,88" style={zoneStyle('body', 1)} />
                  <title>Кузов, двери и багажник</title>
                </g>

                {/* Крышка багажника (Кузов) */}
                <g className="car-zone" onClick={() => toggleZone('body')} role="button" tabIndex={0} aria-label="Крышка багажника">
                  <polygon points="370,26 412,26 416,88 412,150 370,150" style={zoneStyle('body', 1)} />
                  <title>Кузов, двери и багажник</title>
                </g>

                {/* Задний бампер */}
                <g className="car-zone" onClick={() => toggleZone('bumpers')} role="button" tabIndex={0} aria-label="Задний бампер">
                  <rect x="417" y="28" width="8" height="120" rx="3" style={zoneStyle('bumpers', 1)} />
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

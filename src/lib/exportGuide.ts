import type { Guide } from '../types';

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function urlToDataUrl(url: string): Promise<string> {
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
  } catch {
    return url;
  }
}

export async function downloadGuideAsHtml(guide: Guide): Promise<void> {
  const embeddedPhotos = await Promise.all(guide.photos.map(urlToDataUrl));

  const toolsHtml = guide.tools.length
    ? `<section><h2>Инструмент</h2><ul>${guide.tools.map((t) => `<li>${escapeHtml(t)}</li>`).join('')}</ul></section>`
    : '';

  const partsHtml = guide.parts.length
    ? `<section><h2>Запчасти и артикулы</h2><div class="list">${guide.parts
        .map(
          (p) =>
            `<div class="item"><strong>${escapeHtml(p.name)}</strong> ${
              p.code ? `<code>${escapeHtml(p.code)}</code>` : ''
            }${p.brandNote ? `<div class="muted">${escapeHtml(p.brandNote)}</div>` : ''}</div>`
        )
        .join('')}</div></section>`
    : '';

  const stepsHtml = guide.steps.length
    ? `<section><h2>Пошаговый план</h2><div class="list">${guide.steps
        .map(
          (s, i) =>
            `<label class="step"><input type="checkbox" ${s.done ? 'checked' : ''} /><span>${i + 1}. ${escapeHtml(
              s.text
            )}</span></label>`
        )
        .join('')}</div></section>`
    : '';

  const videosHtml = guide.videoLinks.length
    ? `<section><h2>Ссылки</h2><div class="list">${guide.videoLinks
        .map(
          (v) =>
            `<a class="item link" href="${escapeHtml(v.url)}" target="_blank" rel="noreferrer">${escapeHtml(
              v.title
            )} ${v.timestamp ? `<strong>[${escapeHtml(v.timestamp)}]</strong>` : ''}</a>`
        )
        .join('')}</div></section>`
    : '';

  const photosHtml = embeddedPhotos.length
    ? `<section><h2>Фотки (${embeddedPhotos.length})</h2><div class="photos">${embeddedPhotos
        .map((src, i) => `<img src="${escapeHtml(src)}" alt="Фото ${i + 1}" />`)
        .join('')}</div></section>`
    : '';

  const html = `<!doctype html>
<html lang="ru">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${escapeHtml(guide.title)} — ВАЗ-21099</title>
<style>
  :root { color-scheme: dark; }
  body { margin: 0; padding: 16px; background: #0b0f17; color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; line-height: 1.5; max-width: 720px; margin-inline: auto; }
  h1 { font-size: 1.3rem; margin: 0 0 8px; }
  h2 { font-size: 1rem; margin: 18px 0 8px; color: #fdba74; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 999px; font-size: 0.78rem; background: #1b2434; border: 1px solid #283449; color: #94a3b8; margin-bottom: 12px; }
  .warn { background: rgba(239,68,68,.14); border: 1px solid rgba(239,68,68,.4); border-radius: 12px; padding: 12px; color: #fecaca; margin: 12px 0; }
  .list { display: flex; flex-direction: column; gap: 8px; }
  .item { background: #131a26; border: 1px solid #283449; border-radius: 10px; padding: 10px 12px; }
  .step { display: flex; gap: 10px; align-items: flex-start; background: #131a26; border: 1px solid #283449; border-radius: 10px; padding: 10px 12px; cursor: pointer; }
  .step input { width: 20px; height: 20px; accent-color: #f97316; flex-shrink: 0; margin-top: 2px; }
  .step input:checked + span { text-decoration: line-through; opacity: .7; }
  .muted { color: #94a3b8; font-size: 0.85rem; margin-top: 4px; }
  code { color: #f97316; font-size: 0.88rem; }
  .link { color: #93c5fd; text-decoration: none; display: block; }
  .photos { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 8px; }
  .photos img { width: 100%; border-radius: 10px; border: 1px solid #283449; }
</style>
</head>
<body>
  <div class="badge">ВАЗ-21099 · ${escapeHtml(guide.category)}</div>
  <h1>${escapeHtml(guide.title)}</h1>
  ${guide.warnings ? `<div class="warn"><strong>Грабли:</strong> ${escapeHtml(guide.warnings)}</div>` : ''}
  ${toolsHtml}
  ${partsHtml}
  ${stepsHtml}
  ${videosHtml}
  ${photosHtml}
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const a = document.createElement('a');
  const safeName = guide.title
    .toLowerCase()
    .replace(/[^a-zа-яё0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50);
  a.href = URL.createObjectURL(blob);
  a.download = `${safeName || 'guide'}.html`;
  a.click();
  URL.revokeObjectURL(a.href);
}

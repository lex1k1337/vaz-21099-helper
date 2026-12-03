// Supabase Edge Function: ai-garage
// Деплой: supabase functions deploy ai-garage --no-verify-jwt
// Секрет: supabase secrets set GEMINI_API_KEY=твой_ключ_из_aistudio

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const CATEGORIES = [
  'Движок и Карб',
  'Электрика / ЧЯ',
  'Ходовка и Тормоза',
  'Салон и Печка',
  'Кузов',
];

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, '\n')
    .replace(/&nbsp;/g, ' ')
    .replace(/&laquo;|&raquo;|&#171;|&#187;/g, '"')
    .replace(/&#8212;|&mdash;/g, '—')
    .replace(/\n{2,}/g, '\n')
    .trim()
    .slice(0, 18000);
}

async function callGemini(apiKey: string, prompt: string, jsonMode = false): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
  const body: Record<string, unknown> = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      ...(jsonMode ? { responseMimeType: 'application/json' } : {}),
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 300)}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Пустой ответ от Gemini');
  return text;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: 'Не задан секрет GEMINI_API_KEY в Supabase' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const payload = await req.json();

    if (payload.mode === 'parse_guide') {
      const sourceUrl = String(payload.url || '').trim();
      let rawText = String(payload.rawText || '').trim();

      if (sourceUrl) {
        const pageRes = await fetch(sourceUrl, {
          headers: { 'User-Agent': 'Mozilla/5.0 (compatible; VAZ21099Helper/1.0)' },
        });
        if (!pageRes.ok) {
          throw new Error(`Не удалось открыть ссылку (${pageRes.status})`);
        }
        const html = await pageRes.text();
        const extracted = stripHtml(html);
        rawText = rawText ? `${rawText}\n\n--- Текст со страницы ---\n${extracted}` : extracted;
      }

      if (!rawText) {
        throw new Error('Нужна ссылка или текст для разбора');
      }

      const prompt = `Ты опытный гаражный механик по ВАЗ-21099 (карбюратор Солекс 21083, высокая панель).
Разбери материал ниже в структурированную методичку для ремонта и верни ТОЛЬКО валидный JSON по схеме:
{
  "title": "Короткое понятное название работы",
  "category": "Одно из: ${CATEGORIES.join(' | ')}",
  "warnings": "Главные подводные камни / грабли, что не сломать при разборке/сборке",
  "tools": ["Ключ на 10", "..."],
  "parts": [{ "name": "Деталь", "code": "Артикул если есть", "brandNote": "Совет по бренду/нюансу" }],
  "steps": ["Шаг 1...", "Шаг 2..."],
  "videoLinks": [{ "title": "Источник", "url": "${sourceUrl || ''}", "timestamp": "" }]
}

Если sourceUrl пустой и других ссылок нет, верни videoLinks: [].
Материал:
${rawText}`;

      const rawJson = await callGemini(apiKey, prompt, true);
      const parsed = JSON.parse(rawJson);

      return new Response(JSON.stringify({ guide: parsed }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (payload.mode === 'chat') {
      const question = String(payload.question || '').trim();
      if (!question) throw new Error('Пустой вопрос');

      const carContext = JSON.stringify(payload.carContext || {});
      const prompt = `Ты личный гаражный помощник-механик по ВАЗ-21099 (двигатель 21083 1.5л, карбюратор Солекс, высокая панель).
Отвечай по делу, без воды, на русском языке, как опытный друг в гараже: с конкретными размерами ключей, местами проверки (массы, ЧЯ, ЭМК, подсос, трамблёр) и предупреждениями.

Контекст машины (паспорт, недавние замены, сохранённые методички):
${carContext}

Вопрос владельца:
${question}`;

      const answer = await callGemini(apiKey, prompt, false);
      return new Response(JSON.stringify({ answer }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    throw new Error('Неизвестный режим (ожидается parse_guide или chat)');
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Ошибка сервера' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

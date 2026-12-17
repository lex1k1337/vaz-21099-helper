# ВАЗ-21099 · Гаражный помощник

Личная база знаний, бортжурнал и интерактивный справочник по ремонту и обслуживанию **ВАЗ-21099** (двигатель `21083`, карбюратор Солекс). Работает как PWA на телефоне и компьютере, синхронизируется на двоих через Supabase и умеет работать оффлайн в гараже.

Живая версия: `https://lex1k1337.github.io/vaz-21099-helper/`

---

## Возможности

* **Интерактивная схема ВАЗ-21099 (4 проекции):** `Сбоку`, `Спереди`, `Сзади` и `Сверху`. Клик по любому узлу (движок/капот, фары, дворники/лобовое, ЧЯ, салон и печка, передняя/задняя ходовка, кузов/двери/багажник, бампера, задние фонари, выхлоп) подсвечивает деталь и фильтрует методички.
* **Методички:** поиск, фильтры по узлам и статусам (`В планах`, `В процессе`, `Сделано`), блок «Грабли / предупреждения», список инструментов, запчасти с артикулами и заметками по брендам, кликабельный чек-лист шагов, ссылки на видео с таймкодами, загрузка и удаление фоток (со сжатием на клиенте).
* **Бортжурнал (Журнал):** учёт замен с пробегом, датой, брендом/артикулом, ценой, подсчётом пройденного с момента замены расстояния (`+X км`) и общей суммы трат.
* **Багажник:** список деталей с переключением «В наличии» / «Надо купить».
* **Паспорт 21099:** текущий пробег, выбор типа панели приборов (`Высокая панель` / `Низкая панель` / `Европанель`), монтажный блок, заметки по машине и шпаргалка по жидкостям, свечам, ремням и лампам.
* **ИИ-Механик и парсер методичек (`ai-garage`):**
  * **Заполнить через ИИ** — вставляешь ссылку на статью (Drive2, Twokarburators и т.д.) или сырые заметки, нейронка раскладывает всё по полям методички.
  * **Чат «Механик»** в шапке — отвечает по симптомам и ремонту 21099 с учётом вашего паспорта и последних записей из бортжурнала.
* **Оффлайн и экспорт:**
  * **PWA + Service Worker (`public/sw.js`)** — установка на главный экран телефона/ПК и работа по последнему оффлайн-кэшу при отсутствии сети.
  * **Экспорт в `.html`** — внутри любой методички можно скачать автономный однофайловый `.html` с вшитыми фотками и чекбоксами.
  * **Бэкап в `.json`** — выгрузка и загрузка всей базы одним файлом на вкладке **Паспорт**.

---

## Стек

* **Frontend:** React 19, TypeScript, Vite 8, `lucide-react`
* **Backend / Sync:** Supabase (PostgreSQL, Storage `guide-photos`, Edge Functions на Deno)
* **AI:** Google Gemini (`gemini-3.5-flash-lite`) через Supabase Edge Function
* **Hosting:** GitHub Pages + GitHub Actions

---

## Структура проекта

```text
├── .github/workflows/deploy.yml       # Автодеплой сборки на GitHub Pages
├── public/
│   ├── manifest.webmanifest           # PWA-манифест
│   ├── sw.js                          # Service Worker для оффлайна
│   └── vaz-*.png                      # 4 проекции ВАЗ-21099
├── src/
│   ├── components/
│   │   ├── CarBlueprint.tsx           # Интерактивная схема и фильтрация по зонам
│   │   ├── Dialog.tsx                 # Нативный <dialog> для модальных окон
│   │   ├── GuidesTab.tsx              # Вкладка «Методички» + ИИ-парсер + фото
│   │   ├── LogsTab.tsx                # Вкладка «Журнал»
│   │   ├── MechanicModal.tsx          # Чат с ИИ-механиком
│   │   ├── PassportTab.tsx            # Вкладка «Паспорт», Supabase и JSON-бэкап
│   │   └── TrunkTab.tsx               # Вкладка «Багажник»
│   ├── data/seed21099.ts              # Стартовый справочник и примеры под 21099
│   ├── lib/
│   │   ├── aiGarage.ts                # Клиент для Edge Function ai-garage
│   │   ├── exportGuide.ts             # Экспорт методички в автономный HTML
│   │   ├── garageStore.ts             # Работа с Supabase, localStorage и сжатием фото
│   │   └── supabase.ts                # Конфигурация Supabase-клиента
│   ├── App.tsx
│   └── types.ts
└── supabase/
    ├── schema.sql                     # Таблицы, RLS-политики, гранты и бакет фото
    └── functions/ai-garage/index.ts   # Edge Function для Gemini API
```

---

## Локальный запуск

1. Установить зависимости:
   ```powershell
   npm install
   ```
2. Создать `.env.local` по шаблону `.env.example` (или ввести ключи прямо на вкладке **Паспорт** в интерфейсе):
   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<publishable-or-anon-key>
   ```
3. Запустить dev-сервер или собрать продакшен-билд:
   ```powershell
   npm run dev
   npm run build
   ```

---

## Настройка Supabase и Edge Function

1. В Supabase откройте **SQL Editor** и выполните [supabase/schema.sql](supabase/schema.sql) — создадутся таблицы `car_profile`, `guides`, `service_logs`, `trunk_parts`, права для `anon`/`authenticated` и публичный бакет `guide-photos`.
2. Для работы ИИ-парсера и чата «Механик» задайте ключ Gemini API в секретах Supabase и задеплойте функцию:
   ```powershell
   npx supabase login
   npx supabase link --project-ref <project-ref>
   npx supabase secrets set GEMINI_API_KEY=<ключ_из_Google_AI_Studio>
   npx supabase functions deploy ai-garage --no-verify-jwt
   ```

---

## Деплой на GitHub Pages

1. В настройках репозитория **Settings → Pages → Source** выберите **GitHub Actions**.
2. В **Settings → Secrets and variables → Actions → Variables** добавьте `VITE_SUPABASE_URL` и `VITE_SUPABASE_ANON_KEY`.
3. При каждом `git push` в ветку `main` workflow `.github/workflows/deploy.yml` автоматически собирает и публикует проект.

import { Cloud, CloudOff, Download, RefreshCw, Save, Upload } from 'lucide-react';
import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { GarageSnapshot } from '../lib/garageStore';
import { clearSupabaseConfig, getSupabaseConfig, saveSupabaseConfig } from '../lib/supabase';
import type { CarProfile } from '../types';

interface PassportTabProps {
  profile: CarProfile;
  snapshot: GarageSnapshot;
  mode: 'supabase' | 'local';
  onSaveProfile: (profile: CarProfile) => Promise<void>;
  onImportSnapshot: (data: Omit<GarageSnapshot, 'mode'>) => Promise<void>;
  onReconnect: () => Promise<void>;
}

export function PassportTab({
  profile,
  snapshot,
  mode,
  onSaveProfile,
  onImportSnapshot,
  onReconnect,
}: PassportTabProps) {
  const [mileage, setMileage] = useState(String(profile.mileage));
  const [panel, setPanel] = useState(profile.panel);
  const [fuseBox, setFuseBox] = useState(profile.fuseBox);
  const [notes, setNotes] = useState(profile.notes);
  const [saving, setSaving] = useState(false);

  const initialCfg = getSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialCfg.url);
  const [sbKey, setSbKey] = useState(initialCfg.anonKey);
  const [syncMsg, setSyncMsg] = useState('');
  const [backupMsg, setBackupMsg] = useState('');

  const handleExportJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: snapshot.profile,
      guides: snapshot.guides,
      logs: snapshot.logs,
      trunk: snapshot.trunk,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vaz-21099-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setBackupMsg('Бэкап скачан!');
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed?.profile || !Array.isArray(parsed?.guides)) {
        throw new Error('Неверный формат файла бэкапа');
      }
      await onImportSnapshot({
        profile: parsed.profile,
        guides: parsed.guides,
        logs: Array.isArray(parsed.logs) ? parsed.logs : [],
        trunk: Array.isArray(parsed.trunk) ? parsed.trunk : [],
      });
      setBackupMsg(`Загружено гайдов: ${parsed.guides.length}`);
    } catch (err) {
      setBackupMsg(err instanceof Error ? `Ошибка: ${err.message}` : 'Не удалось прочитать JSON');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveProfile({
        ...profile,
        mileage: Number(mileage) || profile.mileage,
        panel: panel.trim() || profile.panel,
        fuseBox: fuseBox.trim(),
        notes: notes.trim(),
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConnectSupabase = async (e: FormEvent) => {
    e.preventDefault();
    if (!sbUrl.trim() || !sbKey.trim()) return;
    saveSupabaseConfig({ url: sbUrl.trim(), anonKey: sbKey.trim() });
    setSyncMsg('Подключаюсь к Supabase...');
    try {
      await onReconnect();
      setSyncMsg('Подключено! Данные синхронизируются с общей базой.');
    } catch (err) {
      setSyncMsg(err instanceof Error ? `Ошибка: ${err.message}` : 'Ошибка подключения');
    }
  };

  return (
    <>
      <form className="card" onSubmit={handleSaveProfile}>
        <h2 style={{ margin: '0 0 0.75rem', fontSize: '1.05rem' }}>Паспорт ВАЗ-21099</h2>

        <div className="form-field">
          <label htmlFor="car-mileage">Текущий пробег (км)</label>
          <input
            id="car-mileage"
            type="text"
            inputMode="numeric"
            value={mileage}
            onChange={(e) => setMileage(e.target.value.replace(/\D/g, ''))}
          />
        </div>

        <div className="form-field">
          <label htmlFor="car-panel">Панель приборов</label>
          <select id="car-panel" value={panel} onChange={(e) => setPanel(e.target.value)}>
            <option value="Высокая панель">Высокая панель</option>
            <option value="Низкая панель">Низкая панель</option>
            <option value="Европанель">Европанель</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="car-fuse">Монтажный блок (ЧЯ)</label>
          <input
            id="car-fuse"
            value={fuseBox}
            onChange={(e) => setFuseBox(e.target.value)}
          />
        </div>

        <div className="form-field">
          <label htmlFor="car-notes">Заметки по нашей машине (колхоз, шпильки, нюансы)</label>
          <textarea
            id="car-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        <button type="submit" className="btn-primary" disabled={saving} style={{ width: '100%' }}>
          <Save size={18} />
          {saving ? 'Сохраняю...' : 'Сохранить паспорт'}
        </button>
      </form>

      <div className="card">
        <h2 style={{ margin: '0 0 0.65rem', fontSize: '1.05rem' }}>
          Шпаргалка (21083 карб, {profile.panel})
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
          {profile.specs.map((sp, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: '0.75rem',
                paddingBottom: '0.45rem',
                borderBottom: '1px solid var(--border)',
                fontSize: '0.9rem',
              }}
            >
              <span className="muted">{sp.label}</span>
              <span style={{ fontWeight: 600, textAlign: 'right' }}>{sp.value}</span>
            </div>
          ))}
        </div>
      </div>

      <form className="card" onSubmit={handleConnectSupabase}>
        <div className="row-between" style={{ marginBottom: '0.6rem' }}>
          <h2 style={{ margin: 0, fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            {mode === 'supabase' ? <Cloud size={18} color="#86efac" /> : <CloudOff size={18} color="#fde047" />}
            Общая база (Supabase)
          </h2>
          <span className={`sync-pill ${mode === 'supabase' ? 'cloud' : 'local'}`}>
            {mode === 'supabase' ? 'Облако активно' : 'Локально'}
          </span>
        </div>

        <p className="muted" style={{ marginTop: 0 }}>
          Чтобы вы с другом видели одни и те же методички и фотки с разных телефонов: создайте
          бесплатный проект на <strong>supabase.com</strong>, выполните SQL из{' '}
          <code>supabase/schema.sql</code> и вставьте сюда URL и anon-ключ.
        </p>

        <div className="form-field">
          <label htmlFor="sb-url">Project URL</label>
          <input
            id="sb-url"
            placeholder="https://xxxxx.supabase.co"
            value={sbUrl}
            onChange={(e) => setSbUrl(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <div className="form-field">
          <label htmlFor="sb-key">Anon Public Key</label>
          <input
            id="sb-key"
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={sbKey}
            onChange={(e) => setSbKey(e.target.value)}
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="submit" className="btn-primary" style={{ flex: 1 }}>
            <RefreshCw size={16} />
            Подключить
          </button>
          {mode === 'supabase' && (
            <button
              type="button"
              className="btn-danger"
                onClick={async () => {
                  clearSupabaseConfig();
                  setSbUrl('');
                  setSbKey('');
                  await onReconnect();
                  setSyncMsg('Переключено в локальный режим.');
                }}
              >
                Отключить
              </button>
          )}
        </div>

        {syncMsg && (
          <div className="muted" style={{ marginTop: '0.65rem', color: '#cbd5e1' }}>
            {syncMsg}
          </div>
        )}
      </form>

      <div className="card">
        <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.05rem' }}>Бэкап и оффлайн (.json)</h2>
        <p className="muted" style={{ marginTop: 0 }}>
          Скачай всю базу одним файлом на телефон: если в гараже сбросится кэш без интернета, можно
          загрузить её обратно прямо в приложение.
        </p>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" style={{ flex: 1 }} onClick={handleExportJson}>
            <Download size={16} />
            Скачать всё (.json)
          </button>
          <label className="btn-secondary" style={{ flex: 1, cursor: 'pointer' }}>
            <Upload size={16} />
            Загрузить (.json)
            <input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={handleImportJson} />
          </label>
        </div>
        {backupMsg && (
          <div className="muted" style={{ marginTop: '0.55rem', color: '#86efac' }}>
            {backupMsg}
          </div>
        )}
      </div>

      <div className="muted" style={{ textAlign: 'center', fontSize: '0.78rem', paddingBottom: '0.5rem' }}>
        ВАЗ-21099 · Гаражный помощник · v{__APP_VERSION__}
      </div>
    </>
  );
}

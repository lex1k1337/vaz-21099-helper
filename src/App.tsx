import { BookOpen, Car, ClipboardList, Cloud, CloudOff, Package, RefreshCw, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { GuidesTab } from './components/GuidesTab';
import { LogsTab } from './components/LogsTab';
import { MechanicModal } from './components/MechanicModal';
import { PassportTab } from './components/PassportTab';
import { TrunkTab } from './components/TrunkTab';
import {
  deleteGuideRemote,
  deleteLogRemote,
  deleteTrunkPartRemote,
  loadGarageData,
  loadLocalSnapshot,
  saveLocalSnapshot,
  upsertGuideRemote,
  upsertLogRemote,
  upsertProfileRemote,
  upsertTrunkPartRemote,
  type GarageSnapshot,
} from './lib/garageStore';
import type { CarProfile, Guide, ServiceLog, TrunkPart } from './types';

type Tab = 'guides' | 'logs' | 'trunk' | 'passport';

export function App() {
  const [tab, setTab] = useState<Tab>('guides');
  const [mechanicOpen, setMechanicOpen] = useState(false);
  const [data, setData] = useState<GarageSnapshot>(() => loadLocalSnapshot());
  const [loading, setLoading] = useState(true);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    setOfflineFallback(false);
    try {
      const snap = await loadGarageData();
      setData(snap);
      // Всегда держим свежую оффлайн-копию на телефоне
      saveLocalSnapshot(snap);
    } catch (err) {
      // Если нет интернета — работаем с последним локальным кэшем без паники
      const cached = loadLocalSnapshot();
      setData({ ...cached, mode: 'local' });
      setOfflineFallback(true);
      setError(err instanceof Error ? err.message : 'Нет связи с сервером');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const updateLocalAndState = (updater: (prev: GarageSnapshot) => GarageSnapshot) => {
    setData((prev) => {
      const next = updater(prev);
      saveLocalSnapshot(next);
      return next;
    });
  };

  const handleImportSnapshot = async (imported: Omit<GarageSnapshot, 'mode'>) => {
    const next: GarageSnapshot = { ...imported, mode: data.mode };
    setData(next);
    saveLocalSnapshot(next);
    if (data.mode === 'supabase') {
      await upsertProfileRemote(imported.profile);
      await Promise.all([
        ...imported.guides.map((g) => upsertGuideRemote(g)),
        ...imported.logs.map((l) => upsertLogRemote(l)),
        ...imported.trunk.map((p) => upsertTrunkPartRemote(p)),
      ]);
    }
  };

  const handleSaveGuide = async (guide: Guide) => {
    updateLocalAndState((prev) => {
      const exists = prev.guides.some((g) => g.id === guide.id);
      const guides = exists
        ? prev.guides.map((g) => (g.id === guide.id ? guide : g))
        : [guide, ...prev.guides];
      return { ...prev, guides };
    });
    if (data.mode === 'supabase') await upsertGuideRemote(guide);
  };

  const handleDeleteGuide = async (id: string) => {
    updateLocalAndState((prev) => ({
      ...prev,
      guides: prev.guides.filter((g) => g.id !== id),
    }));
    if (data.mode === 'supabase') await deleteGuideRemote(id);
  };

  const handleSaveLog = async (log: ServiceLog) => {
    updateLocalAndState((prev) => {
      const exists = prev.logs.some((l) => l.id === log.id);
      const logs = exists
        ? prev.logs.map((l) => (l.id === log.id ? log : l))
        : [log, ...prev.logs];
      // Bump car mileage automatically if log mileage is higher
      const mileage = Math.max(prev.profile.mileage, log.mileage);
      return { ...prev, logs, profile: { ...prev.profile, mileage } };
    });
    if (data.mode === 'supabase') {
      await upsertLogRemote(log);
      if (log.mileage > data.profile.mileage) {
        await upsertProfileRemote({ ...data.profile, mileage: log.mileage });
      }
    }
  };

  const handleDeleteLog = async (id: string) => {
    updateLocalAndState((prev) => ({
      ...prev,
      logs: prev.logs.filter((l) => l.id !== id),
    }));
    if (data.mode === 'supabase') await deleteLogRemote(id);
  };

  const handleSavePart = async (part: TrunkPart) => {
    updateLocalAndState((prev) => {
      const exists = prev.trunk.some((p) => p.id === part.id);
      const trunk = exists
        ? prev.trunk.map((p) => (p.id === part.id ? part : p))
        : [part, ...prev.trunk];
      return { ...prev, trunk };
    });
    if (data.mode === 'supabase') await upsertTrunkPartRemote(part);
  };

  const handleDeletePart = async (id: string) => {
    updateLocalAndState((prev) => ({
      ...prev,
      trunk: prev.trunk.filter((p) => p.id !== id),
    }));
    if (data.mode === 'supabase') await deleteTrunkPartRemote(id);
  };

  const handleSaveProfile = async (profile: CarProfile) => {
    updateLocalAndState((prev) => ({ ...prev, profile }));
    if (data.mode === 'supabase') await upsertProfileRemote(profile);
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div>
          <h1 className="topbar-title">
            <Car size={20} color="var(--accent)" />
            {data.profile.title}
          </h1>
          <div className="topbar-sub">
            {data.profile.mileage.toLocaleString('ru-RU')} км · Карб · {data.profile.panel} · v{__APP_VERSION__}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 34, padding: '0.25rem 0.6rem', fontSize: '0.78rem', color: 'var(--accent)', borderColor: 'rgba(249,115,22,0.4)' }}
            onClick={() => setMechanicOpen(true)}
            title="Спросить ИИ-механика"
          >
            <Sparkles size={14} />
            Механик
          </button>
          <button
            type="button"
            className={`sync-pill ${data.mode === 'supabase' ? 'cloud' : 'local'}`}
            onClick={() => setTab('passport')}
            title="Настройки синхронизации"
          >
            {data.mode === 'supabase' ? <Cloud size={14} /> : <CloudOff size={14} />}
            {data.mode === 'supabase' ? 'Общая БД' : offlineFallback ? 'Оффлайн (кэш)' : 'Локально'}
          </button>
          <button
            type="button"
            className="btn-secondary"
            style={{ minHeight: 34, padding: '0.25rem 0.5rem' }}
            onClick={refresh}
            aria-label="Обновить данные"
            disabled={loading}
          >
            <RefreshCw size={15} />
          </button>
        </div>
      </header>

      <main className="main-content">
        {error && (
          <div className="warning-box">
            {offlineFallback
              ? 'Нет интернета — открыта локальная оффлайн-копия с устройства.'
              : `Ошибка синхронизации: ${error}`}
          </div>
        )}

        {tab === 'guides' && (
          <GuidesTab
            guides={data.guides}
            onSaveGuide={handleSaveGuide}
            onDeleteGuide={handleDeleteGuide}
          />
        )}

        {tab === 'logs' && (
          <LogsTab
            logs={data.logs}
            currentMileage={data.profile.mileage}
            onSaveLog={handleSaveLog}
            onDeleteLog={handleDeleteLog}
          />
        )}

        {tab === 'trunk' && (
          <TrunkTab
            parts={data.trunk}
            onSavePart={handleSavePart}
            onDeletePart={handleDeletePart}
          />
        )}

        {tab === 'passport' && (
          <PassportTab
            profile={data.profile}
            snapshot={data}
            mode={data.mode}
            onSaveProfile={handleSaveProfile}
            onImportSnapshot={handleImportSnapshot}
            onReconnect={refresh}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Основная навигация">
        <div className="bottom-nav-inner">
          <button
            type="button"
            className={`nav-item ${tab === 'guides' ? 'active' : ''}`}
            onClick={() => setTab('guides')}
          >
            <BookOpen size={20} />
            Методички
          </button>
          <button
            type="button"
            className={`nav-item ${tab === 'logs' ? 'active' : ''}`}
            onClick={() => setTab('logs')}
          >
            <ClipboardList size={20} />
            Журнал
          </button>
          <button
            type="button"
            className={`nav-item ${tab === 'trunk' ? 'active' : ''}`}
            onClick={() => setTab('trunk')}
          >
            <Package size={20} />
            Багажник
          </button>
          <button
            type="button"
            className={`nav-item ${tab === 'passport' ? 'active' : ''}`}
            onClick={() => setTab('passport')}
          >
            <Car size={20} />
            Паспорт
          </button>
        </div>
      </nav>

      <MechanicModal
        open={mechanicOpen}
        onClose={() => setMechanicOpen(false)}
        profile={data.profile}
        logs={data.logs}
        guides={data.guides}
      />
    </div>
  );
}

export default App;

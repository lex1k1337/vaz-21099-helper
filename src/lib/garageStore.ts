import { SEED_GUIDES, SEED_LOGS, SEED_PROFILE, SEED_TRUNK } from '../data/seed21099';
import type { CarProfile, Guide, ServiceLog, TrunkPart } from '../types';
import { createSupabaseClient } from './supabase';

const LOCAL_KEYS = {
  profile: 'vaz21099_profile',
  guides: 'vaz21099_guides',
  logs: 'vaz21099_logs',
  trunk: 'vaz21099_trunk',
};

export interface GarageSnapshot {
  profile: CarProfile;
  guides: Guide[];
  logs: ServiceLog[];
  trunk: TrunkPart[];
  mode: 'supabase' | 'local';
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  localStorage.setItem(key, JSON.stringify(value));
}

export function loadLocalSnapshot(): GarageSnapshot {
  return {
    profile: readLocal(LOCAL_KEYS.profile, SEED_PROFILE),
    guides: readLocal(LOCAL_KEYS.guides, SEED_GUIDES),
    logs: readLocal(LOCAL_KEYS.logs, SEED_LOGS),
    trunk: readLocal(LOCAL_KEYS.trunk, SEED_TRUNK),
    mode: 'local',
  };
}

export function saveLocalSnapshot(data: Omit<GarageSnapshot, 'mode'>): void {
  writeLocal(LOCAL_KEYS.profile, data.profile);
  writeLocal(LOCAL_KEYS.guides, data.guides);
  writeLocal(LOCAL_KEYS.logs, data.logs);
  writeLocal(LOCAL_KEYS.trunk, data.trunk);
}

/** Compress image on client before storing/uploading so mobile photos don't bloat DB */
export async function compressImage(file: File, maxDim = 1200, quality = 0.78): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Compression failed'))),
      'image/jpeg',
      quality
    );
  });
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function uploadGuidePhoto(file: File, guideId: string): Promise<string> {
  const compressed = await compressImage(file);
  const client = createSupabaseClient();
  if (!client) {
    return blobToDataUrl(compressed);
  }

  const filePath = `${guideId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  const { error } = await client.storage
    .from('guide-photos')
    .upload(filePath, compressed, { contentType: 'image/jpeg', upsert: false });

  if (error) {
    throw new Error(`Ошибка загрузки фото: ${error.message}`);
  }

  const { data } = client.storage.from('guide-photos').getPublicUrl(filePath);
  return data.publicUrl;
}

export async function deleteGuidePhoto(url: string): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const marker = '/guide-photos/';
  const idx = url.indexOf(marker);
  if (idx === -1) return;
  const path = decodeURIComponent(url.slice(idx + marker.length).split('?')[0]);
  await client.storage.from('guide-photos').remove([path]);
}

export async function loadGarageData(): Promise<GarageSnapshot> {
  const client = createSupabaseClient();
  if (!client) {
    return loadLocalSnapshot();
  }

  const [profileRes, guidesRes, logsRes, trunkRes] = await Promise.all([
    client.from('car_profile').select('*').eq('id', 'vaz-21099').maybeSingle(),
    client.from('guides').select('*').order('updated_at', { ascending: false }),
    client.from('service_logs').select('*').order('mileage', { ascending: false }),
    client.from('trunk_parts').select('*').order('created_at', { ascending: false }),
  ]);

  const firstErr = profileRes.error || guidesRes.error || logsRes.error || trunkRes.error;
  if (firstErr) {
    throw new Error(firstErr.message);
  }

  const profile: CarProfile = profileRes.data
    ? {
        id: profileRes.data.id,
        title: profileRes.data.title,
        mileage: profileRes.data.mileage,
        engine: profileRes.data.engine,
        panel: profileRes.data.panel,
        fuseBox: profileRes.data.fuse_box,
        specs: profileRes.data.specs || [],
        notes: profileRes.data.notes || '',
      }
    : SEED_PROFILE;

  const guides: Guide[] = (guidesRes.data || []).map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    status: row.status,
    warnings: row.warnings || '',
    tools: row.tools || [],
    parts: row.parts || [],
    steps: row.steps || [],
    videoLinks: row.video_links || [],
    photos: row.photos || [],
    updatedAt: String(row.updated_at || '').slice(0, 10),
  }));

  const logs: ServiceLog[] = (logsRes.data || []).map((row) => ({
    id: row.id,
    date: row.date,
    mileage: row.mileage,
    category: row.category,
    title: row.title,
    brand: row.brand || '',
    partCode: row.part_code || '',
    price: row.price || 0,
    notes: row.notes || '',
    guideId: row.guide_id || undefined,
  }));

  const trunk: TrunkPart[] = (trunkRes.data || []).map((row) => ({
    id: row.id,
    name: row.name,
    partCode: row.part_code || '',
    brand: row.brand || '',
    category: row.category,
    quantity: row.quantity ?? 1,
    inStock: Boolean(row.in_stock),
    note: row.note || '',
  }));

  return { profile, guides, logs, trunk, mode: 'supabase' };
}

export async function seedSupabaseWithStarterData(): Promise<void> {
  const client = createSupabaseClient();
  if (!client) throw new Error('Supabase не подключен');

  await upsertProfileRemote(SEED_PROFILE);
  for (const g of SEED_GUIDES) {
    await upsertGuideRemote(g);
  }
  for (const l of SEED_LOGS) {
    await upsertLogRemote(l);
  }
  for (const p of SEED_TRUNK) {
    await upsertTrunkPartRemote(p);
  }
}

export async function upsertProfileRemote(profile: CarProfile): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('car_profile').upsert({
    id: profile.id,
    title: profile.title,
    mileage: profile.mileage,
    engine: profile.engine,
    panel: profile.panel,
    fuse_box: profile.fuseBox,
    specs: profile.specs,
    notes: profile.notes,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function upsertGuideRemote(guide: Guide): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('guides').upsert({
    id: guide.id,
    title: guide.title,
    category: guide.category,
    status: guide.status,
    warnings: guide.warnings,
    tools: guide.tools,
    parts: guide.parts,
    steps: guide.steps,
    video_links: guide.videoLinks,
    photos: guide.photos,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function deleteGuideRemote(id: string): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('guides').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertLogRemote(log: ServiceLog): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('service_logs').upsert({
    id: log.id,
    date: log.date,
    mileage: log.mileage,
    category: log.category,
    title: log.title,
    brand: log.brand,
    part_code: log.partCode,
    price: log.price,
    notes: log.notes,
    guide_id: log.guideId || null,
  });
  if (error) throw new Error(error.message);
}

export async function deleteLogRemote(id: string): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('service_logs').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function upsertTrunkPartRemote(part: TrunkPart): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('trunk_parts').upsert({
    id: part.id,
    name: part.name,
    part_code: part.partCode,
    brand: part.brand,
    category: part.category,
    quantity: part.quantity,
    in_stock: part.inStock,
    note: part.note,
  });
  if (error) throw new Error(error.message);
}

export async function deleteTrunkPartRemote(id: string): Promise<void> {
  const client = createSupabaseClient();
  if (!client) return;
  const { error } = await client.from('trunk_parts').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

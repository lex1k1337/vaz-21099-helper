import { CATEGORIES, type CarProfile, type Category, type Guide, type ServiceLog } from '../types';
import { createSupabaseClient } from './supabase';

export interface ParsedGuideDraft {
  title: string;
  category: Category;
  warnings: string;
  tools: string[];
  parts: { name: string; code?: string; brandNote?: string }[];
  steps: string[];
  videoLinks: { title: string; url: string; timestamp?: string }[];
}

export async function parseGuideWithAI(input: {
  url?: string;
  rawText?: string;
}): Promise<ParsedGuideDraft> {
  const client = createSupabaseClient();
  if (!client) {
    throw new Error('Подключите Supabase, чтобы пользоваться ИИ-парсером');
  }

  const { data, error } = await client.functions.invoke('ai-garage', {
    body: { mode: 'parse_guide', ...input },
  });

  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  if (!data?.guide) throw new Error('Некорректный ответ от ИИ');

  const g = data.guide as ParsedGuideDraft;
  const validCat = CATEGORIES.includes(g.category) ? g.category : 'Движок и Карб';
  return {
    title: g.title || '',
    category: validCat,
    warnings: g.warnings || '',
    tools: Array.isArray(g.tools) ? g.tools : [],
    parts: Array.isArray(g.parts) ? g.parts : [],
    steps: Array.isArray(g.steps) ? g.steps : [],
    videoLinks: Array.isArray(g.videoLinks) ? g.videoLinks.filter((v) => v.url) : [],
  };
}

export async function askMechanicAI(
  question: string,
  context: { profile: CarProfile; logs: ServiceLog[]; guides: Guide[] }
): Promise<string> {
  const client = createSupabaseClient();
  if (!client) {
    throw new Error('Подключите Supabase, чтобы спрашивать ИИ-механика');
  }

  const carContext = {
    car: `${context.profile.title}, ${context.profile.mileage} км, ${context.profile.engine}, ${context.profile.panel}`,
    fuseBox: context.profile.fuseBox,
    notes: context.profile.notes,
    recentLogs: context.logs.slice(0, 8).map((l) => `${l.date} (${l.mileage} км): ${l.title} [${l.brand}]`),
    savedGuides: context.guides.map((g) => `${g.title} (${g.status})`),
  };

  const { data, error } = await client.functions.invoke('ai-garage', {
    body: { mode: 'chat', question, carContext },
  });

  if (error) throw new Error(error.message);
  if (data?.error) throw new Error(data.error);
  return String(data?.answer || '');
}

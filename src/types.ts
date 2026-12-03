export type Category =
  | 'Движок и Карб'
  | 'Электрика / ЧЯ'
  | 'Ходовка и Тормоза'
  | 'Салон и Печка'
  | 'Кузов';

export type GuideStatus = 'planned' | 'in_progress' | 'done';

export interface GuidePart {
  name: string;
  code?: string;
  brandNote?: string;
  verdict?: 'good' | 'bad' | 'neutral';
}

export interface GuideStep {
  text: string;
  done?: boolean;
}

export interface VideoLink {
  title: string;
  url: string;
  timestamp?: string;
}

export interface Guide {
  id: string;
  title: string;
  category: Category;
  status: GuideStatus;
  warnings: string;
  tools: string[];
  parts: GuidePart[];
  steps: GuideStep[];
  videoLinks: VideoLink[];
  photos: string[];
  updatedAt: string;
}

export interface ServiceLog {
  id: string;
  date: string;
  mileage: number;
  category: Category;
  title: string;
  brand: string;
  partCode: string;
  price: number;
  notes: string;
  guideId?: string;
}

export interface TrunkPart {
  id: string;
  name: string;
  partCode: string;
  brand: string;
  category: Category;
  quantity: number;
  inStock: boolean;
  note: string;
}

export interface CarSpec {
  label: string;
  value: string;
}

export interface CarProfile {
  id: string;
  title: string;
  mileage: number;
  engine: string;
  panel: string;
  fuseBox: string;
  specs: CarSpec[];
  notes: string;
}

export const CATEGORIES: Category[] = [
  'Движок и Карб',
  'Электрика / ЧЯ',
  'Ходовка и Тормоза',
  'Салон и Печка',
  'Кузов',
];

export const STATUS_LABELS: Record<GuideStatus, string> = {
  planned: 'В планах',
  in_progress: 'В процессе',
  done: 'Сделано',
};

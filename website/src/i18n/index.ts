import { en, type Dict, type Key } from './en';
import { ms } from './ms';

export type Lang = 'en' | 'ms';
export type { Key };

export const dictionaries: Record<Lang, Dict> = { en, ms };
export const useT = (lang: Lang) => (key: Key): string => dictionaries[lang][key];

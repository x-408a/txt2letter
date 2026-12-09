import type { Kinsoku } from './layout/layout';

export type Direction = 'vertical' | 'horizontal';
export type Pattern = 'ruled' | 'grid' | 'plain';
export type FontFamily = 'mincho' | 'gothic';
export type FontSize = 'small' | 'medium' | 'large';

export interface Settings {
  direction: Direction;
  lines: number;
  chars: number;
  kinsoku: Kinsoku;
  pattern: Pattern;
  font: FontFamily;
  fontSize: FontSize;
  autoIndent: boolean;
}

export const defaultSettings: Settings = {
  direction: 'vertical',
  lines: 15,
  chars: 20,
  kinsoku: 'hang',
  pattern: 'ruled',
  font: 'mincho',
  fontSize: 'small',
  autoIndent: false,
};

export const LIMITS = { lines: { min: 1, max: 60 }, chars: { min: 1, max: 60 } };

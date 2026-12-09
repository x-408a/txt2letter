import { useState, type ReactNode } from 'react';
import type { Kinsoku } from '../layout/layout';
import { LIMITS, type Direction, type FontFamily, type FontSize, type Pattern, type Settings } from '../settings';

interface Props {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

interface Option<T extends string> {
  value: T;
  label: string;
}

export function Segmented<T extends string>(props: {
  name: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}) {
  return (
    <div className="segmented" role="radiogroup">
      {props.options.map((o) => (
        <label key={o.value} className={o.value === props.value ? 'is-active' : undefined}>
          <input
            type="radio"
            name={props.name}
            value={o.value}
            checked={o.value === props.value}
            onChange={() => props.onChange(o.value)}
          />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function Field(props: { label: string; children: ReactNode }) {
  return (
    <div className="field">
      <span className="field-label">{props.label}</span>
      {props.children}
    </div>
  );
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** 入力の途中（空欄など）は手元に持ち、正しい数になったときだけ反映する */
function NumberInput(props: {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(props.value));
  const [prevValue, setPrevValue] = useState(props.value);
  if (props.value !== prevValue) {
    setPrevValue(props.value);
    setDraft(String(props.value));
  }

  return (
    <input
      type="number"
      aria-label={props.label}
      inputMode="numeric"
      min={props.min}
      max={props.max}
      value={draft}
      onChange={(e) => {
        setDraft(e.target.value);
        const n = Math.floor(e.target.valueAsNumber);
        if (n >= props.min && n <= props.max) props.onChange(n);
      }}
      onBlur={() => {
        // 範囲外の数は端の値にそろえ、数でなければ元に戻す
        const n = Math.floor(Number(draft));
        const next = draft.trim() !== '' && Number.isFinite(n) ? clamp(n, props.min, props.max) : props.value;
        setDraft(String(next));
        if (next !== props.value) props.onChange(next);
      }}
    />
  );
}

export function SettingsPanel({ settings, onChange }: Props) {
  const set = <K extends keyof Settings>(key: K, value: Settings[K]) =>
    onChange({ ...settings, [key]: value });

  const numberInput = (key: 'lines' | 'chars', unit: string) => (
    <span className="number">
      <NumberInput
        label={unit === '行' ? '行数' : '1行の文字数'}
        value={settings[key]}
        min={LIMITS[key].min}
        max={LIMITS[key].max}
        onChange={(v) => set(key, v)}
      />
      {unit}
    </span>
  );

  return (
    <div className="settings">
      <Field label="書き方">
        <Segmented<Direction>
          name="direction"
          value={settings.direction}
          options={[
            { value: 'vertical', label: '縦書き' },
            { value: 'horizontal', label: '横書き' },
          ]}
          onChange={(v) => set('direction', v)}
        />
      </Field>
      <Field label="1枚の大きさ">
        <span className="numbers">
          {numberInput('lines', '行')}
          <span aria-hidden="true">×</span>
          {numberInput('chars', '文字')}
        </span>
      </Field>
      <Field label="禁則処理">
        <Segmented<Kinsoku>
          name="kinsoku"
          value={settings.kinsoku}
          options={[
            { value: 'none', label: 'なし' },
            { value: 'hang', label: 'ぶら下げ' },
            { value: 'push', label: '追い出し' },
          ]}
          onChange={(v) => set('kinsoku', v)}
        />
      </Field>
      <Field label="柄">
        <Segmented<Pattern>
          name="pattern"
          value={settings.pattern}
          options={[
            { value: 'ruled', label: '罫線' },
            { value: 'grid', label: 'マス目' },
            { value: 'plain', label: '無地' },
          ]}
          onChange={(v) => set('pattern', v)}
        />
      </Field>
      <Field label="書体">
        <Segmented<FontFamily>
          name="font"
          value={settings.font}
          options={[
            { value: 'mincho', label: '明朝' },
            { value: 'gothic', label: 'ゴシック' },
          ]}
          onChange={(v) => set('font', v)}
        />
      </Field>
      <Field label="文字の大きさ">
        <Segmented<FontSize>
          name="fontSize"
          value={settings.fontSize}
          options={[
            { value: 'small', label: '小' },
            { value: 'medium', label: '中' },
            { value: 'large', label: '大' },
          ]}
          onChange={(v) => set('fontSize', v)}
        />
      </Field>
      <label className="check">
        <input
          type="checkbox"
          checked={settings.autoIndent}
          onChange={(e) => set('autoIndent', e.target.checked)}
        />
        段落の頭を自動で1字下げる
      </label>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { LetterPage } from './components/LetterPage';
import { PdfDialog } from './components/PdfDialog';
import { Field, Segmented, SettingsPanel } from './components/SettingsPanel';
import { countChars, layout } from './layout/layout';
import { defaultSettings, type Settings } from './settings';
import { useTheme, type Theme } from './theme';

const SAMPLE = `拝啓
　秋も深まり、朝晩はすっかり冷えるようになりました。お変わりなくお過ごしでしょうか。
　先日は、お忙しいところお時間をいただき、ありがとうございました。久しぶりにゆっくりお話ができて、とても楽しいひとときでした。いただいたお菓子は、家族みんなでおいしくいただきました。
　季節の変わり目ですので、どうぞお体を大切になさってください。
敬具

10月30日`;

export function App() {
  const [text, setText] = useState(SAMPLE);
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [theme, setTheme] = useTheme();
  const [pdfOpen, setPdfOpen] = useState(false);

  const pages = useMemo(
    () =>
      layout(text, {
        lines: settings.lines,
        chars: settings.chars,
        kinsoku: settings.kinsoku,
        autoIndent: settings.autoIndent,
        vertical: settings.direction === 'vertical',
      }),
    [text, settings.lines, settings.chars, settings.kinsoku, settings.autoIndent, settings.direction],
  );
  const lastPageLines = pages[pages.length - 1].length;

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="sidebar-header">
          <h1>便箋整形</h1>
          <div className="header-actions">
            <button type="button" className="print-button" onClick={() => setPdfOpen(true)}>
              PDFを保存
            </button>
            <button type="button" className="secondary-button" onClick={() => window.print()}>
              印刷
            </button>
          </div>
        </header>

        <label className="text-field">
          <span className="field-label">文章</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            spellCheck={false}
            placeholder="ここに文章を貼り付けてください"
          />
        </label>

        <SettingsPanel settings={settings} onChange={setSettings} />

        <dl className="stats">
          <div>
            <dt>文字数</dt>
            <dd>{countChars(text).toLocaleString()}文字</dd>
          </div>
          <div>
            <dt>枚数</dt>
            <dd>{pages.length}枚</dd>
          </div>
          <div>
            <dt>最後の枚</dt>
            <dd>
              {lastPageLines} / {settings.lines}行
            </dd>
          </div>
        </dl>

        <Field label="画面の色">
          <Segmented<Theme>
            name="theme"
            value={theme}
            options={[
              { value: 'auto', label: '自動' },
              { value: 'light', label: 'ライト' },
              { value: 'dark', label: 'ダーク' },
            ]}
            onChange={setTheme}
          />
        </Field>
      </aside>

      <main className="preview">
        {pages.map((page, i) => (
          <LetterPage key={i} page={page} pageNumber={i + 1} pageCount={pages.length} settings={settings} />
        ))}
      </main>

      {pdfOpen && <PdfDialog pages={pages} settings={settings} onClose={() => setPdfOpen(false)} />}
    </div>
  );
}

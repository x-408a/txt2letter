import type { Cell, Page } from '../layout/layout';
import {
  cellBox,
  metrics,
  PAPER_H,
  PAPER_W,
  patternShapes,
  placeCells,
  type Metrics,
} from '../layout/geometry';
import type { Direction, Settings } from '../settings';

function PatternLayer(props: { settings: Settings; m: Metrics }) {
  const { lines, rects } = patternShapes(props.settings, props.m);
  if (lines.length === 0 && rects.length === 0) return null;
  return (
    <svg className="pattern" viewBox={`0 0 ${PAPER_W} ${PAPER_H}`} aria-hidden="true">
      {rects.map(([x, y, width, height], i) => (
        <rect key={`r${i}`} x={x} y={y} width={width} height={height} />
      ))}
      {lines.map(([x1, y1, x2, y2], i) => (
        <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} />
      ))}
    </svg>
  );
}

const KIND_CLASS: Record<Cell['kind'], string> = {
  full: 'cell',
  latin: 'cell is-latin',
  tcy: 'cell is-tcy',
};

function CellView(props: { cell: Cell; direction: Direction; m: Metrics; line: number; offset: number }) {
  const { cell, direction, m } = props;
  // 空白だけのマスは何も描かない（trim は全角空白も取り除く）
  if (cell.text.trim() === '') return null;
  const box = cellBox(direction, m, props.line, props.offset, cell.width);
  return (
    <span
      className={KIND_CLASS[cell.kind]}
      style={{
        left: `${box.left}mm`,
        top: `${box.top}mm`,
        width: `${box.width}mm`,
        height: `${box.height}mm`,
      }}
    >
      <span className="glyph">{cell.text}</span>
    </span>
  );
}

interface Props {
  page: Page;
  pageNumber: number;
  pageCount: number;
  settings: Settings;
}

export function LetterPage({ page, pageNumber, pageCount, settings }: Props) {
  const m = metrics(settings);
  const { direction } = settings;

  return (
    <section
      className={['page', direction, `pattern-${settings.pattern}`, `font-${settings.font}`].join(' ')}
      style={{ ['--font-size' as string]: `${m.fontSize}mm` }}
      aria-label={`${pageNumber}枚目／全${pageCount}枚`}
    >
      <PatternLayer settings={settings} m={m} />
      {page.map((line, l) => (
        <div className="line" key={l}>
          {placeCells(line).map(({ cell, offset }, c) => (
            <CellView key={c} cell={cell} direction={direction} m={m} line={l} offset={offset} />
          ))}
        </div>
      ))}
      <span className="page-number">
        {pageNumber} / {pageCount}
      </span>
    </section>
  );
}

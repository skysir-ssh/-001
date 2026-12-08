import type { FieldInfo, RowData } from './data';
import type { TFunc } from './i18n';

export type PrintMode = 'list' | 'doc';
export type Orientation = 'portrait' | 'landscape';

interface PrintDocumentProps {
  mode: PrintMode;
  title: string;
  fields: FieldInfo[];
  rows: RowData[];
  hideEmpty: boolean;
  fitWidth: boolean;
  printTime: string;
  t: TFunc;
}

// 仅在打印时显示的文档区域：屏幕上隐藏，打印时替代控制面板
export default function PrintDocument({
  mode,
  title,
  fields,
  rows,
  hideEmpty,
  fitWidth,
  printTime,
  t,
}: PrintDocumentProps) {
  return (
    <div className={`print-root${fitWidth ? ' fit-width' : ''}`} aria-hidden="true">
      {mode === 'list' ? (
        <div className="p-document">
          <header className="p-header">
            <h1>{title}</h1>
            <div className="p-meta">
              <span>{rows.length} {t('summary.records')}</span>
              <span>
                {t('print.date')}：{printTime}
              </span>
            </div>
          </header>
          <table className="p-table">
            <thead>
              <tr>
                <th className="p-index">#</th>
                {fields.map((field) => (
                  <th key={field.id}>{field.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={row.recordId}>
                  <td className="p-index">{rowIndex + 1}</td>
                  {fields.map((field) => (
                    <td key={field.id} className="p-cell">
                      {row.cells[field.id] || t('common.empty')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-document">
          {rows.map((row, rowIndex) => {
            const visibleFields = hideEmpty
              ? fields.filter((field) => row.cells[field.id] !== '')
              : fields;
            return (
              <section className="doc-page" key={row.recordId}>
                <header className="doc-header">
                  <h1>{title}</h1>
                  <div className="doc-index">
                    {rowIndex + 1} / {rows.length}
                  </div>
                </header>
                <dl className="doc-grid">
                  {visibleFields.map((field) => (
                    <div className="doc-item" key={field.id}>
                      <dt>{field.name}</dt>
                      <dd>{row.cells[field.id] || t('common.empty')}</dd>
                    </div>
                  ))}
                </dl>
                <footer className="doc-footer">
                  {t('print.date')}：{printTime}
                </footer>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

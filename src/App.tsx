import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { bitable } from '@lark-base-open/js-sdk';
import {
  loadTableData,
  getInitialTheme,
  onThemeChange,
  getSdkLanguage,
  type TableData,
  type DataScope,
} from './data';
import { createT, normalizeLang, type AppLang } from './i18n';
import PrintDocument, { type Orientation, type PrintMode } from './PrintDocument';

const SCOPE_OPTIONS: DataScope[] = ['selected', 'view', 'all'];

function nowText(): string {
  return new Date().toLocaleString();
}

export default function App() {
  const [lang, setLang] = useState<AppLang>('zh');
  const t = useMemo(() => createT(lang), [lang]);

  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [data, setData] = useState<TableData | null>(null);

  const [scope, setScope] = useState<DataScope>('view');
  const [mode, setMode] = useState<PrintMode>('list');
  const [selectedFieldIds, setSelectedFieldIds] = useState<string[]>([]);
  const [docTitle, setDocTitle] = useState('');
  const [orientation, setOrientation] = useState<Orientation>('landscape');
  const [hideEmpty, setHideEmpty] = useState(true);
  const [fitWidth, setFitWidth] = useState(true);
  const [printTime, setPrintTime] = useState(nowText());

  const scopeRef = useRef(scope);
  scopeRef.current = scope;
  const pageStyleRef = useRef<HTMLStyleElement | null>(null);
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async (nextScope: DataScope) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const result = await loadTableData(nextScope);
      setData(result);
      setSelectedFieldIds((prev) => {
        const valid = prev.filter((id) => result.fields.some((f) => f.id === id));
        return valid.length > 0 ? valid : result.fields.map((f) => f.id);
      });
      setDocTitle((prev) => prev || result.tableName);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setErrorMsg(message === 'NO_VIEW' ? t('range.selected.empty') : message);
    } finally {
      setLoading(false);
    }
  }, [t]);

  // 初始化主题、语言并首次加载
  useEffect(() => {
    let disposeTheme: (() => void) | undefined;
    getInitialTheme()
      .then((initialTheme) => {
        setTheme(initialTheme);
        document.documentElement.dataset.theme = initialTheme;
        disposeTheme = onThemeChange((nextTheme) => {
          setTheme(nextTheme);
          document.documentElement.dataset.theme = nextTheme;
        });
      })
      .catch(() => undefined);
    getSdkLanguage().then((raw) => setLang(normalizeLang(raw)));
    reload('view');
    return () => {
      disposeTheme?.();
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
    };
  }, [reload]);

  // 监听选区/数据变化，自动刷新，无需手动刷新页面
  useEffect(() => {
    const dispose = bitable.base.onSelectionChange(() => {
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      reloadTimerRef.current = setTimeout(() => reload(scopeRef.current), 300);
    });
    return dispose;
  }, [reload]);

  const handleScopeChange = (next: DataScope) => {
    setScope(next);
    reload(next);
  };

  const handleModeChange = (next: PrintMode) => {
    setMode(next);
    // 联动默认纸张方向，用户仍可手动调整
    setOrientation(next === 'list' ? 'landscape' : 'portrait');
  };

  const toggleField = (fieldId: string) => {
    setSelectedFieldIds((prev) =>
      prev.includes(fieldId) ? prev.filter((id) => id !== fieldId) : [...prev, fieldId],
    );
  };

  const visibleFields = useMemo(
    () => data?.fields.filter((field) => selectedFieldIds.includes(field.id)) ?? [],
    [data, selectedFieldIds],
  );

  const handlePrint = () => {
    if (!data || data.rows.length === 0 || visibleFields.length === 0) return;
    setPrintTime(nowText());

    if (!pageStyleRef.current) {
      const style = document.createElement('style');
      style.id = 'print-page-style';
      document.head.appendChild(style);
      pageStyleRef.current = style;
    }
    pageStyleRef.current.textContent = `@media print { @page { size: A4 ${orientation}; margin: 10mm; } }`;

    // 等待打印文档区域完成渲染后再调起系统打印
    setTimeout(() => {
      try {
        window.print();
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : String(err));
      }
    }, 50);
  };

  const selectedEmpty = scope === 'selected' && data?.rows.length === 0;

  return (
    <div className="app" data-theme={theme}>
      <div className="panel">
        <header className="panel-header">
          <h1>{t('app.title')}</h1>
          <p>{t('app.subtitle')}</p>
        </header>

        {loading && <div className="state">{t('app.loading')}</div>}

        {!loading && errorMsg && (
          <div className="state state-error">
            <div>{t('app.error')}：{errorMsg}</div>
            <button className="btn btn-secondary" onClick={() => reload(scope)}>
              {t('app.retry')}
            </button>
          </div>
        )}

        {!loading && !errorMsg && data && (
          <>
            <section className="group">
              <div className="group-label">{t('section.range')}</div>
              <div className="segmented">
                {SCOPE_OPTIONS.map((item) => (
                  <button
                    key={item}
                    className={`segmented-item ${scope === item ? 'active' : ''}`}
                    onClick={() => handleScopeChange(item)}
                  >
                    {t(`range.${item}`)}
                  </button>
                ))}
              </div>
            </section>

            <section className="group">
              <div className="group-label">{t('section.mode')}</div>
              <div className="segmented stacked">
                <button
                  className={`segmented-item ${mode === 'list' ? 'active' : ''}`}
                  onClick={() => handleModeChange('list')}
                >
                  {t('mode.list')}
                </button>
                <button
                  className={`segmented-item ${mode === 'doc' ? 'active' : ''}`}
                  onClick={() => handleModeChange('doc')}
                >
                  {t('mode.doc')}
                </button>
              </div>
            </section>

            <section className="group">
              <div className="group-label row-between">
                <span>{t('section.fields')}</span>
                <span className="field-actions">
                  <button
                    className="link-btn"
                    onClick={() => setSelectedFieldIds(data.fields.map((f) => f.id))}
                  >
                    {t('fields.all')}
                  </button>
                  <button className="link-btn" onClick={() => setSelectedFieldIds([])}>
                    {t('fields.none')}
                  </button>
                </span>
              </div>
              <div className="field-list">
                {data.fields.map((field) => (
                  <label className="field-item" key={field.id}>
                    <input
                      type="checkbox"
                      checked={selectedFieldIds.includes(field.id)}
                      onChange={() => toggleField(field.id)}
                    />
                    <span>{field.name}</span>
                  </label>
                ))}
              </div>
            </section>

            <section className="group">
              <div className="group-label">{t('section.options')}</div>

              {mode === 'doc' && (
                <label className="form-item">
                  <span>{t('options.title')}</span>
                  <input
                    className="text-input"
                    type="text"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                  />
                </label>
              )}

              <label className="form-item">
                <span>{t('options.orientation')}</span>
                <div className="segmented">
                  <button
                    className={`segmented-item ${orientation === 'portrait' ? 'active' : ''}`}
                    onClick={() => setOrientation('portrait')}
                  >
                    {t('orientation.portrait')}
                  </button>
                  <button
                    className={`segmented-item ${orientation === 'landscape' ? 'active' : ''}`}
                    onClick={() => setOrientation('landscape')}
                  >
                    {t('orientation.landscape')}
                  </button>
                </div>
              </label>

              {mode === 'doc' ? (
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={hideEmpty}
                    onChange={(e) => setHideEmpty(e.target.checked)}
                  />
                  <span>{t('options.hideEmpty')}</span>
                </label>
              ) : (
                <label className="checkbox-item">
                  <input
                    type="checkbox"
                    checked={fitWidth}
                    onChange={(e) => setFitWidth(e.target.checked)}
                  />
                  <span>{t('options.fitWidth')}</span>
                </label>
              )}
            </section>

            <section className="summary">
              {selectedEmpty ? (
                <span className="warning">{t('range.selected.empty')}</span>
              ) : (
                <span>
                  {data.rows.length} {t('summary.records')} · {visibleFields.length}{' '}
                  {t('summary.fields')}
                </span>
              )}
              <button className="btn btn-secondary btn-small" onClick={() => reload(scope)}>
                {t('btn.refresh')}
              </button>
            </section>

            <button
              className="btn btn-primary"
              disabled={data.rows.length === 0 || visibleFields.length === 0}
              onClick={handlePrint}
            >
              {t('btn.print')}
            </button>
            <p className="tip">{t('tip.print')}</p>
          </>
        )}
      </div>

      {data && (
        <PrintDocument
          mode={mode}
          title={mode === 'doc' ? docTitle || data.tableName : data.tableName}
          fields={visibleFields}
          rows={data.rows}
          hideEmpty={hideEmpty}
          fitWidth={fitWidth}
          printTime={printTime}
          t={t}
        />
      )}
    </div>
  );
}

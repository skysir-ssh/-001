// 轻量国际化：上架插件市场需支持中、日、英三语，零依赖实现
export type AppLang = 'zh' | 'en' | 'ja';

type Dict = Record<string, string>;

const zh: Dict = {
  'app.title': '本地打印',
  'app.subtitle': '读取多维表格数据并调起系统打印',
  'app.loading': '正在读取表格数据…',
  'app.error': '读取失败',
  'app.retry': '重新加载',
  'section.range': '打印范围',
  'range.selected': '选中记录',
  'range.view': '当前视图',
  'range.all': '全部记录',
  'range.selected.empty': '当前没有选中的记录，请先在表格中勾选记录',
  'section.mode': '打印模式',
  'mode.list': '明细清单',
  'mode.doc': '单据套打（每条记录一页）',
  'section.fields': '打印字段',
  'fields.all': '全选',
  'fields.none': '清空',
  'section.options': '打印设置',
  'options.title': '单据标题',
  'options.orientation': '纸张方向',
  'orientation.portrait': '纵向',
  'orientation.landscape': '横向',
  'options.hideEmpty': '套打时隐藏空值字段',
  'options.fitWidth': '清单自动缩放适应页宽',
  'btn.print': '打印 / 另存 PDF',
  'btn.refresh': '刷新数据',
  'summary.records': '条记录',
  'summary.fields': '个字段',
  'summary.empty': '当前范围内没有可打印的记录',
  'print.date': '打印时间',
  'common.empty': '—',
  'tip.print': '点击后将调起系统打印面板，可选择本地打印机或“另存为 PDF”。',
};

const en: Dict = {
  'app.title': 'Local Print',
  'app.subtitle': 'Read Bitable data and invoke the system print dialog',
  'app.loading': 'Loading table data…',
  'app.error': 'Failed to load',
  'app.retry': 'Retry',
  'section.range': 'Print range',
  'range.selected': 'Selected records',
  'range.view': 'Current view',
  'range.all': 'All records',
  'range.selected.empty': 'No record is selected. Please select records in the table first.',
  'section.mode': 'Print mode',
  'mode.list': 'Detail list',
  'mode.doc': 'Record document (one page per record)',
  'section.fields': 'Fields to print',
  'fields.all': 'Select all',
  'fields.none': 'Clear',
  'section.options': 'Print settings',
  'options.title': 'Document title',
  'options.orientation': 'Orientation',
  'orientation.portrait': 'Portrait',
  'orientation.landscape': 'Landscape',
  'options.hideEmpty': 'Hide empty fields in documents',
  'options.fitWidth': 'Auto-fit list to page width',
  'btn.print': 'Print / Save as PDF',
  'btn.refresh': 'Refresh data',
  'summary.records': 'records',
  'summary.fields': 'fields',
  'summary.empty': 'No records available in the current range',
  'print.date': 'Printed at',
  'common.empty': '—',
  'tip.print': 'This opens the system print dialog. Pick a local printer or “Save as PDF”.',
};

const ja: Dict = {
  'app.title': 'ローカル印刷',
  'app.subtitle': 'ビットテーブルのデータを読み込み、システム印刷を起動します',
  'app.loading': 'テーブルデータを読み込み中…',
  'app.error': '読み込みに失敗しました',
  'app.retry': '再試行',
  'section.range': '印刷範囲',
  'range.selected': '選択したレコード',
  'range.view': '現在のビュー',
  'range.all': 'すべてのレコード',
  'range.selected.empty': '選択されたレコードがありません。先にテーブルでレコードを選択してください。',
  'section.mode': '印刷モード',
  'mode.list': '明細リスト',
  'mode.doc': '帳票レイアウト（1レコード1ページ）',
  'section.fields': '印刷するフィールド',
  'fields.all': 'すべて選択',
  'fields.none': 'クリア',
  'section.options': '印刷設定',
  'options.title': '帳票タイトル',
  'options.orientation': '用紙の向き',
  'orientation.portrait': '縦',
  'orientation.landscape': '横',
  'options.hideEmpty': '帳票で空のフィールドを非表示',
  'options.fitWidth': 'リストをページ幅に自動調整',
  'btn.print': '印刷 / PDFとして保存',
  'btn.refresh': 'データを更新',
  'summary.records': '件のレコード',
  'summary.fields': '件のフィールド',
  'summary.empty': '現在の範囲に印刷できるレコードがありません',
  'print.date': '印刷日時',
  'common.empty': '—',
  'tip.print': 'システムの印刷ダイアログが開きます。ローカルプリンターまたは「PDFとして保存」を選択できます。',
};

const dicts: Record<AppLang, Dict> = { zh, en, ja };

export function normalizeLang(raw?: string | null): AppLang {
  if (!raw) return navigator.language.startsWith('en') ? 'en' : navigator.language.startsWith('ja') ? 'ja' : 'zh';
  if (raw.startsWith('en')) return 'en';
  if (raw.startsWith('ja')) return 'ja';
  return 'zh';
}

export function createT(lang: AppLang) {
  const dict = dicts[lang] || zh;
  return (key: string): string => dict[key] ?? zh[key] ?? key;
}

export type TFunc = ReturnType<typeof createT>;

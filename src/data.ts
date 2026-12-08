import { bitable, type IFieldMeta, type IOpenCellValue } from '@lark-base-open/js-sdk';
import { formatCellValue } from './format';

export type DataScope = 'selected' | 'view' | 'all';

export interface FieldInfo {
  id: string;
  type: number;
  name: string;
  isPrimary: boolean;
  hasTime: boolean;
}

export interface RowData {
  recordId: string;
  cells: Record<string, string>;
}

export interface TableData {
  tableId: string;
  tableName: string;
  fields: FieldInfo[];
  rows: RowData[];
}

const PAGE_SIZE = 200;
const BATCH_SIZE = 500;

function toFieldInfo(meta: IFieldMeta): FieldInfo {
  // 仅日期类字段需要判断是否含时间部分，property 在联合类型上用安全方式读取
  const property = (meta as unknown as { property?: { timeFormat?: string } }).property;
  return {
    id: meta.id,
    type: meta.type,
    name: meta.name,
    isPrimary: meta.isPrimary,
    hasTime: Boolean(property?.timeFormat),
  };
}

// 分页获取记录 ID；viewId 存在时只取该视图（含筛选/排序），否则取整表
async function fetchRecordIds(
  scope: DataScope,
  viewId: string | null,
  activeRecordId: string | null,
): Promise<string[]> {
  const table = await bitable.base.getActiveTable();

  if (scope === 'selected') {
    if (!viewId) throw new Error('NO_VIEW');
    const view = await table.getViewById(viewId);
    // 公开类型未声明多选记录接口，运行时存在则优先使用，否则回退到当前定位记录
    const viewWithSelection = view as unknown as {
      getSelectedRecordIdList?: () => Promise<string[]>;
    };
    let ids: string[] = [];
    if (typeof viewWithSelection.getSelectedRecordIdList === 'function') {
      try {
        ids = await viewWithSelection.getSelectedRecordIdList();
      } catch {
        ids = [];
      }
    }
    const validIds = ids.filter((id): id is string => Boolean(id));
    if (validIds.length > 0) return validIds;
    return activeRecordId ? [activeRecordId] : [];
  }

  const ids: string[] = [];
  let pageToken: number | undefined;
  do {
    const res = await table.getRecordIdListByPage({
      pageSize: PAGE_SIZE,
      pageToken,
      ...(scope === 'view' && viewId ? { viewId } : {}),
    });
    ids.push(...res.recordIds);
    pageToken = res.hasMore ? res.pageToken : undefined;
  } while (pageToken);
  return ids;
}

// 分批批量获取记录，避免单次请求超限
async function fetchRows(fieldInfos: FieldInfo[], ids: string[]): Promise<RowData[]> {
  const table = await bitable.base.getActiveTable();
  const rows: RowData[] = [];

  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const chunkIds = ids.slice(i, i + BATCH_SIZE);
    const records = await table.getRecordsByIds(chunkIds);
    // 正常情况下返回顺序与入参一致；长度异常时退化为按返回顺序处理
    const safeRecords = records.length === chunkIds.length
      ? chunkIds.map((recordId, index) => ({ recordId, fields: records[index].fields }))
      : records.map((record, index) => ({ recordId: chunkIds[index] ?? String(index), fields: record.fields }));

    for (const record of safeRecords) {
      const cells: Record<string, string> = {};
      for (const field of fieldInfos) {
        const raw: IOpenCellValue | undefined = record.fields[field.id];
        cells[field.id] = formatCellValue(field.type, field.hasTime, raw);
      }
      rows.push({ recordId: record.recordId, cells });
    }
  }
  return rows;
}

export async function loadTableData(scope: DataScope): Promise<TableData> {
  const table = await bitable.base.getActiveTable();
  const [tableMeta, fieldMetas, selection] = await Promise.all([
    table.getMeta(),
    table.getFieldMetaList(),
    bitable.base.getSelection(),
  ]);

  const viewId = selection.viewId;
  const fieldInfos = fieldMetas.map(toFieldInfo);
  const ids = await fetchRecordIds(scope, viewId, selection.recordId);
  const rows = await fetchRows(fieldInfos, ids);

  return {
    tableId: tableMeta.id,
    tableName: tableMeta.name,
    fields: fieldInfos,
    rows,
  };
}

export type ThemeMode = 'light' | 'dark';

export async function getInitialTheme(): Promise<ThemeMode> {
  const theme = await bitable.bridge.getTheme();
  return theme === 'DARK' ? 'dark' : 'light';
}

export function onThemeChange(handler: (theme: ThemeMode) => void): () => void {
  return bitable.bridge.onThemeChange((event) => {
    handler(event.data.theme === 'DARK' ? 'dark' : 'light');
  });
}

export async function getSdkLanguage(): Promise<string> {
  try {
    return await bitable.bridge.getLanguage();
  } catch {
    return navigator.language;
  }
}

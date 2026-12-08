import { FieldType, type IOpenCellValue } from '@lark-base-open/js-sdk';

// 与多维表格 FieldType 保持一致的日期类字段
const DATE_TYPES = new Set<number>([
  FieldType.DateTime,
  FieldType.CreatedTime,
  FieldType.ModifiedTime,
]);

function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

// 毫秒时间戳转本地日期时间
export function formatTimestamp(ms: number, withTime: boolean): string {
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return String(ms);
  const datePart = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  if (!withTime) return datePart;
  return `${datePart} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// 按运行时结构递归提取可读文本，兼容绝大多数字段类型
function toText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? '✓' : '';
  if (Array.isArray(value)) {
    return value
      .map((item) => toText(item))
      .filter((item) => item !== '')
      .join(', ');
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    // 地理位置优先取完整地址
    if ('fullAddress' in obj) return String(obj.fullAddress || obj.name || obj.address || '');
    // 文本片段、单选、关联记录、@提及等均带 text
    if ('text' in obj && obj.text !== undefined && obj.text !== null) return String(obj.text);
    // 人员、群、附件等带 name
    if ('name' in obj && obj.name !== undefined && obj.name !== null) return String(obj.name);
    // 超链接片段
    if ('link' in obj) return String(obj.text || obj.link || '');
    // 自动编号 / 公式等包裹值
    if ('value' in obj) return toText(obj.value);
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  return String(value);
}

/**
 * 将单元格原始值格式化为可打印文本
 * @param fieldType 字段类型（FieldType 枚举）
 * @param hasTime 日期类字段是否包含时间部分
 */
export function formatCellValue(
  fieldType: number,
  hasTime: boolean,
  value: IOpenCellValue | unknown,
): string {
  if (value === null || value === undefined || value === '') return '';
  if (DATE_TYPES.has(fieldType) && typeof value === 'number') {
    return formatTimestamp(value, hasTime);
  }
  if (fieldType === FieldType.Checkbox) {
    return value === true ? '✓' : '';
  }
  return toText(value);
}

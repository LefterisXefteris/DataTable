import type { ColumnType } from '../types';

/**
 * Infers the best ColumnType for a given value.
 * Returns null if no specific type is detected or if ambiguity exists.
 *
 * @param value - The cell value to analyze
 * @returns The inferred ColumnType or null
 */
export function inferColumnType(
  value: string | number | null | undefined,
): ColumnType | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  const strVal = String(value).trim();
  if (strVal === '') {
    return null;
  }

  // 1. Date (ISO YYYY-MM-DD or DD/MM/YYYY)
  // Strict ISO 8601 YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(strVal)) {
    return 'date';
  }
  // Common formats DD/MM/YYYY or MM/DD/YYYY
  if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(strVal)) {
    return 'date';
  }

  // 2. Email
  // Safer regex
  if (/^[\w.%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(strVal)) {
    return 'email';
  }

  // 3. URL
  // Must start with http:// or https://
  if (/^https?:\/\/\S+$/.test(strVal)) {
    return 'url';
  }

  // 4. Number
  const numVal = Number(strVal);
  if (!Number.isNaN(numVal)) {
    return 'number';
  }

  // 5. Checkbox/Boolean
  if (['true', 'false'].includes(strVal.toLowerCase())) {
    return 'checkbox';
  }

  return null;
}

import type { PagedResponse } from './platform-types';

export function asPagedResponse<T>(
  value: T[] | PagedResponse<T>,
): PagedResponse<T> {
  if (Array.isArray(value)) {
    const total = value.length;
    return {
      items: value,
      total,
      page: 1,
      limit: total || 1,
      pages: 1,
    };
  }
  return value;
}

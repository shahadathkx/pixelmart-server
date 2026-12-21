export interface Pagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function createPagination(total: number, page: number, limit: number): Pagination {
  if (!Number.isSafeInteger(total) || total < 0) {
    throw new RangeError('total must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError('page must be a positive safe integer');
  }
  if (!Number.isSafeInteger(limit) || limit < 1) {
    throw new RangeError('limit must be a positive safe integer');
  }

  return { total, page, limit, totalPages: Math.ceil(total / limit) };
}

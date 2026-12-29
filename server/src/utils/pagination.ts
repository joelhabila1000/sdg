export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export function getPagination(
  query: Record<string, unknown>,
  defaults: { page?: number; limit?: number; maxLimit?: number } = {}
): PaginationParams {
  const maxLimit = defaults.maxLimit ?? 100;
  let page = Number(query.page ?? defaults.page ?? 1);
  let limit = Number(query.limit ?? defaults.limit ?? 12);

  if (!Number.isFinite(page) || page < 1) page = 1;
  if (!Number.isFinite(limit) || limit < 1) limit = defaults.limit ?? 12;
  page = Math.floor(page);
  limit = Math.min(Math.floor(limit), maxLimit);

  return { page, limit, skip: (page - 1) * limit };
}

export function paginationMeta(total: number, params: PaginationParams): PaginationMeta {
  return {
    page: params.page,
    limit: params.limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

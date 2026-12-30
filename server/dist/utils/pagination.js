"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPagination = getPagination;
exports.paginationMeta = paginationMeta;
function getPagination(query, defaults = {}) {
    const maxLimit = defaults.maxLimit ?? 100;
    let page = Number(query.page ?? defaults.page ?? 1);
    let limit = Number(query.limit ?? defaults.limit ?? 12);
    if (!Number.isFinite(page) || page < 1)
        page = 1;
    if (!Number.isFinite(limit) || limit < 1)
        limit = defaults.limit ?? 12;
    page = Math.floor(page);
    limit = Math.min(Math.floor(limit), maxLimit);
    return { page, limit, skip: (page - 1) * limit };
}
function paginationMeta(total, params) {
    return {
        page: params.page,
        limit: params.limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / params.limit)),
    };
}
//# sourceMappingURL=pagination.js.map
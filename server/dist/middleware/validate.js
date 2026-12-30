"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
exports.body = body;
exports.query = query;
exports.params = params;
const errors_1 = require("../utils/errors");
function validate(schema, source = "body") {
    return (req, res, next) => {
        const input = source === "body" ? req.body : source === "query" ? req.query : req.params;
        const result = schema.safeParse(input ?? {});
        if (!result.success) {
            const details = result.error.issues.map((issue) => ({
                path: issue.path.join("."),
                message: issue.message,
            }));
            next(new errors_1.AppError(400, "VALIDATION_ERROR", "Request validation failed", details));
            return;
        }
        if (!req.validated)
            req.validated = {};
        req.validated[source] = result.data;
        next();
    };
}
function body(req) {
    return (req.validated?.body ?? {});
}
function query(req) {
    return (req.validated?.query ?? req.query ?? {});
}
function params(req) {
    return (req.validated?.params ?? req.params ?? {});
}
//# sourceMappingURL=validate.js.map
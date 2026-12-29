import type { AuthContext } from "./models";

declare global {
  namespace Express {
    interface Request {
      auth?: AuthContext;
      validated?: {
        body?: unknown;
        query?: unknown;
        params?: unknown;
      };
    }
  }
}

export {};

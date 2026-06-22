import { Request, Response, NextFunction } from "express";
import { verifyToken } from "../services/authService";

/**
 * Authentication middleware.
 *
 * Extracts a Bearer token from the Authorization header, verifies it via the
 * shared authService.verifyToken(), and attaches the decoded payload to
 * req.user. Token signing/verification logic lives in authService so it stays
 * in sync between issuing (login/register) and consuming (this middleware).
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    res.status(401).json({ error: "Missing or malformed Authorization header" });
    return;
  }

  const token = header.slice(7).trim();
  try {
    req.user = verifyToken(token);
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired token" });
  }
}

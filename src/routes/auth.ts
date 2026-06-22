import { Router, Request, Response } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/auth";
import { registerUser, loginUser } from "../services/authService";
import prisma from "../config/prisma";

const router = Router();

// ─── Register ─────────────────────────────────────────────────────────────────

const RegisterSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(8).max(100),
    firstName: z.string().min(1).max(100),
    lastName: z.string().min(1).max(100),
    role: z.enum(["PARENT", "DOCTOR"]).default("PARENT"),
    doctorProfile: z
      .object({
        licenseNumber: z.string().min(1).max(100),
        region: z.string().min(1).max(100),
        specialisation: z.string().max(200).optional(),
      })
      .optional(),
  })
  .refine((d) => d.role !== "DOCTOR" || !!d.doctorProfile, {
    message: "doctorProfile (licenseNumber, region) is required when role is DOCTOR",
    path: ["doctorProfile"],
  });

/**
 * POST /api/auth/register
 *
 * Creates a PARENT or DOCTOR account, hashes the password, and returns a JWT.
 * ADMIN accounts cannot be created here.
 */
router.post("/register", async (req: Request, res: Response) => {
  const parsed = RegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    return;
  }

  const result = await registerUser(parsed.data);
  res.status(201).json({ success: true, data: result });
});

// ─── Login ────────────────────────────────────────────────────────────────────

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

/**
 * POST /api/auth/login
 *
 * Verifies credentials and returns a JWT plus the (sanitised) user record.
 */
router.post("/login", async (req: Request, res: Response) => {
  const parsed = LoginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Validation failed", details: parsed.error.flatten() });
    return;
  }

  const result = await loginUser(parsed.data.email, parsed.data.password);
  res.json({ success: true, data: result });
});

// ─── Current user ─────────────────────────────────────────────────────────────

/**
 * GET /api/auth/me
 *
 * Returns the authenticated user's profile (no password hash).
 */
router.get("/me", authenticate, async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.sub },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      isActive: true,
      createdAt: true,
      doctorProfile: true,
    },
  });

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  res.json({ success: true, data: user });
});

export default router;

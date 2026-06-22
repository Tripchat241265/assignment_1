import bcrypt from "bcryptjs";
import jwt, { SignOptions } from "jsonwebtoken";
import { Role, User } from "@prisma/client";
import prisma from "../config/prisma";
import { JwtPayload } from "../types";

const SALT_ROUNDS = 10;

// ─── Token helpers ────────────────────────────────────────────────────────────

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw Object.assign(new Error("JWT_SECRET is not configured"), { statusCode: 500 });
  }
  return secret;
}

export function signToken(user: Pick<User, "id" | "role" | "email">): string {
  const payload: JwtPayload = { sub: user.id, role: user.role, email: user.email };
  const options: SignOptions = {
    expiresIn: (process.env.JWT_EXPIRES_IN ?? "7d") as SignOptions["expiresIn"],
  };
  return jwt.sign(payload, getJwtSecret(), options);
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, getJwtSecret()) as JwtPayload;
}

// ─── Password helpers ─────────────────────────────────────────────────────────

export function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, SALT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

// ─── Public types ─────────────────────────────────────────────────────────────

export interface DoctorProfileInput {
  licenseNumber: string;
  region: string;
  specialisation?: string;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  role: "PARENT" | "DOCTOR";
  doctorProfile?: DoctorProfileInput;
}

export type SafeUser = Omit<User, "passwordHash">;

export interface AuthResult {
  token: string;
  user: SafeUser;
}

// Strips the password hash before a user object leaves the service.
function toSafeUser(user: User): SafeUser {
  const { passwordHash: _passwordHash, ...safe } = user;
  return safe;
}

// ─── Register ─────────────────────────────────────────────────────────────────
//
// Public registration is limited to PARENT and DOCTOR. ADMIN accounts must be
// provisioned out-of-band. A DOCTOR registration also creates the linked
// DoctorProfile in the same transaction.

export async function registerUser(input: RegisterInput): Promise<AuthResult> {
  const existing = await prisma.user.findUnique({ where: { email: input.email } });
  if (existing) {
    throw Object.assign(new Error("Email already registered"), { statusCode: 409 });
  }

  if (input.role === "DOCTOR" && !input.doctorProfile) {
    throw Object.assign(
      new Error("doctorProfile (licenseNumber, region) is required for DOCTOR registration"),
      { statusCode: 400 }
    );
  }

  const passwordHash = await hashPassword(input.password);

  const user = await prisma.user.create({
    data: {
      email: input.email,
      passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      role: input.role as Role,
      ...(input.role === "DOCTOR" && input.doctorProfile
        ? {
            doctorProfile: {
              create: {
                licenseNumber: input.doctorProfile.licenseNumber,
                region: input.doctorProfile.region,
                specialisation: input.doctorProfile.specialisation,
              },
            },
          }
        : {}),
    },
  });

  return { token: signToken(user), user: toSafeUser(user) };
}

// ─── Login ────────────────────────────────────────────────────────────────────
//
// Uses a single generic error for "no such user", "wrong password", and
// "deactivated account" so the endpoint does not leak which condition failed.

export async function loginUser(email: string, password: string): Promise<AuthResult> {
  const invalid = () =>
    Object.assign(new Error("Invalid email or password"), { statusCode: 401 });

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive) {
    throw invalid();
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw invalid();
  }

  return { token: signToken(user), user: toSafeUser(user) };
}

import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import { adminCredentials } from '../db/schema.ts';

const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export type AuthConfigStatus =
  | { configured: false; source: 'none' }
  | { configured: true; source: 'env'; email: string }
  | { configured: true; source: 'db'; email: string; passwordHash: string };

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;

  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

export function verifyConstantTimeStrings(input: string, expected: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input, 'utf8').digest();
  const expectedDigest = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

export async function getAuthConfigStatus(): Promise<AuthConfigStatus> {
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || '';
  const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';

  if (envEmail && envPasscode) {
    return { configured: true, source: 'env', email: envEmail };
  }

  try {
    const [row] = await db
      .select()
      .from(adminCredentials)
      .where(eq(adminCredentials.id, 1));

    if (row) {
      if (envPasscode) {
        return {
          configured: true,
          source: 'env',
          email: envEmail || row.email.trim().toLowerCase(),
        };
      }
      return {
        configured: true,
        source: 'db',
        email: row.email.trim().toLowerCase(),
        passwordHash: row.passwordHash,
      };
    }
  } catch (error) {
    console.error('Failed to read admin credentials:', error);
    throw new Error('Gagal memeriksa konfigurasi login.', { cause: error });
  }

  return { configured: false, source: 'none' };
}

export async function claimAdminCredentials(
  email: string,
  password: string
): Promise<{ email: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const currentStatus = await getAuthConfigStatus();
  if (currentStatus.configured) {
    throw new Error('Akun admin sudah terdaftar dan terkunci.');
  }

  const passwordHash = hashPassword(password);

  try {
    const inserted = await db.transaction(async (tx) => {
      return tx
        .insert(adminCredentials)
        .values({
          id: 1,
          email: normalizedEmail,
          passwordHash,
        })
        .onConflictDoNothing({ target: adminCredentials.id })
        .returning({ email: adminCredentials.email });
    });

    if (inserted.length === 0) {
      throw new Error('Akun admin sudah terdaftar dan terkunci.');
    }

    return { email: inserted[0].email };
  } catch (error) {
    if (error instanceof Error && error.message.includes('terkunci')) {
      throw error;
    }
    console.error('Failed to claim admin credentials:', error);
    throw new Error('Gagal menyimpan kredensial admin.', { cause: error });
  }
}

export async function verifyAdminLogin(
  email: string,
  password: string
): Promise<{ valid: boolean; email?: string }> {
  const normalizedEmail = email.trim().toLowerCase();
  const status = await getAuthConfigStatus();

  if (!status.configured) {
    return { valid: false };
  }

  const emailMatches = verifyConstantTimeStrings(normalizedEmail, status.email);
  if (!emailMatches) {
    return { valid: false };
  }

  if (status.source === 'env') {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim() || '';
    if (!envPasscode) return { valid: false };
    const passwordMatches = verifyConstantTimeStrings(password, envPasscode);
    return passwordMatches ? { valid: true, email: status.email } : { valid: false };
  }

  const passwordMatches = verifyScryptPassword(password, status.passwordHash);
  return passwordMatches ? { valid: true, email: status.email } : { valid: false };
}

interface TokenPayload {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

export function issueAdminToken(email: string): string {
  const now = Date.now();
  const payload: TokenPayload = {
    sub: 'owner-admin',
    email: email.trim().toLowerCase(),
    iat: now,
    exp: now + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${signature}`;
}

export function verifyAdminToken(token: string): { uid: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, providedSig] = parts;
  if (!encoded || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as Partial<TokenPayload>;
    if (
      typeof parsed.sub !== 'string' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number'
    ) {
      return null;
    }
    if (parsed.exp <= Date.now()) return null;
    return { uid: parsed.sub, email: parsed.email.toLowerCase() };
  } catch {
    return null;
  }
}

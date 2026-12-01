import { NextResponse } from 'next/server';
import { scryptSync, createHmac, timingSafeEqual } from 'crypto';

export const runtime = 'nodejs';

const SESSION_COOKIE = 'boutiquier_session';

export async function POST(req: Request) {
  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const password = body.password;
  if (typeof password !== 'string' || password.length < 1 || password.length > 200) {
    return NextResponse.json({ error: 'Invalid password' }, { status: 400 });
  }

  const salt = process.env.ADMIN_PASSWORD_SALT;
  const expectedHash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.AUTH_SECRET;
  if (!salt || !expectedHash || !secret) {
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 });
  }

  const candidateHash = scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(candidateHash);
  const b = Buffer.from(expectedHash);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    await new Promise((r) => setTimeout(r, 500));
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const payload = `${Date.now()}:admin`;
  const sig = createHmac('sha256', secret).update(payload).digest('hex');
  const token = `${payload}.${sig}`;

  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}


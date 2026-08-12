import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { db, publicUser, type DbUser } from './db.js';
import { getPlan, uid, type PlanId } from '../shared/types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'outnow-dev-secret-change-me';

export type AuthRequest = Request & { user?: ReturnType<typeof publicUser>; dbUser?: DbUser };

export function signToken(userId: string) {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '30d' });
}

export function authMiddleware(req: AuthRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET) as { sub: string };
    const row = db.prepare('SELECT * FROM users WHERE id = ?').get(payload.sub) as DbUser | undefined;
    if (!row) return res.status(401).json({ error: 'Unauthorized' });
    req.dbUser = row;
    req.user = publicUser(row);
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

export function registerUser(name: string, email: string, password: string) {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) throw new Error('Email already registered');
  const id = uid('u_');
  const hash = bcrypt.hashSync(password, 10);
  const plan = getPlan('free');
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, provider, plan, credits, closely_connected, created_at)
     VALUES (?, ?, ?, ?, 'email', 'free', ?, 0, ?)`,
  ).run(id, name, email.toLowerCase(), hash, plan.credits, Date.now());
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as DbUser;
}

export function loginUser(email: string, password: string) {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase()) as DbUser | undefined;
  if (!row?.password_hash) throw new Error('Invalid email or password');
  if (!bcrypt.compareSync(password, row.password_hash)) throw new Error('Invalid email or password');
  return row;
}

export function providerLogin(provider: 'google' | 'apple', name?: string) {
  const email = `${provider}.${uid()}@outnow.local`;
  const id = uid('u_');
  const plan = getPlan('free');
  const display = name || (provider === 'google' ? 'Google User' : 'Apple User');
  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, provider, plan, credits, closely_connected, created_at)
     VALUES (?, ?, ?, NULL, ?, 'free', ?, 0, ?)`,
  ).run(id, display, email, provider, plan.credits, Date.now());
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) as DbUser;
}

export function setUserPlan(userId: string, planId: PlanId) {
  const plan = getPlan(planId);
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUser;
  const credits = Math.max(user.credits, plan.credits);
  db.prepare('UPDATE users SET plan = ?, credits = ? WHERE id = ?').run(planId, credits, userId);
  return db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUser;
}

export function addCredits(userId: string, amount: number, reason: string) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUser;
  const next = user.credits + amount;
  db.prepare('UPDATE users SET credits = ? WHERE id = ?').run(next, userId);
  db.prepare(
    `INSERT INTO credit_ledger (id, user_id, delta, reason, created_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(uid('cl_'), userId, amount, reason, Date.now());
  return next;
}

export function spendCredits(userId: string, amount: number, reason: string) {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as DbUser;
  if (user.credits < amount) return false;
  db.prepare('UPDATE users SET credits = ? WHERE id = ?').run(user.credits - amount, userId);
  db.prepare(
    `INSERT INTO credit_ledger (id, user_id, delta, reason, created_at) VALUES (?, ?, ?, ?, ?)`,
  ).run(uid('cl_'), userId, -amount, reason, Date.now());
  return true;
}

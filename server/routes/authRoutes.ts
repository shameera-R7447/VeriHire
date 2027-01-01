import express from 'express';
import bcrypt from 'bcryptjs';
import { getDb } from '../config/database.ts';
import { requireAuth, signToken, type AuthenticatedRequest } from '../middleware/auth.ts';
import { authRateLimiter } from '../middleware/rateLimit.ts';
import { generateId } from '../utils/reportId.ts';
import {
  cleanText,
  isStrongPassword,
  isValidEmail,
  isValidMobile,
} from '../utils/validation.ts';

const router = express.Router();

router.post('/register', authRateLimiter, async (req, res) => {
  try {
    const name = cleanText(req.body?.name, 100);
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const mobile = cleanText(req.body?.mobile, 20);
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const confirmPassword =
      typeof req.body?.confirmPassword === 'string' ? req.body.confirmPassword : '';

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (!isValidMobile(mobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number (10 to 15 digits).' });
      return;
    }
    if (!isStrongPassword(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters and include both letters and numbers.',
      });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Password and confirm password do not match.' });
      return;
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email address already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const id = generateId('usr');
    const createdAt = new Date().toISOString();

    // Public registration always assigns the normal user role.
    db.prepare(`
      INSERT INTO users (id, name, email, mobile, password_hash, role, created_at)
      VALUES (?, ?, ?, ?, ?, 'user', ?)
    `).run(id, name, email, mobile, passwordHash, createdAt);

    const user = { id, name, email, mobile, role: 'user' as const, created_at: createdAt };
    const token = signToken(user);

    res.status(201).json({
      message: 'Account created successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Unable to create your account right now.' });
  }
});

router.post('/login', authRateLimiter, async (req, res) => {
  try {
    const email = cleanText(req.body?.email, 254).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Please enter both a valid email address and password.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare('SELECT id, name, email, mobile, password_hash, role, created_at FROM users WHERE email = ?')
      .get(email) as
      | {
          id: string;
          name: string;
          email: string;
          mobile: string;
          password_hash: string;
          role: 'user' | 'admin';
          created_at: string;
        }
      | undefined;

    if (!row || email === 'sample-archive@verihire.invalid') {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      res.status(401).json({ error: 'Invalid email address or password.' });
      return;
    }

    const user = {
      id: row.id,
      name: row.name,
      email: row.email,
      mobile: row.mobile,
      role: row.role,
      created_at: row.created_at,
    };
    const token = signToken(user);

    res.json({
      message: 'Logged in successfully.',
      token,
      user,
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

router.put('/profile', requireAuth, (req: AuthenticatedRequest, res) => {
  try {
    const name = cleanText(req.body?.name, 100);
    const mobile = cleanText(req.body?.mobile, 20);

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!isValidMobile(mobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number.' });
      return;
    }

    const db = getDb();
    db.prepare('UPDATE users SET name = ?, mobile = ? WHERE id = ?').run(
      name,
      mobile,
      req.user!.id
    );

    const updated = db
      .prepare('SELECT id, name, email, mobile, role, created_at FROM users WHERE id = ?')
      .get(req.user!.id);

    res.json({
      message: 'Profile updated successfully.',
      user: updated,
    });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Unable to update your profile.' });
  }
});

export default router;

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { ensureRuntimeDirectories, env } from '../config/env.ts';
import { sanitizeFilename } from '../utils/validation.ts';

export const MAX_FILES_PER_REPORT = 4;
export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_MIME_TO_EXT: Record<string, string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'application/pdf': ['.pdf'],
};

function hasValidMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) {
    return false;
  }
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'application/pdf') {
    return (
      buffer[0] === 0x25 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x44 &&
      buffer[3] === 0x46
    );
  }
  return false;
}

export const evidenceUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: MAX_FILES_PER_REPORT,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const allowedExts = ALLOWED_MIME_TO_EXT[file.mimetype];
    if (!allowedExts || !allowedExts.includes(ext)) {
      cb(new Error('Only JPG, JPEG, PNG, and PDF files are allowed as evidence.'));
      return;
    }
    cb(null, true);
  },
});

export interface SavedEvidence {
  id: string;
  stored_name: string;
  original_name: string;
  mime_type: string;
  size_bytes: number;
}

export function persistValidatedEvidence(files: Express.Multer.File[]): SavedEvidence[] {
  ensureRuntimeDirectories();
  const saved: SavedEvidence[] = [];

  for (const file of files) {
    if (!hasValidMagicBytes(file.buffer, file.mimetype)) {
      // Remove any previously written files from this batch before throwing.
      for (const prev of saved) {
        removeEvidenceFile(prev.stored_name);
      }
      throw new Error(
        `File "${sanitizeFilename(file.originalname)}" failed content verification. Upload a valid JPG, PNG, or PDF file.`
      );
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_MIME_TO_EXT[file.mimetype]?.includes(ext) ? ext : '.bin';
    const storedName = `${crypto.randomUUID()}${safeExt}`;
    const targetPath = path.resolve(env.uploadDir, storedName);

    if (!targetPath.startsWith(env.uploadDir + path.sep)) {
      throw new Error('Invalid upload destination path.');
    }

    fs.writeFileSync(targetPath, file.buffer, { mode: 0o600 });
    saved.push({
      id: `ev-${crypto.randomUUID()}`,
      stored_name: storedName,
      original_name: sanitizeFilename(file.originalname),
      mime_type: file.mimetype,
      size_bytes: file.size,
    });
  }

  return saved;
}

export function resolveSafeEvidencePath(storedName: string): string | null {
  if (!storedName || storedName.includes('/') || storedName.includes('\\') || storedName.includes('..')) {
    return null;
  }
  const resolved = path.resolve(env.uploadDir, storedName);
  if (!resolved.startsWith(env.uploadDir + path.sep)) {
    return null;
  }
  return resolved;
}

export function removeEvidenceFile(storedName: string): void {
  const resolved = resolveSafeEvidencePath(storedName);
  if (resolved && fs.existsSync(resolved)) {
    try {
      fs.unlinkSync(resolved);
    } catch {
      // Non-fatal cleanup error.
    }
  }
}

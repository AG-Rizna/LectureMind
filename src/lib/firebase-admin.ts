import fs from 'node:fs';
import path from 'node:path';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

function resolveProjectId(): string | undefined {
  const fromEnv = (process.env['FIREBASE_PROJECT_ID'] || '').trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', 'firebase-applet-config.json'),
  ];

  for (const filePath of candidates) {
    try {
      if (!fs.existsSync(filePath)) continue;
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    } catch {
      // Ignore unreadable config file and try next source
    }
  }

  return undefined;
}

const projectId = resolveProjectId();

const adminApp = getApps().length
  ? getApp()
  : initializeApp(projectId ? { projectId } : {});

export const adminAuth = getAuth(adminApp);

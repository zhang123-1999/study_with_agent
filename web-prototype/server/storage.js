import { promises as fs } from 'node:fs';
import path from 'node:path';
import { buildDefaultSettings, sanitizeIncomingSettings } from './orchestrator.js';

const DATA_DIR = path.resolve(process.cwd(), '.local-data');
const SETTINGS_PATH = path.join(DATA_DIR, 'settings.json');

export async function loadSettings() {
  try {
    const raw = await fs.readFile(SETTINGS_PATH, 'utf8');
    return sanitizeIncomingSettings(JSON.parse(raw));
  } catch {
    return buildDefaultSettings();
  }
}

export async function saveSettings(settings) {
  const safeSettings = sanitizeIncomingSettings(settings);
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(SETTINGS_PATH, JSON.stringify(safeSettings, null, 2), 'utf8');
  return safeSettings;
}

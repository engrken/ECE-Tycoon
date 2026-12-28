import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { migrateImportedSave, migrateSave } from '../validation/migrations';
import { validateSave } from '../validation/saveSchema';
import type { GameState } from '../../types/game';
import { withActiveCountryCampaignSnapshot } from '../../engine/campaigns';

const KEY = '@bench-to-fab/save';

const BACKUP_KEY = '@bench-to-fab/save:last-known-good';
const MAX_IMPORT_SAVE_BYTES = 2 * 1024 * 1024;

// Serialize primary-save writes and clears so a delayed checkpoint cannot
// overwrite a newer restore or recreate a save after an explicit reset.
let saveWriteQueue: Promise<void> = Promise.resolve();
function enqueueSaveWrite(operation: () => Promise<void>): Promise<void> {
  const next = saveWriteQueue.then(operation, operation);
  saveWriteQueue = next.catch(() => undefined);
  return next;
}
function decodeSave(raw: string): GameState { return validateSave(migrateSave(JSON.parse(raw))); }

export async function loadSave(): Promise<GameState | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    const backup = await AsyncStorage.getItem(BACKUP_KEY);
    if (!backup) return null;
    try {
      const recovered = decodeSave(backup);
      const restored = { ...recovered, lastSavedAt: Date.now() };
      await AsyncStorage.setItem(KEY, JSON.stringify(restored));
      return restored;
    } catch {
      throw new Error('The main save is missing and the recovery copy failed validation. Existing data has been preserved.');
    }
  }
  try { return decodeSave(raw); }
  catch {
    const backup = await AsyncStorage.getItem(BACKUP_KEY);
    if (!backup) throw new Error('The saved game could not be validated. The original data has been preserved.');
    try {
      const recovered = decodeSave(backup);
      const restored = { ...recovered, lastSavedAt: Date.now() };
      await AsyncStorage.setItem(KEY, JSON.stringify(restored));
      return restored;
    } catch {
      throw new Error('Both the main save and its recovery copy failed validation. Existing data has been preserved.');
    }
  }
}
export function persistSave(state: GameState): Promise<void> {
  const snapshot = { ...withActiveCountryCampaignSnapshot(state), lastSavedAt: Date.now() };
  return enqueueSaveWrite(async () => {
    const current = await AsyncStorage.getItem(KEY);
    if (current) {
      try { decodeSave(current); await AsyncStorage.setItem(BACKUP_KEY, current); }
      catch { /* Do not replace a known-good recovery copy with a corrupted primary save. */ }
    }
    await AsyncStorage.setItem(KEY, JSON.stringify(snapshot));
  });
}
export async function exportSave(state: GameState) {
  if (Platform.OS === 'web') {
    const name = `bench-to-fab-save-${Date.now()}.json`;
    const body = JSON.stringify({ ...withActiveCountryCampaignSnapshot(state), lastSavedAt: Date.now() }, null, 2);
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([body], { type: 'application/json' }));
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
    return name;
  }
  if (!FileSystem.documentDirectory) throw new Error('Local documents storage is unavailable.');
  const file = `${FileSystem.documentDirectory}bench-to-fab-save-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(file, JSON.stringify({ ...withActiveCountryCampaignSnapshot(state), lastSavedAt: Date.now() }, null, 2));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file, { mimeType: 'application/json', dialogTitle: 'Export Bench to Fab save' });
  return file;
}
export async function importSave(): Promise<GameState | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]) return null;
  const asset = picked.assets[0];
  if (Platform.OS === 'web') {
    const text = await (await fetch(asset.uri)).text();
    if (text.length > MAX_IMPORT_SAVE_BYTES) throw new Error('The selected save file is too large. Choose a save file no larger than 2 MB.');
    return validateSave(migrateImportedSave(JSON.parse(text)));
  }
  const info = await FileSystem.getInfoAsync(asset.uri);
  if (!info.exists || info.isDirectory) throw new Error('The selected save file is unavailable.');
  if (typeof info.size === 'number' && info.size > MAX_IMPORT_SAVE_BYTES) {
    throw new Error('The selected save file is too large. Choose a save file no larger than 2 MB.');
  }
  const raw = await FileSystem.readAsStringAsync(asset.uri);
  if (raw.length > MAX_IMPORT_SAVE_BYTES) {
    throw new Error('The selected save file is too large. Choose a save file no larger than 2 MB.');
  }
  return validateSave(migrateImportedSave(JSON.parse(raw)));
}
export function clearSave(): Promise<void> {
  return enqueueSaveWrite(() => AsyncStorage.multiRemove([KEY, BACKUP_KEY]));
}

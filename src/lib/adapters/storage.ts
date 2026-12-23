import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { migrateSave } from '../validation/migrations';
import { validateSave } from '../validation/saveSchema';
import type { GameState } from '../../types/game';

const KEY = '@bench-to-fab/save';
const BACKUP_KEY = '@bench-to-fab/save:last-known-good';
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
export async function persistSave(state: GameState) {
  const current = await AsyncStorage.getItem(KEY);
  if (current) {
    try { decodeSave(current); await AsyncStorage.setItem(BACKUP_KEY, current); }
    catch { /* Do not replace a known-good recovery copy with a corrupted primary save. */ }
  }
  await AsyncStorage.setItem(KEY, JSON.stringify({ ...state, lastSavedAt: Date.now() }));
}
export async function exportSave(state: GameState) {
  if (!FileSystem.documentDirectory) throw new Error('Local documents storage is unavailable.');
  const file = `${FileSystem.documentDirectory}bench-to-fab-save-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(file, JSON.stringify({ ...state, lastSavedAt: Date.now() }, null, 2));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file, { mimeType: 'application/json', dialogTitle: 'Export Bench to Fab save' });
  return file;
}
export async function importSave(): Promise<GameState | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]) return null;
  return decodeSave(await FileSystem.readAsStringAsync(picked.assets[0].uri));
}
export async function clearSave() { await AsyncStorage.multiRemove([KEY, BACKUP_KEY]); }

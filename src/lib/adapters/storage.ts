import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { migrateSave } from '../validation/migrations';
import { validateSave } from '../validation/saveSchema';
import type { GameState } from '../../types/game';
const KEY = '@bench-to-fab/save';
export async function loadSave(): Promise<GameState | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return null;
  try { return validateSave(migrateSave(JSON.parse(raw))); } catch { return null; }
}
export async function persistSave(state: GameState) { await AsyncStorage.setItem(KEY, JSON.stringify({ ...state, lastSavedAt: state.lastSavedAt || Date.now() })); }
export async function exportSave(state: GameState) {
  const file = `${FileSystem.documentDirectory}bench-to-fab-save-${Date.now()}.json`;
  await FileSystem.writeAsStringAsync(file, JSON.stringify({ ...state, lastSavedAt: Date.now() }, null, 2));
  if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(file, { mimeType: 'application/json', dialogTitle: 'Export Bench to Fab save' });
  return file;
}
export async function importSave(): Promise<GameState | null> {
  const picked = await DocumentPicker.getDocumentAsync({ type: 'application/json', copyToCacheDirectory: true });
  if (picked.canceled || !picked.assets?.[0]) return null;
  const text = await FileSystem.readAsStringAsync(picked.assets[0].uri);
  return validateSave(migrateSave(JSON.parse(text)));
}
export async function clearSave() { await AsyncStorage.removeItem(KEY); }

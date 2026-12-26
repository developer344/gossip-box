import AsyncStorage from '@react-native-async-storage/async-storage';
import { forgetSafety } from './safety';
import { forgetSecret } from './secrets';

// Things only this phone needs to remember: your nickname and the boxes you joined.
export type SavedBox = { id: string; name: string; code: string };

const NICK = 'gossipbox:nickname';
const BOXES = 'gossipbox:boxes';
const PRIVACY = 'gossipbox:privacy';

export async function getNickname(): Promise<string> {
  try {
    return (await AsyncStorage.getItem(NICK)) ?? '';
  } catch {
    return '';
  }
}

export async function setNickname(name: string) {
  try {
    await AsyncStorage.setItem(NICK, name);
  } catch {}
}

export async function getSavedBoxes(): Promise<SavedBox[]> {
  try {
    const raw = await AsyncStorage.getItem(BOXES);
    return raw ? (JSON.parse(raw) as SavedBox[]) : [];
  } catch {
    return [];
  }
}

export async function saveBox(box: SavedBox) {
  const list = (await getSavedBoxes()).filter((b) => b.id !== box.id);
  list.unshift(box);
  try {
    await AsyncStorage.setItem(BOXES, JSON.stringify(list));
  } catch {}
}

export async function forgetBox(id: string) {
  await forgetSecret(id);
  const list = (await getSavedBoxes()).filter((b) => b.id !== id);
  try {
    await AsyncStorage.setItem(BOXES, JSON.stringify(list));
  } catch {}
}

/** Wipe all of this from the phone. */
export async function forgetEverything() {
  for (const box of await getSavedBoxes()) await forgetSecret(box.id);
  await forgetSafety();
  await AsyncStorage.multiRemove([NICK, BOXES]);
}

/** Is this version of the privacy policy new to someone who has used the app before? The first one just gets noted. */
export async function privacyChanged(date: string): Promise<boolean> {
  try {
    const seen = await AsyncStorage.getItem(PRIVACY);
    if (seen === null) await privacySeen(date);
    return seen !== null && seen !== date;
  } catch {
    return false;
  }
}

export const privacySeen = (date: string) => AsyncStorage.setItem(PRIVACY, date);

import AsyncStorage from '@react-native-async-storage/async-storage';

// Things only this phone needs to remember: your nickname and the boxes you joined.
export type SavedBox = { id: string; name: string; code: string };

const NICK = 'gossipbox:nickname';
const BOXES = 'gossipbox:boxes';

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
  const list = (await getSavedBoxes()).filter((b) => b.id !== id);
  try {
    await AsyncStorage.setItem(BOXES, JSON.stringify(list));
  } catch {}
}

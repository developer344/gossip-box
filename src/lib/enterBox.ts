import { router } from 'expo-router';
import { saveBox } from './local';

/** Go into a box you just joined or made. Going back from it leads to your boxes, not to the form. */
export async function enterBox(box: { boxId: string; name: string; code: string }) {
  await saveBox({ id: box.boxId, name: box.name, code: box.code });
  router.navigate('/');
  router.push(`/box/${box.boxId}`);
}

import { Platform, Share } from 'react-native';

/** Opens the share menu. Browsers without one get the text on the clipboard instead; resolves true if that happened. */
export async function shareText(message: string): Promise<boolean> {
  if (Platform.OS === 'web' && !navigator.share) {
    await navigator.clipboard.writeText(message);
    return true;
  }
  try {
    await Share.share({ message });
  } catch (e) {
    // Closing the share menu counts as an error in browsers.
    if ((e as Error)?.name !== 'AbortError') throw e;
  }
  return false;
}

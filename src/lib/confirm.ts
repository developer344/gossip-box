import { Alert, Platform } from 'react-native';
import { t } from './i18n';

/**
 * Ask "are you sure?" and resolve with the answer.
 * Alert.alert does nothing in a web browser, so on web this uses the browser's own dialog.
 */
export function confirm(title: string, message: string, okLabel: string, destructive = false): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) =>
    Alert.alert(
      title,
      message,
      [
        { text: t('action.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: okLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

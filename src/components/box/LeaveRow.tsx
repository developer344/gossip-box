import { router } from 'expo-router';
import { deleteBox, leaveBox } from '../../lib/boxes';
import { confirm } from '../../lib/confirm';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { forgetBox } from '../../lib/local';
import { useAction } from '../../lib/useAction';
import { ErrorText, Row } from '../ui';

/** The way out: the host deletes the box, everyone else leaves it. */
export function LeaveRow() {
  const { t } = useI18n();
  const { box, isHost } = useCurrentBox();
  const { busy, err, run } = useAction();

  async function go() {
    const ok = isHost
      ? await confirm(
          t('settings.deleteTitle'),
          t('settings.deleteText', { name: box.name }),
          t('settings.deleteOk'),
          true,
        )
      : await confirm(t('settings.leaveTitle'), t('settings.leaveText'), t('settings.leaveOk'), true);
    if (!ok) return;
    if (await run('leave', () => (isHost ? deleteBox(box.id) : leaveBox(box.id)))) {
      await forgetBox(box.id);
      router.dismissTo('/');
    }
  }

  return (
    <>
      <Row label={t(isHost ? 'settings.delete' : 'settings.leave')} danger onPress={go} busy={busy === 'leave'} />
      <ErrorText>{err}</ErrorText>
    </>
  );
}

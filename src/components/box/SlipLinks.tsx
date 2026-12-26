import { router } from 'expo-router';
import { Slip, removeSlip } from '../../lib/boxes';
import { confirm } from '../../lib/confirm';
import { useCurrentBox } from '../../lib/currentBox';
import { useI18n } from '../../lib/i18n';
import { useSafety } from '../../lib/safety';
import { TextLink } from '../ui';

/** What you can do about a nasty slip: anyone can report it, and the host can tear it up. */
export function SlipLinks({ slip, onError, tight }: { slip: Slip; onError: (e: unknown) => void; tight?: boolean }) {
  const { box, isHost } = useCurrentBox();
  const { hidden } = useSafety();
  const { t } = useI18n();

  async function tear() {
    if (!(await confirm(t('slip.tearTitle'), t('slip.tearText'), t('slip.tearOk'), true))) return;
    removeSlip(box.id, slip.id).catch(onError);
  }

  return (
    <>
      {slip.text && !hidden.includes(slip.id) && (
        <TextLink
          label={t('slip.report')}
          tight={tight}
          onPress={() => router.push({ pathname: '/box/[id]/report', params: { id: box.id, slip: slip.id } })}
        />
      )}
      {isHost && <TextLink label={t('slip.tear')} danger tight={tight} onPress={tear} />}
    </>
  );
}

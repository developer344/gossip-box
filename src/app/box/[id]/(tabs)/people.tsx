import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { PagedGrid } from '../../../../components/Pager';
import { Screen } from '../../../../components/Screen';
import { Sheet } from '../../../../components/Sheet';
import { Button, ErrorText, Row } from '../../../../components/ui';
import { Member, banMember, makeHost, removeMember, unbanMember } from '../../../../lib/boxes';
import { confirm } from '../../../../lib/confirm';
import { useCurrentBox } from '../../../../lib/currentBox';
import { Language, useI18n } from '../../../../lib/i18n';
import { blockPerson, unblockPerson, useSafety } from '../../../../lib/safety';
import { C } from '../../../../lib/theme';
import { useAction } from '../../../../lib/useAction';

const COMMA: Partial<Record<Language, string>> = { ar: '، ', zh: '、' };

/** Who's in the box. Tap someone to block them or, as the host, to remove them or hand over the box. */
export default function People() {
  const { t, language } = useI18n();
  const { box, me, isHost } = useCurrentBox();
  const { blocked } = useSafety();
  const { busy, err, setErr, run } = useAction();
  const [openId, setOpenId] = useState<string | null>(null);

  const members = [...box.members].sort(
    (a, b) => Number(b.id === box.hostId) - Number(a.id === box.hostId) || a.nickname.localeCompare(b.nickname),
  );
  const isBanned = (id: string) => box.banned.some((b) => b.id === id);
  const people = [...members, ...box.banned];
  const chosen = people.find((m) => m.id === openId);

  function hint(m: Member) {
    if (isBanned(m.id)) return t('people.blocked');
    return [m.id === box.hostId && t('people.host'), m.id === me && t('people.you')].filter(Boolean).join(COMMA[language] ?? ', ');
  }

  /** Runs an action from the sheet, and closes the sheet if it worked. */
  async function act(key: string, action: () => Promise<unknown>) {
    if (await run(key, action)) setOpenId(null);
  }

  async function handOver(m: Member) {
    const ok = await confirm(
      t('people.makeHostTitle', { name: m.nickname }),
      t('people.makeHostText', { name: m.nickname }),
      t('people.makeHost'),
    );
    if (ok) act('host', () => makeHost(box.id, m.id));
  }

  async function remove(m: Member) {
    const ok = await confirm(
      t('people.removeTitle', { name: m.nickname }),
      t('people.removeText', { name: m.nickname }),
      t('people.removeOk'),
      true,
    );
    if (ok) act('kick', () => removeMember(box.id, m.id));
  }

  async function block(m: Member) {
    const ok = await confirm(
      t('people.blockTitle', { name: m.nickname }),
      isHost
        ? t('people.blockHost', { name: m.nickname })
        : t('people.blockMember'),
      t('people.block'),
      true,
    );
    if (!ok) return;
    act('block', async () => {
      if (isHost) await banMember(box.id, m.id);
      await blockPerson(m.id, m.nickname);
    });
  }

  const unblock = (m: Member) =>
    act('block', async () => {
      if (isBanned(m.id)) await unbanMember(box.id, m.id);
      await unblockPerson(m.id);
    });

  return (
    <Screen>
      <Text style={st.title}>
        {t('people.count', { count: members.length })}
      </Text>
      <PagedGrid
        items={people}
        keyOf={(m) => m.id}
        rowHeight={58}
        gap={0}
        render={(m) => (
          <Row
            label={m.nickname}
            hint={hint(m)}
            onPress={
              m.id === me
                ? undefined
                : () => {
                    setErr('');
                    setOpenId(m.id);
                  }
            }
          />
        )}
      />
      <Button label={t('nav.invite')} onPress={() => router.push(`/box/${box.id}/invite`)} />

      <Sheet title={chosen?.nickname ?? ''} visible={Boolean(chosen)} onClose={() => setOpenId(null)}>
        {chosen && isHost && !isBanned(chosen.id) && (
          <>
            <Button label={t('people.makeHost')} kind="ghost" onPress={() => handOver(chosen)} busy={busy === 'host'} />
            <Button label={t('people.remove')} kind="danger" onPress={() => remove(chosen)} busy={busy === 'kick'} />
          </>
        )}
        {chosen &&
          (blocked[chosen.id] || isBanned(chosen.id) ? (
            <Button label={t('people.unblock')} kind="ghost" onPress={() => unblock(chosen)} busy={busy === 'block'} />
          ) : (
            <Button label={t('people.block')} kind="danger" onPress={() => block(chosen)} busy={busy === 'block'} />
          ))}
        <ErrorText>{err}</ErrorText>
        <Button label={t('action.cancel')} kind="ghost" onPress={() => setOpenId(null)} />
      </Sheet>
    </Screen>
  );
}

const st = StyleSheet.create({ title: { color: C.ink, fontSize: 20, fontWeight: '800' } });

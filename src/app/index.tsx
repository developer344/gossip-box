import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { GossipBoxArt } from '../components/GossipBoxArt';
import { Button, Card, ErrorText, Field, Label } from '../components/ui';
import { createBox, friendlyError, joinBox } from '../lib/boxes';
import { SavedBox, getNickname, getSavedBoxes, saveBox, setNickname } from '../lib/local';
import { C, F } from '../lib/theme';

export default function Home() {
  const [nick, setNick] = useState('');
  const [boxes, setBoxes] = useState<SavedBox[]>([]);
  const [boxName, setBoxName] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<'create' | 'join' | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      getNickname().then((n) => setNick((cur) => cur || n));
      getSavedBoxes().then(setBoxes);
    }, []),
  );

  const nickname = nick.trim();

  async function run(kind: 'create' | 'join') {
    setError('');
    if (!nickname) return setError('Pick a nickname first so your friends know who joined.');
    setBusy(kind);
    try {
      await setNickname(nickname);
      const box = kind === 'create' ? await createBox(boxName.trim() || 'The Gossip Box', nickname) : await joinBox(code, nickname);
      await saveBox({ id: box.boxId, name: box.name, code: box.code });
      setBoxName('');
      setCode('');
      router.push(`/box/${box.boxId}`);
    } catch (e) {
      setError(friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1 }} edges={['top']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
          <View style={st.hero}>
            <Text style={st.title}>The Gossip Box</Text>
            <Text style={st.sub}>Drop it in anonymously. Hear it all tonight.</Text>
            <View style={{ marginTop: 18 }}>
              <GossipBoxArt count={0} open={false} bump={0} size={200} caption="shh…" />
            </View>
          </View>

          <Card>
            <Label>Your nickname</Label>
            <Field
              value={nick}
              onChangeText={setNick}
              placeholder="e.g. Lola"
              maxLength={24}
              autoCapitalize="words"
              returnKeyType="done"
            />
            <Text style={st.hint}>Friends see who's in the box. Nobody ever sees who wrote which slip.</Text>
          </Card>

          {boxes.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={st.section}>Your boxes</Text>
              {boxes.map((b) => (
                <Pressable
                  key={b.id}
                  onPress={() => router.push(`/box/${b.id}`)}
                  style={({ pressed }) => [st.boxRow, pressed && { opacity: 0.8 }]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={st.boxName} numberOfLines={1}>
                      {b.name}
                    </Text>
                    <Text style={st.boxCode}>Code {b.code}</Text>
                  </View>
                  <Text style={st.chev}>›</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Card>
            <Text style={st.section}>Join a box</Text>
            <Field
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder="6-letter code"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              style={st.codeField}
            />
            <Button label="Join" onPress={() => run('join')} busy={busy === 'join'} disabled={!code.trim()} />
          </Card>

          <Card>
            <Text style={st.section}>Start a new box</Text>
            <Field value={boxName} onChangeText={setBoxName} placeholder="Box name, e.g. Flat 3B" maxLength={40} />
            <Text style={st.hint}>You'll be the host: you open the box and pull out the slips.</Text>
            <Button label="Create box" kind="ghost" onPress={() => run('create')} busy={busy === 'create'} />
          </Card>

          <ErrorText>{error}</ErrorText>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  page: { padding: 20, gap: 18, paddingBottom: 60, maxWidth: 560, width: '100%', alignSelf: 'center' },
  hero: { alignItems: 'center', paddingTop: 12, paddingBottom: 4 },
  title: { fontFamily: F.hand, fontSize: 54, lineHeight: 58, color: C.ink },
  sub: { color: C.inkSoft, fontSize: 16, marginTop: 2 },
  section: { color: C.ink, fontSize: 19, fontWeight: '800' },
  hint: { color: C.inkFaint, fontSize: 14, lineHeight: 19 },
  codeField: { fontSize: 22, letterSpacing: 6, fontWeight: '700', textAlign: 'center' },
  boxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.bgRaised,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    borderWidth: 1,
    borderColor: C.line,
    minHeight: 64,
  },
  boxName: { color: C.ink, fontSize: 18, fontWeight: '700' },
  boxCode: { color: C.inkFaint, fontSize: 14, marginTop: 2, letterSpacing: 1 },
  chev: { color: C.inkFaint, fontSize: 30, marginLeft: 8 },
});

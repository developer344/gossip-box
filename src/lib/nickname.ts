import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getNickname, setNickname } from './local';

/** The nickname kept on this phone. Several tabs show it, so each one reads it again when it comes into view. */
export function useNickname() {
  const [nick, setNick] = useState('');
  useFocusEffect(
    useCallback(() => {
      getNickname().then(setNick);
    }, []),
  );
  const change = (text: string) => {
    setNick(text);
    setNickname(text.trim());
  };
  return [nick, change] as const;
}

import { useState } from 'react';
import { friendlyError } from './boxes';

/** Runs one server request at a time, remembering which one is busy and any error. */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  async function run(key: string, action: () => Promise<unknown>): Promise<boolean> {
    setBusy(key);
    setErr('');
    try {
      await action();
      return true;
    } catch (e) {
      setErr(friendlyError(e));
      return false;
    } finally {
      setBusy(null);
    }
  }
  return { busy, err, setErr, run };
}

import { useEffect, useState } from 'react';
import { loadModel } from './model';
import type { ClauseModel } from './model';

export function useModel() {
  const [model, setModel] = useState<ClauseModel | null>(null);
  const [failed, setFailed] = useState(false);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => { let on = true; loadModel().then(m => on && setModel(m)).catch(() => on && setFailed(true)); return () => { on = false; }; }, []);
  return { model, failed, enabled, setEnabled, active: enabled ? model : null };
}

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Cronômetro de descanso baseado em timestamp (continua correto mesmo se a aba
 * ficar em segundo plano). Vibra e emite um bipe ao terminar.
 */
export function useRestTimer() {
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [duration, setDuration] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [label, setLabel] = useState('');
  const firedRef = useRef(false);

  useEffect(() => {
    if (!endsAt) return;
    const tick = () => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0 && !firedRef.current) {
        firedRef.current = true;
        notifyDone();
      }
    };
    tick();
    const id = window.setInterval(tick, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  const start = useCallback((seconds: number, name = '') => {
    firedRef.current = false;
    setDuration(seconds);
    setLabel(name);
    setEndsAt(Date.now() + seconds * 1000);
  }, []);

  const add = useCallback((seconds: number) => {
    setEndsAt((prev) => {
      if (!prev) return prev;
      const next = Math.max(Date.now(), prev + seconds * 1000);
      firedRef.current = next <= Date.now();
      return next;
    });
    setDuration((d) => Math.max(0, d + seconds));
  }, []);

  const stop = useCallback(() => {
    setEndsAt(null);
    setRemaining(0);
  }, []);

  return { running: endsAt !== null, remaining, duration, label, start, add, stop };
}

function notifyDone() {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {
    /* ignore */
  }
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
    osc.onended = () => void ctx.close();
  } catch {
    /* ignore */
  }
}

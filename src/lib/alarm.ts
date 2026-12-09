/**
 * Alarmlyd og vibrasjon når en timer er ferdig (mens appen er åpen).
 * iOS krever at lyd «låses opp» av et trykk først – unlockAudio() kalles ved første trykk.
 */
let ctx: AudioContext | null = null;

export function unlockAudio(): void {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === 'suspended') void ctx.resume();
    // Et stille lydklipp låser opp lyden på iOS.
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    /* ingen lyd – ikke kritisk */
  }
}

/** Tre myke «pling» – rolig, men tydelig. */
export function chime(): void {
  try {
    if (!ctx) unlockAudio();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    [0, 0.35, 0.7].forEach((dt, i) => {
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = 'sine';
      o.frequency.value = [880, 1046.5, 1318.5][i];
      g.gain.setValueAtTime(0.0001, t0 + dt);
      g.gain.exponentialRampToValueAtTime(0.35, t0 + dt + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.6);
      o.connect(g).connect(ctx!.destination);
      o.start(t0 + dt);
      o.stop(t0 + dt + 0.65);
    });
  } catch {
    /* ignorer */
  }
  navigator.vibrate?.([200, 100, 200]);
}

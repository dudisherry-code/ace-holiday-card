/*
  Timing for simulated work (Ace thinking, generating, preparing). Interactive
  mode always runs at 1. The walkthrough shortens waits so nobody sits through
  simulated generation, and replays earlier steps almost instantly.
  Speed is the walkthrough's playback speed (cursor, typing and reading time).
*/
declare global { interface Window { __acePace?: number; __demoSpeed?: number } }
export const pace = () => window.__acePace ?? 1;
export const setPace = (p: number) => { window.__acePace = p; };
export const ms = (n: number) => Math.round(n * pace());
export const speed = () => window.__demoSpeed ?? 1;
export const setSpeed = (v: number) => { window.__demoSpeed = v; };

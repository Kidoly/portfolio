/** Runs once when the server starts. */
export async function register() {
  // Node server only: not the Edge runtime, nor `next build`
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NEXT_PHASE === 'phase-production-build') return;

  const { startScheduler } = await import('./lib/blog/scheduler');
  startScheduler();
}

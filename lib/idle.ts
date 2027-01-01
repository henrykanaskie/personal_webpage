/** Runs `work` once the page has loaded and gone quiet; returns a cancel. */
export function whenIdle(work: () => void, after = 2500): () => void {
  let idle = 0;
  const timer = window.setTimeout(() => {
    // Safari has no requestIdleCallback
    if (window.requestIdleCallback) idle = window.requestIdleCallback(work, { timeout: 4000 });
    else work();
  }, after);
  return () => {
    window.clearTimeout(timer);
    if (idle) window.cancelIdleCallback(idle);
  };
}

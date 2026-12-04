import { TurnTimeoutError } from './failure-semantics.mjs';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function executeWithTimeout({
  execute,
  timeoutMs,
  cancel,
  cancellationGraceMs = 100,
}) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    return { value: await execute(), timed_out: false };
  }

  let settled = false;
  const execution = Promise.resolve()
    .then(execute)
    .then(
      (value) => {
        settled = true;
        return value;
      },
      (error) => {
        settled = true;
        throw error;
      }
    );

  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new TurnTimeoutError()), timeoutMs);
  });

  try {
    const value = await Promise.race([execution, timeout]);
    clearTimeout(timer);
    return { value, timed_out: false };
  } catch (error) {
    clearTimeout(timer);
    if (!(error instanceof TurnTimeoutError)) throw error;

    let cancel_error = null;
    try {
      await cancel?.();
    } catch (cancelError) {
      cancel_error = cancelError;
    }

    const settledWithinGrace = await Promise.race([
      execution.then(() => true, () => true),
      sleep(cancellationGraceMs).then(() => false),
    ]);

    if (!settledWithinGrace && !settled) {
      execution.catch(() => {});
    }

    error.cancel_error = cancel_error;
    error.settled_within_grace = settledWithinGrace;
    throw error;
  }
}

import { vi } from "vitest"

/** Past the scope tree's letting go of an instance (a second), with room. */
const LET_GO = 1100

/**
 * What a test's roots let go as it ends, run on its fake clock: called in afterEach right after
 * cleanup(), whose unmount starts those timers, and before the mocks recording them are cleared and
 * the real clock is back. Switched to the real clock first, the fake clock's timers were dropped and
 * the letting go ran on the real one instead, a second later, inside the next test (found with
 * tests shuffled, 2027-01-01: standaloneAbstract.test.tsx told another test's releases as its own).
 */
export const runLettingGo = async (): Promise<void> => {
  if (vi.isFakeTimers()) await vi.advanceTimersByTimeAsync(LET_GO)
}

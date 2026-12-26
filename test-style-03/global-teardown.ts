import { request } from '@playwright/test';
import { IS_LOCAL_TARGET, PARABANK_URL } from './playwright.config';

/**
 * Symmetric local-only teardown (R-08 / DR-PB-06 / DR-PB-13): restores the local SUT datastore
 * to the clean seed when test-style-03 exits so subsequent local runs see clean state.
 * Never resets a non-loopback host, and honours PARABANK_SKIP_RESET=1.
 */
export default async function globalTeardown(): Promise<void> {
  if (!IS_LOCAL_TARGET) return;
  if (process.env.PARABANK_SKIP_RESET === '1') return;

  const context = await request.newContext({ baseURL: PARABANK_URL });
  try {
    const response = await context.post('/parabank/services/bank/initializeDB', { timeout: 15_000 });
    if (response.status() !== 204) {
      throw new Error(`initializeDB teardown returned HTTP ${response.status()} (expected 204)`);
    }
  } finally {
    await context.dispose();
  }
}

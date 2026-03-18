/**
 * Centralized configuration constants for the server/agent.
 *
 * Why a constants file matters in production codebases:
 * - Avoids "magic numbers" scattered across files (hard to audit and tune).
 * - Makes behavior easy to change without hunting through code.
 * - Encourages consistency across different modules (agent, routes, tools).
 */

/** Maximum number of retries after the initial attempt. Total attempts = 1 + MAX_RETRIES. */
export const MAX_RETRIES = 2;

/** Fixed delay between retries for this demo. (Production typically uses exponential backoff + jitter.) */
export const RETRY_DELAY_MS = 1000;

/** Network timeout for internal tool calls (calendar/notify). Prevents hanging requests. */
export const API_TIMEOUT = 4000;


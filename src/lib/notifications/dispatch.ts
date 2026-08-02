import 'server-only';

/**
 * "The snow's here — we're coming today."
 *
 * The hook the dispatch flow calls the moment a storm route is created.
 * Prompt 09 implements the body (SMS via Twilio, email fallback, once per
 * member per event). Until then this is deliberately a no-op that says so out
 * loud rather than pretending a message went out — the GM still texts by hand,
 * which is the documented interim plan in prompts/README.md.
 *
 * TODO(prompt-09): resolve recipients for every visit on the event, send per
 * `channelsFor()`, and log each one with dedupe key
 * `dispatch_started:{eventId}:{profileId}:{channel}`.
 */
export async function notifyDispatchStarted(eventId: string): Promise<void> {
  console.info('[notifications] dispatch announcement pending SMS channel (prompt 09)', { eventId });
}

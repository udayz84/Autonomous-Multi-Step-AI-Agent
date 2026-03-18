/*
ARCHITECTURE NOTE:
- Same idea as Calendar mock: a stable interface with small random failures.
- This is a safe way to demonstrate resilience patterns (retry) during evaluation.
*/

export async function mockNotificationSend(input: {
  channel: "team" | "email" | "slack";
  message: string;
}): Promise<{ notificationId: string }> {
  await sleep(200);

  // ~15% failure rate to occasionally show retries.
  if (Math.random() < 0.15) {
    throw new Error("Notification service rate-limited");
  }

  const notificationId = "ntf_" + Math.random().toString(16).slice(2);
  void input;
  return { notificationId };
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}


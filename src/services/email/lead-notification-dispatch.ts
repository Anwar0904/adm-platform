export type DeferredTaskScheduler = (task: () => Promise<void>) => void;

export function scheduleLeadNotification(
  value: unknown,
  schedule: DeferredTaskScheduler,
  process: (leadId: string) => Promise<void>,
  onFailure: () => void,
) {
  if (typeof value !== "object" || value === null || !("_id" in value)) return;
  const id = String(value._id);
  if (!id || id === "undefined") return;

  schedule(async () => {
    try {
      await process(id);
    } catch {
      onFailure();
    }
  });
}

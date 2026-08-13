let visitorId = localStorage.getItem("coldsim.fp") ?? "";

export async function getFingerprint(): Promise<string> {
  if (visitorId) return visitorId;
  try {
    const FingerprintJS = await import("@fingerprintjs/fingerprintjs");
    const fp = await FingerprintJS.load();
    const result = await fp.get();
    visitorId = result.visitorId;
  } catch {
    visitorId = crypto.randomUUID();
  }
  localStorage.setItem("coldsim.fp", visitorId);
  return visitorId;
}

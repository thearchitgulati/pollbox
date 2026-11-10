export type DeviceInfo = { browser: string; os: string; device_type: "desktop" | "mobile" | "tablet" | "other" };

/** Small dependency-free user-agent parser. Good enough for audit data, not for fingerprinting. */
export function parseUserAgent(ua: string): DeviceInfo {
  const v = (re: RegExp) => re.exec(ua)?.[1]?.split(".")[0];
  let browser = "Unknown";
  if (/Edg(?:e|A|iOS)?\//.test(ua)) browser = `Edge ${v(/Edg(?:e|A|iOS)?\/([\d.]+)/) ?? ""}`;
  else if (/OPR\/|Opera/.test(ua)) browser = `Opera ${v(/OPR\/([\d.]+)/) ?? ""}`;
  else if (/SamsungBrowser\//.test(ua)) browser = `Samsung Internet ${v(/SamsungBrowser\/([\d.]+)/) ?? ""}`;
  else if (/Firefox\/|FxiOS\//.test(ua)) browser = `Firefox ${v(/(?:Firefox|FxiOS)\/([\d.]+)/) ?? ""}`;
  else if (/Chrome\/|CriOS\//.test(ua)) browser = `Chrome ${v(/(?:Chrome|CriOS)\/([\d.]+)/) ?? ""}`;
  else if (/Safari\//.test(ua)) browser = `Safari ${v(/Version\/([\d.]+)/) ?? ""}`;
  else if (/bot|crawl|spider|curl|wget/i.test(ua)) browser = "Bot/CLI";

  let os = "Unknown";
  if (/Windows NT/.test(ua)) os = "Windows";
  else if (/Android/.test(ua)) os = `Android ${v(/Android ([\d.]+)/) ?? ""}`;
  else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${(/OS (\d+)[_\d]*/.exec(ua)?.[1]) ?? ""}`;
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/CrOS/.test(ua)) os = "ChromeOS";
  else if (/Linux/.test(ua)) os = "Linux";

  let device_type: DeviceInfo["device_type"] = "desktop";
  if (/iPad|Tablet/.test(ua) || (/Android/.test(ua) && !/Mobile/.test(ua))) device_type = "tablet";
  else if (/Mobi|iPhone|iPod|Android/.test(ua)) device_type = "mobile";
  else if (browser === "Unknown" && os === "Unknown") device_type = "other";

  return { browser: browser.trim(), os: os.trim(), device_type };
}

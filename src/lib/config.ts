// Instance configuration. Each city deployment sets these as Amplify environment variables.
export const site = {
  name: process.env.SITE_NAME ?? "DC Tech Events",
  city: process.env.SITE_CITY ?? "Washington, DC",
  timezone: process.env.SITE_TIMEZONE ?? "America/New_York",
  demo: (process.env.DEMO_MODE ?? "true") !== "false",
  url: process.env.SITE_URL ?? "https://dc.localtech.events",
};

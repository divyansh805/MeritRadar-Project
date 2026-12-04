export interface ContactConfig {
  email: string;
  isConfigured: boolean;
  label: string;
  mailtoHref: string;
  /** Reserved for future form/Google Sheets integration; intentionally disabled. */
  integrations: {
    googleSheetsSyncEnabled: false;
  };
}

export const PLACEHOLDER_CONTACT_EMAIL = "contact@meritradar.example";

export function getContactConfig(): ContactConfig {
  const env = import.meta.env as Record<string, string | undefined>;
  const rawEmail = env.VITE_CONTACT_EMAIL?.trim();

  const isConfigured = Boolean(
    rawEmail &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) &&
      !rawEmail.includes("YOUR_") &&
      !rawEmail.includes("PLACEHOLDER")
  );

  const email = isConfigured ? rawEmail! : PLACEHOLDER_CONTACT_EMAIL;

  return {
    email,
    isConfigured,
    label: "Email Us",
    mailtoHref: `mailto:${email}`,
    integrations: {
      googleSheetsSyncEnabled: false
    }
  };
}

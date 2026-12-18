export type Purpose = "preferences" | "analytics" | "marketing";
export const purposes: Purpose[] = ["preferences", "analytics", "marketing"];
export const consentRetentionMonths = 12;
const maxAge = consentRetentionMonths * 30 * 24 * 60 * 60 * 1000;
export type Choices = Record<Purpose, boolean>;
export type OptionalService = {
  id: string;
  purpose: Purpose;
  version: number;
  google?: boolean;
  start: () => void;
  stop: () => void;
};
// Optional integrations must be explicitly installed as template code with a start and stop handler.
export const optionalServices: readonly OptionalService[] = [];
export const rejected: Choices = {preferences:false,analytics:false,marketing:false};
export const accepted: Choices = {preferences:true,analytics:true,marketing:true};
export function consentVersion(services: readonly OptionalService[]) {
  return JSON.stringify(services.map(({id,purpose,version})=>[id,purpose,version]).sort());
}
export function readConsent(storage: Storage, key: string, version: string, now: number): Choices | null {
  try {
    const value = JSON.parse(storage.getItem(key) || "null");
    if (value?.version === version && Number.isFinite(value.at) &&
        value.at <= now && now - value.at < maxAge &&
        purposes.every((p)=>typeof value.choices?.[p] === "boolean")) return value.choices;
  } catch { /* Fail closed when storage is disabled or invalid. */ }
  return null;
}
export function writeConsent(storage: Storage, key: string, version: string, choices: Choices, now: number) {
  try { storage.setItem(key,JSON.stringify({version,choices,at:now})); } catch { /* Current document can still apply the choice. */ }
}
export function googleSignals(choices: Choices) {
  const grant=(value:boolean)=>value ? "granted" : "denied";
  return {
    analytics_storage:grant(choices.analytics),
    functionality_storage:grant(choices.preferences),
    ad_storage:grant(choices.marketing),
    ad_user_data:grant(choices.marketing),
    ad_personalization:grant(choices.marketing),
  };
}

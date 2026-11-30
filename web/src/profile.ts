/**
 * The user's restrictions. Stored only in this browser (see storage.ts).
 * This replaces SwiftData from the iOS design: same idea, health data stays on the device.
 */
import { HALAL_AGENCIES, KOSHER_AGENCIES } from "./reference";
import { readJson, removeKey, writeJson, type KeyValueStore } from "./storage";

export interface SchemePreference {
  on: boolean;
  /** Agency ids the user trusts, e.g. ["ou", "star-k"]. */
  accepted: string[];
}

export interface Profile {
  version: 1;
  /** What to call the user ("Hello, Sam"). Optional, and like the rest it stays in this browser. */
  name: string;
  /** Category ids to avoid, e.g. ["dairy", "gluten"]. */
  avoid: string[];
  kosher: SchemePreference;
  halal: SchemePreference;
  /** What "may contain" and doubtful items mean for this user. */
  doubtfulPolicy: "caution" | "avoid";
}

export const DEFAULT_PROFILE: Profile = {
  version: 1,
  name: "",
  avoid: [],
  kosher: { on: false, accepted: KOSHER_AGENCIES.map((a) => a.id) },
  halal: { on: false, accepted: HALAL_AGENCIES.map((a) => a.id) },
  doubtfulPolicy: "caution",
};

const KEY = "sift.profile.v1";

/** The certifiers the first version of the app listed. A user who kept all of them gets the newer ones too. */
const FIRST_KOSHER_AGENCIES = ["ou", "ok", "star-k", "kof-k", "crc"];

export function loadProfile(store?: KeyValueStore | null): Profile {
  const saved = readJson<Partial<Profile> | null>(KEY, null, store ?? undefined);
  if (!saved || saved.version !== 1) return structuredClone(DEFAULT_PROFILE);
  // Fill in anything a newer version of the app added.
  const kosher = { ...DEFAULT_PROFILE.kosher, ...saved.kosher };
  if (FIRST_KOSHER_AGENCIES.every((id) => kosher.accepted.includes(id))) {
    kosher.accepted = [...new Set([...kosher.accepted, ...DEFAULT_PROFILE.kosher.accepted])];
  }
  return {
    ...structuredClone(DEFAULT_PROFILE),
    ...saved,
    kosher,
    halal: { ...DEFAULT_PROFILE.halal, ...saved.halal },
  };
}

export function saveProfile(profile: Profile, store?: KeyValueStore | null): boolean {
  return writeJson(KEY, profile, store ?? undefined);
}

export function eraseProfile(store?: KeyValueStore | null): void {
  removeKey(KEY, store ?? undefined);
}

export const MAX_NAME_LENGTH = 40;

/** The greeting for the scan and profile screens, or null when no name is set. */
export function greeting(p: Profile): string | null {
  const name = (p.name ?? "").trim().slice(0, MAX_NAME_LENGTH);
  return name ? `Hello, ${name}` : null;
}

export function hasRestrictions(p: Profile): boolean {
  return p.avoid.length > 0 || p.kosher.on || p.halal.on;
}

export function toggle(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
}

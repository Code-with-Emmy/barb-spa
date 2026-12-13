export type PilotFeatureFlags = {
  discoveryEnabled: boolean;
  bookingEnabled: boolean;
  paymentsEnabled: boolean;
  atHomeEnabled: boolean;
  pilotAllowedAreas: string[] | null;
};

function parseBoolEnv(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  const normalized = value.trim().toLowerCase();
  if (normalized === 'false' || normalized === '0' || normalized === 'off') {
    return false;
  }
  if (normalized === 'true' || normalized === '1' || normalized === 'on') {
    return true;
  }
  return defaultValue;
}

export function getPilotFeatureFlags(): PilotFeatureFlags {
  const areasRaw = process.env.PILOT_ALLOWED_AREAS?.trim();
  const pilotAllowedAreas = areasRaw
    ? areasRaw
        .split(',')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean)
    : null;

  return {
    discoveryEnabled: parseBoolEnv(process.env.NEXT_PUBLIC_FF_DISCOVERY, true),
    bookingEnabled: parseBoolEnv(process.env.NEXT_PUBLIC_FF_BOOKING, true),
    paymentsEnabled: parseBoolEnv(process.env.NEXT_PUBLIC_FF_PAYMENTS, true),
    atHomeEnabled: parseBoolEnv(process.env.NEXT_PUBLIC_FF_AT_HOME, true),
    pilotAllowedAreas:
      pilotAllowedAreas && pilotAllowedAreas.length > 0
        ? pilotAllowedAreas
        : null,
  };
}

export function isAreaEnabledForPilot(areaSlug: string): boolean {
  const { pilotAllowedAreas } = getPilotFeatureFlags();
  if (!pilotAllowedAreas) return true;
  return pilotAllowedAreas.includes(areaSlug.trim().toLowerCase());
}

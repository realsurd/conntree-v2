"use client";

import { useMemo } from "react";
import type { IProfileAnalytics } from "@/interface/profile.interface";
import { developmentAnalytics } from "@/lib/data/analytics";
import { useProfile, type ProfileStatus } from "@/hooks/use-profile";

export interface ProfileAnalyticsData {
  status: ProfileStatus;
  /** null when the figures are not available for this profile. */
  analytics: IProfileAnalytics | null;
}

/**
 * Figures for the Analytics tab. ConnTree has no analytics endpoint yet, so a
 * profile served by the API gets null and the tab shows its unavailable
 * states; the development profile gets the fixture that matches it.
 *
 * Integration point: load the figures with useClient() here (and return
 * "loading" / "error" while that happens). Nothing else needs to change.
 */
export const useProfileAnalytics = (): ProfileAnalyticsData => {
  const { status, source } = useProfile();

  return useMemo(
    () => ({
      status,
      analytics:
        status === "ready" && source === "fixture"
          ? developmentAnalytics
          : null,
    }),
    [status, source],
  );
};

"use client";

import { useEffect, useState } from "react";
import {
  ATTRIBUTION_UPDATED_EVENT,
  captureAttributionFromLocation,
  readStoredAttribution,
  readStoredReferralPath,
  resolveReferralLaneTarget,
  type ReferralLaneTarget,
} from "@/lib/pay/attribution";
import type { PayAttribution } from "@/lib/pay/config";

export function useReferralLane(pathname?: string | null): ReferralLaneTarget {
  const [storedLane, setStoredLane] = useState<{
    attribution: PayAttribution;
    referralPath?: string;
  }>({ attribution: {} });

  useEffect(() => {
    setStoredLane({
      attribution: captureAttributionFromLocation(),
      referralPath: readStoredReferralPath(),
    });
    const syncFromStorage = () => {
      setStoredLane({
        attribution: readStoredAttribution(),
        referralPath: readStoredReferralPath(),
      });
    };
    window.addEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
    return () =>
      window.removeEventListener(ATTRIBUTION_UPDATED_EVENT, syncFromStorage);
  }, [pathname]);

  return resolveReferralLaneTarget(pathname, storedLane);
}

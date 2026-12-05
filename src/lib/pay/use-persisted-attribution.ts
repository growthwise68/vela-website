"use client";

import { useEffect, useMemo, useState } from "react";
import {
  hasAttribution,
  pickAttributionFromSearchParams,
  readStoredAttribution,
  writeStoredAttribution,
} from "./attribution";
import { type PayAttribution } from "./config";

/**
 * Resolves attribution from URL search params, persisting new tags to
 * sessionStorage and falling back to stored tags when the URL has none.
 */
export function usePersistedAttribution(
  searchParams: URLSearchParams | Record<string, string | string[] | undefined>
): PayAttribution {
  const urlAttribution = useMemo(
    () => pickAttributionFromSearchParams(searchParams),
    [searchParams]
  );
  const [storedAttribution, setStoredAttribution] = useState<PayAttribution>({});

  useEffect(() => {
    if (hasAttribution(urlAttribution)) {
      writeStoredAttribution(urlAttribution);
      setStoredAttribution({});
    } else {
      setStoredAttribution(readStoredAttribution());
    }
  }, [urlAttribution]);

  return useMemo(
    () => (hasAttribution(urlAttribution) ? urlAttribution : storedAttribution),
    [urlAttribution, storedAttribution]
  );
}

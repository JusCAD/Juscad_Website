"use client";

import { useSyncExternalStore } from "react";

/**
 * A timestamp in the reader's own time zone, without a hydration mismatch.
 *
 * The server does not know the reader's time zone, so the server render and the hydrating client both show the time in
 * UTC (labelled). Right after hydration, React re-renders with the client snapshot and the reader sees their local time.
 * `useSyncExternalStore` is React's supported way to let the server and client differ.
 */
const noSubscription = () => () => {};
const onClient = () => true;
const onServer = () => false;

const FORMAT: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" };

export function LocalTime({ iso, empty = "Never" }: { iso: string | null; empty?: string }) {
  const hydrated = useSyncExternalStore(noSubscription, onClient, onServer);
  if (!iso) return <>{empty}</>;
  const date = new Date(iso);
  const text = hydrated
    ? new Intl.DateTimeFormat("en-IN", FORMAT).format(date)
    : `${new Intl.DateTimeFormat("en-IN", { ...FORMAT, timeZone: "UTC" }).format(date)} UTC`;
  return <time dateTime={iso}>{text}</time>;
}

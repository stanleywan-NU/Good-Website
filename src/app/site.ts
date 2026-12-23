"use client";

import { createContext, useContext } from "react";

// What every page of the notebook can ask of the site.
export type Site = {
  isDark: boolean;
  fg: string;
  border: string;
  // Turn to another page. Going to the page you're on scrolls back to its top.
  go: (href: string) => void;
  // Open out a crumpled ball, sitting at `from`, into the page it holds.
  openFrom: (href: string, from: DOMRect) => void;
};

export const SiteContext = createContext<Site | null>(null);

export function useSite(): Site {
  const site = useContext(SiteContext);
  if (!site) throw new Error("useSite must be used inside the notebook");
  return site;
}

import type { Metadata } from "next";
import AboutPage from "../AboutPage";
import { SITE_NAME } from "../projects";

export const metadata: Metadata = { title: `About — ${SITE_NAME}` };

export default function Page() {
  return <AboutPage />;
}

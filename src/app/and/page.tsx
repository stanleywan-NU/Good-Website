import type { Metadata } from "next";
import AndPage from "../AndPage";
import { SITE_NAME } from "../projects";

export const metadata: Metadata = { title: `And? — ${SITE_NAME}` };

export default function Page() {
  return <AndPage />;
}

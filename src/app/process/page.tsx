import type { Metadata } from "next";
import { ProcessView } from "@/views/ProcessView";

export const metadata: Metadata = { title: "Process", description: "How a project with me goes, from first call to handoff." };

export default function Process() {
  return <ProcessView />;
}

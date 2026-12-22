import type { Metadata } from "next";
import VisitorGuide from "@/components/VisitorGuide";

export const metadata: Metadata = { title: "처음 오시는 분" };

export default function WelcomePage() {
  return <VisitorGuide />;
}

import { notFound } from "next/navigation";
import { DYNAMIC_SECTION_SLUGS } from "@/config/navigation";
import { ModulePlaceholderPage } from "@/components/pages/ModulePlaceholderPage";
import type { NavSectionId } from "@/types";

export function generateStaticParams() {
  return DYNAMIC_SECTION_SLUGS.map((section) => ({ section }));
}

export default async function SectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;

  if (
    !DYNAMIC_SECTION_SLUGS.includes(
      section as (typeof DYNAMIC_SECTION_SLUGS)[number]
    )
  ) {
    notFound();
  }

  return <ModulePlaceholderPage section={section as NavSectionId} />;
}

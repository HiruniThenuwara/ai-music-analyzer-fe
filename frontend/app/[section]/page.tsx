import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { History, MessageSquare } from "lucide-react";
import { SystemView } from "@/components/system-view";
import { AnalysisView, ModelsView, TrainingView } from "@/components/classifier-view";
import { AssistantPreview } from "@/components/analysis-library";
import { AudioPageBanner, Card, EmptyState } from "@/components/workstation-ui";
import Link from "next/link";
import { sections } from "@/lib/sections";

type Props = { params: Promise<{ section: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return sections.filter(({ slug }) => slug && slug !== "datasets").map(({ slug }) => ({ section: slug }));
}

async function resolveSection(params: Props["params"]) {
  const { section } = await params;
  return sections.find(({ slug }) => slug === section) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { title } = await resolveSection(params);
  return { title };
}

export default async function SectionPage({ params }: Props) {
  const { title, description, slug, prerequisite } = await resolveSection(params);
  if (slug === "analysis") return <AnalysisView />;
  if (slug === "history") return <AudioPageBanner title={title} icon={<History size={24} />}
    description="Need to create" />;
  if (slug === "assistant") return <div className="system-stack">
    <AudioPageBanner title={title} icon={<MessageSquare size={24} />}
      description="Meet Melo. Preview a conversation about the instruments, timeline, and melody in your music." />
    <AssistantPreview />
  </div>;
  return (
    <>
      <h1>{title}</h1>
      <p className="intro">{description}</p>
      {slug === "settings" ? <SystemView settings />
        : slug === "training" ? <TrainingView />
        : slug === "models" ? <ModelsView />
        : slug === "experiments" ? <ModelsView experiments />
        : (
        <Card title={title + " prerequisites"}>
          <EmptyState title={title + " unavailable"}>{prerequisite}</EmptyState>
          <p><Link href="/settings">View system settings</Link></p>
        </Card>
      )}
    </>
  );
}

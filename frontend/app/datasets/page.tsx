import Link from "next/link";
import { DatasetJobs } from "@/components/dataset-jobs";
import { DatasetView } from "@/components/dataset-view";

export const metadata = { title: "Datasets" };

export default function DatasetsPage() {
  return <>
    <h1>Datasets</h1>
    <p className="intro">Import labeled audio and prepare it for training.</p>
    <div className="system-stack">
      <DatasetJobs />
      <div id="dataset-sources"><DatasetView /></div>
      <Link href="/datasets/explorer">Browse imported audio</Link>
    </div>
  </>;
}

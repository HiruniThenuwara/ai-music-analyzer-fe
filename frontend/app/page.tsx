import { SystemView } from "@/components/system-view";
import { RecentResearch } from "@/components/classifier-view";

export default function Dashboard() {
  return <>
    <h1>Dashboard</h1>
    <p className="intro">Monitor the local research workstation.</p>
    <div className="system-stack">
      <SystemView />
      <RecentResearch />
    </div>
  </>;
}

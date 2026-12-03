import Link from "next/link";
import { Activity, ArrowRight, AudioLines, Database, History } from "lucide-react";

const steps = [
  { href: "/datasets", label: "Prepare a dataset", text: "Import and prepare labeled audio.", icon: Database },
  { href: "/training", label: "Train a model", text: "Build an instrument model from your prepared dataset.", icon: Activity },
  { href: "/history", label: "View history", text: "Revisit your saved instrument detections and melody notes.", icon: History },
];

const waveform = [14, 22, 38, 29, 49, 71, 43, 67, 88, 57, 100, 74, 53, 80, 59, 41, 63, 37, 28, 36, 19, 12];

export default function Home() {
  return <div className="home">
    <section className="home-hero" aria-labelledby="home-title">
      <div className="home-hero-copy">
        <h1 id="home-title">What’s in your song?</h1>
        <p>Upload a song to see which instruments are playing, when they appear, and the notes in the dominant melody.</p>
        <Link href="/analysis" className="home-primary">
          <AudioLines size={19} aria-hidden="true" /> Analyze a song <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
      <div className="home-wave" aria-hidden="true">
        {waveform.map((height, index) => <span key={index} style={{ height: `${height}%`, animationDelay: `${index * -73}ms` }} />)}
      </div>
    </section>
    <ul className="workflow-list">
      {steps.map(({ href, label, text, icon: Icon }) => <li key={href}>
        <Link href={href} className="panel workflow-link">
          <span className="workflow-icon"><Icon size={22} aria-hidden="true" /></span>
          <span><strong>{label}</strong><span>{text}</span></span>
          <ArrowRight className="workflow-arrow" size={19} aria-hidden="true" />
        </Link>
      </li>)}
    </ul>
  </div>;
}

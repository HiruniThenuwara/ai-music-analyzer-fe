import Link from "next/link";
<<<<<<< HEAD
import { ArrowRight, AudioLines, History, MessageSquare } from "lucide-react";

const shortcuts = [
  { href: "/analysis", label: "Analyze", text: "Upload audio to explore its instruments and melody.", icon: AudioLines },
  { href: "/history", label: "History", text: "Revisit your saved instrument detections and melody notes.", icon: History },
  { href: "/assistant", label: "AI Assistant", text: "Preview a conversation about your music analysis.", icon: MessageSquare },
=======
import { Activity, ArrowRight, AudioLines, Database, History } from "lucide-react";

const steps = [
  { href: "/datasets", label: "Prepare a dataset", text: "Import and prepare labeled audio.", icon: Database },
  { href: "/training", label: "Train a model", text: "Build an instrument model from your prepared dataset.", icon: Activity },
  { href: "/history", label: "View history", text: "Revisit your saved instrument detections and melody notes.", icon: History },
>>>>>>> origin/dev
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
<<<<<<< HEAD
      {shortcuts.map(({ href, label, text, icon: Icon }) => <li key={href}>
=======
      {steps.map(({ href, label, text, icon: Icon }) => <li key={href}>
>>>>>>> origin/dev
        <Link href={href} className="panel workflow-link">
          <span className="workflow-icon"><Icon size={22} aria-hidden="true" /></span>
          <span><strong>{label}</strong><span>{text}</span></span>
          <ArrowRight className="workflow-arrow" size={19} aria-hidden="true" />
        </Link>
      </li>)}
    </ul>
  </div>;
}

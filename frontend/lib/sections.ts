import {
  Activity, AudioLines, Database, FlaskConical, LayoutDashboard,
  History, ListMusic, MessageSquare, Mic, Network, Settings,
} from "lucide-react";

export const sections = [
  { slug: "", title: "Home", icon: LayoutDashboard, group: "Workspace", description: "", prerequisite: "" },
  { slug: "datasets", title: "Datasets", icon: Database, group: "Research", description: "Configure local audio and annotation sources for research.", prerequisite: "Dataset listing and ingestion APIs must be implemented. Audio ingestion also requires a working decoder." },
  { slug: "training", title: "Training", icon: Activity, group: "Research", description: "Train an instrument classifier from prepared audio segments.", prerequisite: "" },
  { slug: "models", title: "Models", icon: Network, group: "Research", description: "Browse trained instrument models and the labels each supports.", prerequisite: "" },
  { slug: "experiments", title: "Experiments", icon: FlaskConical, group: "Research", description: "Review validation and test scores across training runs.", prerequisite: "" },
  { slug: "analysis", title: "Analysis", icon: AudioLines, group: "Audio", description: "Estimate which instruments are present in a local audio clip.", prerequisite: "" },
  { slug: "history", title: "History", icon: History, group: "Audio", description: "Review your saved song analyses.", prerequisite: "" },
  { slug: "songs", title: "Songs", icon: ListMusic, group: "Audio", description: "Browse the local song catalog and analysis results.", prerequisite: "The song library requires the song catalog API and local audio records." },
  { slug: "transcription", title: "Transcription", icon: Mic, group: "Audio", description: "Review dominant-pitch and music-feature estimates.", prerequisite: "Dominant-pitch estimation requires decodable audio and a transcription API." },
<<<<<<< HEAD
  { slug: "assistant", title: "AI Assistant", icon: MessageSquare, group: "Tools", description: "Preview a conversation about your music analysis.", prerequisite: "" },
=======
  { slug: "assistant", title: "AI Assistant", icon: MessageSquare, group: "Tools", description: "Get a plain-language explanation of a saved analysis.", prerequisite: "" },
>>>>>>> origin/dev
  { slug: "settings", title: "Settings", icon: Settings, group: "Tools", description: "Inspect local workstation service availability.", prerequisite: "" },
] as const;


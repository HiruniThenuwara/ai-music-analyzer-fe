import { useId, type ReactNode } from "react";

<<<<<<< HEAD
const waveform = [12, 22, 35, 18, 45, 67, 38, 79, 100, 55, 83, 65, 34, 61, 46, 24, 39, 20, 13];

export function AudioPageBanner({ title, description, icon }: { title: string; description: string; icon: ReactNode }) {
  return <header className="analysis-hero">
    <div>
      <span className="analysis-hero-icon" aria-hidden="true">{icon}</span>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    <div className="analysis-wave" aria-hidden="true">
      {waveform.map((height, index) => <span key={index} style={{ height: `${height}%` }} />)}
    </div>
  </header>;
}

=======
>>>>>>> origin/dev
export function Card({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return <section className="panel" aria-labelledby={id}><h2 id={id}>{title}</h2>{children}</section>;
}

export function Alert({ title, children, error = false }: { title: string; children: ReactNode; error?: boolean }) {
  return <div className={error ? "alert alert-error" : "alert"} role={error ? "alert" : undefined}>
    <strong>{title}</strong>{children}
  </div>;
}

export function EmptyState({ title, children }: { title: string; children: ReactNode }) {
  return <div className="empty-state"><strong>{title}</strong><p>{children}</p></div>;
}

export function SearchField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return <label className="field">{label}
    <input type="search" value={value} onChange={(event) => onChange(event.currentTarget.value)} />
  </label>;
}

export function DataTable({ caption, headers, rows }: {
  caption: string;
  headers: readonly string[];
  rows: readonly { key: string; cells: readonly ReactNode[] }[];
}) {
  return <div className="table-scroll"><table>
    <caption>{caption}</caption>
    <thead><tr>{headers.map((heading) => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
    <tbody>{rows.map(({ key, cells }) => <tr key={key}>
      {cells.map((cell, index) => index === 0
        ? <th key={index} scope="row">{cell}</th>
        : <td key={index}>{cell}</td>)}
    </tr>)}</tbody>
  </table></div>;
}

import { LayoutSketch } from './LayoutSketch';
import type { LayoutDiagramGridProps } from './types';

/** The four navigation layouts side by side, each with a sketch, its keys and a short explanation. */
export function LayoutDiagramGrid({ label, diagrams }: LayoutDiagramGridProps) {
  return (
    <ul className='doc-layouts' aria-label={label}>
      {diagrams.map(({ kind, title, keys, description }) => (
        <li key={kind} className='doc-layout'>
          <LayoutSketch kind={kind} />
          <span className='doc-layout__title'>{title}</span>
          <span className='doc-layout__keys'>{keys}</span>
          <span className='doc-layout__description'>{description}</span>
        </li>
      ))}
    </ul>
  );
}

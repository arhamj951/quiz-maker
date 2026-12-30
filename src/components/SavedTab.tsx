import { useRef } from 'react';
import type { Quiz } from '../lib/doc';

interface Props { library: Quiz[]; openId: string | undefined; onOpen: (quiz: Quiz) => void; onDelete: (quiz: Quiz) => void; onFile: (file: File) => void }

export function SavedTab({ library, openId, onOpen, onDelete, onFile }: Props) {
  const file = useRef<HTMLInputElement>(null);
  const openFile = useRef<HTMLButtonElement>(null);
  return (
    <div>
      <p>Quizzes you make, edit, open or finish are saved in this browser.</p>
      <button ref={openFile} className="btn" onClick={() => file.current?.click()}>Open a quiz file</button>
      <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => {
        const chosen = e.target.files?.[0];
        if (chosen) onFile(chosen);
        e.target.value = '';
      }} />
      {library.length === 0 && <p className="empty">Nothing saved yet. Finish a quiz and it will show up here with your score.</p>}
      <ul className="rows saved">
        {library.map((q) => (
          <li key={q.id}>
            <div className="row-head"><p><strong>{q.title || 'Untitled quiz'}</strong></p>{q.id === openId && <span className="badge">Open now</span>}</div>
            <p className="faint">{q.questions.length} {q.questions.length === 1 ? 'question' : 'questions'}, {q.best ? `best score ${q.best.right} of ${q.best.total}` : 'not finished yet'}</p>
            <div className="row tools">
              <button className="btn" aria-label={`Open ${q.title}`} onClick={() => onOpen(q)}>Open</button>
              <button className="btn quiet danger" aria-label={`Delete ${q.title}`} onClick={() => { openFile.current?.focus(); onDelete(q); }}>Delete</button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import type { Quiz } from '../lib/doc';
import { fileName, toCsv, toJson, toMarkdown } from '../lib/files';
import { LONG_LINK, toHash } from '../lib/share';

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function ShareTab({ quiz }: { quiz: Quiz | null }) {
  // undefined while it is being built, null when the quiz is too big for a link.
  const [link, setLink] = useState<string | null | undefined>();
  const [copied, setCopied] = useState('');
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    setLink(undefined); setCopied('');
    if (quiz?.questions.length) {
      toHash(quiz).catch(() => null).then((hash) => { if (live) setLink(hash && window.location.href.split('#')[0] + hash); });
    }
    return () => { live = false; };
  }, [quiz]);

  if (!quiz?.questions.length) return <p className="empty">There is nothing to share yet. Make or open a quiz with at least one question first.</p>;

  async function copy() {
    try { await navigator.clipboard.writeText(link!); setCopied('Link copied.'); }
    catch { input.current?.select(); setCopied("The browser didn't allow copying. The link is selected, so copy it from there."); }
  }

  return (
    <div className="share">
      <h3>Share a link</h3>
      {link === null
        ? <p>This quiz is too long to fit in a link. Download the quiz file and send that instead.</p>
        : (
          <>
            <p>The article and questions are packed into the link itself. Nothing is uploaded, and anyone with the link can read them.</p>
            <div className="copy">
              <input ref={input} readOnly aria-label="Quiz link" value={link ?? 'Making the link…'} onFocus={(e) => e.target.select()} />
              <button className="btn main" disabled={!link} onClick={copy}>Copy link</button>
            </div>
            <p className="faint" role="status">{copied}</p>
            {link && link.length > LONG_LINK && <p className="faint">This link is {link.length.toLocaleString()} characters long. Some chat apps cut long links short, so the quiz file may be safer.</p>}
          </>
        )}
      <h3>Download</h3>
      <ul className="downloads">
        <li><p>Quiz file, to open again in this app</p><button className="btn" onClick={() => download(fileName(quiz.title, 'json'), toJson(quiz), 'application/json')}>Download JSON</button></li>
        <li><p>Document, with the answers at the end</p><button className="btn" onClick={() => download(fileName(quiz.title, 'md'), toMarkdown(quiz), 'text/markdown')}>Download Markdown</button></li>
        <li><p>Spreadsheet, one question per row</p><button className="btn" onClick={() => download(fileName(quiz.title, 'csv'), `\uFEFF${toCsv(quiz)}`, 'text/csv')}>Download CSV</button></li>
      </ul>
      <p className="faint">To open a quiz file, go to Saved.</p>
    </div>
  );
}

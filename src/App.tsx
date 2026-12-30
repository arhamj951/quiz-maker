import { useCallback, useEffect, useRef, useState } from 'react';
import { makeQuiz } from './ai';
import { ArticlePanel } from './components/ArticlePanel';
import { EditTab } from './components/EditTab';
import { SavedTab } from './components/SavedTab';
import { ShareTab } from './components/ShareTab';
import { Tabs, type Tab } from './components/Tabs';
import { TakeTab } from './components/TakeTab';
import { Toast } from './components/Toast';
import { Waiting } from './components/Waiting';
import { betterScore, editQuiz, findSame, isSample, newQuiz, upsert, type Quiz } from './lib/doc';
import { fromJson } from './lib/files';
import type { Level, QuizResult } from './lib/quiz';
import { advance, answer, currentQuestion, retryMissed, scoreRun, startRun } from './lib/run';
import { fromHash, isShareHash } from './lib/share';
import { DESK_KEY, LIBRARY_KEY, load, readDesk, readLibrary, save, type Desk } from './lib/store';
import { SAMPLES } from './samples';

const REPO = 'https://github.com/arhamj951/quiz-maker';
interface Snapshot { desk: Desk; library: Quiz[]; opened: number }
interface Note { text: string; undo?: Snapshot }

const firstDesk = (): Desk => readDesk(load(DESK_KEY)) ?? { quiz: SAMPLES[0]!.quiz, draft: null };

export function App() {
  const [desk, setDesk] = useState(firstDesk);
  const [library, setLibrary] = useState(() => readLibrary(load(LIBRARY_KEY)));
  const [run, setRun] = useState(() => startRun(desk.quiz?.questions ?? []));
  const [tab, setTab] = useState<Tab>('take');
  const [quote, setQuote] = useState<string | null>(null);
  // Goes up each time the user asks to see a quote, so asking twice scrolls back to it.
  const [jump, setJump] = useState(0);
  const [hideArticle, setHideArticle] = useState(false);
  const [dropped, setDropped] = useState<QuizResult['dropped']>([]);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<Note | null>(null);
  const [saving, setSaving] = useState(true);
  // Changes whenever a different quiz is opened, so half-finished edits never leak into it.
  const [opened, setOpened] = useState(0);
  const abort = useRef<AbortController | null>(null);
  // Set before a step the user asked for, so the next question takes focus. Never set on page load.
  const wantFocus = useRef(false);
  const alertBox = useRef<HTMLDivElement>(null);

  const { quiz, draft } = desk;
  const question = quiz ? currentQuestion(run, quiz.questions) : undefined;
  const pick = question ? run.picks[question.id] : undefined;

  useEffect(() => { setSaving(save(LIBRARY_KEY, library)); }, [library]);
  useEffect(() => { save(DESK_KEY, desk); }, [desk]);
  useEffect(() => {
    // Another tab changed the saved quizzes.
    const sync = (e: StorageEvent) => { if (e.key === LIBRARY_KEY) { setLibrary(readLibrary(e.newValue)); setNote(null); } };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  // The message sits at the top of the page, which may be scrolled away on a phone.
  useEffect(() => { if (error) alertBox.current?.scrollIntoView({ block: 'nearest' }); }, [error]);

  const stop = () => { abort.current?.abort(); abort.current = null; setMaking(false); };

  function open(next: Desk, options: { note?: Note | null; dropped?: QuizResult['dropped'] } = {}) {
    stop();
    setDesk(next);
    setRun(startRun(next.quiz?.questions ?? []));
    setDropped(options.dropped ?? []);
    setNote(options.note ?? null);
    setQuote(null); setError(null); setTab('take');
    setOpened((n) => n + 1);
  }

  const keep = (q: Quiz) => setLibrary((l) => upsert(l, q));

  /** Offer undo only when opening something else would throw away text that isn't saved anywhere. */
  const lostText = (): Note | null => {
    const edited = draft?.trim() && draft !== quiz?.source;
    const unsaved = quiz && !isSample(quiz.id) && quiz.source.trim() && !library.some((q) => q.id === quiz.id);
    return edited || unsaved ? { text: 'The article you were working on was closed.', undo: { desk, library, opened } } : null;
  };

  function undo({ desk: before, library: saved, opened: session }: Snapshot) {
    stop();
    setLibrary(saved); setNote(null);
    if (before !== desk) {
      if (before.quiz?.questions !== quiz?.questions) setRun(startRun(before.quiz?.questions ?? []));
      setDesk(before); setOpened(session); setQuote(null);
    }
    focusTab();
  }

  const focusTab = () => document.getElementById(`tab-${tab}`)?.focus();

  function openIncoming(incoming: Quiz, text: string) {
    const same = findSame([...library, ...SAMPLES.map((s) => s.quiz)], incoming);
    const next = same ?? incoming;
    open({ quiz: next, draft: null }, { note: { text, undo: { desk, library, opened } } });
    if (!isSample(next.id)) keep(next);
  }

  const incoming = useRef(openIncoming);
  useEffect(() => { incoming.current = openIncoming; });
  useEffect(() => {
    let live = true;
    const read = async () => {
      const { hash } = window.location;
      if (!isShareHash(hash)) return;
      const linked = await fromHash(hash).catch(() => null);
      if (!live || window.location.hash !== hash) return;
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      if (linked) incoming.current(linked, `Opened “${linked.title}” from the link.`);
      else setError("This quiz link is damaged or was cut short, so it couldn't be opened. Ask for the link again, or for the quiz file.");
    };
    void read();
    window.addEventListener('hashchange', read);
    return () => { live = false; window.removeEventListener('hashchange', read); };
  }, []);

  async function generate(count: number, level: Level) {
    const source = draft ?? quiz?.source ?? '';
    stop();
    const ctrl = new AbortController();
    abort.current = ctrl;
    let late = false;
    const timer = setTimeout(() => { late = true; ctrl.abort(); }, 60_000);
    setMaking(true); setError(null); setNote(null);
    try {
      const result = await makeQuiz(source, count, level, ctrl.signal);
      if (abort.current !== ctrl) return;
      if (!result.questions.length) {
        setError("None of the AI's questions passed the checks this time. Try again, or use a longer text.");
        return;
      }
      const made = newQuiz(source, result.questions);
      wantFocus.current = true;
      open({ quiz: made, draft: null }, { dropped: result.dropped });
      keep(made);
    } catch (e) {
      if (abort.current !== ctrl) return;
      console.warn('Quiz Maker: AI unavailable', e);
      setError(`${late ? 'The AI took too long to answer.' : "The AI didn't return a usable quiz."} Try again in a moment. The samples, your saved quizzes and the editor all work without it.`);
    } finally {
      clearTimeout(timer);
      if (abort.current === ctrl) { abort.current = null; setMaking(false); }
    }
  }

  const change = useCallback((patch: Partial<Pick<Quiz, 'title' | 'source' | 'questions'>>, text?: string) => {
    if (!quiz) return;
    const next = editQuiz(quiz, patch);
    setDesk({ quiz: next, draft: patch.source === undefined ? draft : null });
    keep(next);
    setNote(text ? { text, undo: { desk, library, opened } } : null);
    if (patch.questions) { setRun(startRun(next.questions)); setDropped([]); }
  }, [quiz, draft, desk, library, opened]);

  function next() {
    if (!quiz) return;
    const r = advance(run);
    wantFocus.current = true;
    setRun(r); setQuote(null);
    if (r.done && !r.retry) {
      const scored = { ...quiz, best: betterScore(quiz.best, scoreRun(r, quiz.questions)) };
      setDesk({ quiz: scored, draft });
      keep(scored); setNote(null);
    }
  }

  function restart(missedOnly: boolean) {
    if (!quiz) return;
    wantFocus.current = true;
    setRun(missedOnly ? retryMissed(run, quiz.questions) : startRun(quiz.questions));
    setQuote(null);
  }

  async function openFile(file: File) {
    try {
      if (file.size > 2_000_000) throw new Error('That file is too big to be a quiz file.');
      const { quiz: read, skipped } = fromJson(await file.text());
      setError(null);
      openIncoming(read, `Opened “${read.title}”.${skipped ? ` ${skipped} ${skipped === 1 ? 'question' : 'questions'} couldn't be read and ${skipped === 1 ? 'was' : 'were'} left out.` : ''}`);
    } catch (e) { setError(e instanceof Error ? e.message : "That file couldn't be opened."); }
  }

  const shownQuote = tab === 'take' && question ? (pick === undefined ? null : question.evidence) : quote;

  return (
    <div className="app">
      <header className="top">
        <div>
          <h1>Quiz Maker</h1>
          <p>Turn any article into a quiz where every answer is checked against a quote from the text.</p>
        </div>
        <nav aria-label="Links">
          <a href={REPO}>Code on GitHub</a>
          <a href="https://arhamj951.github.io/">By Arham Jamshaid</a>
        </nav>
      </header>

      {error && (
        <div className="error" role="alert" ref={alertBox}>
          <p>{error}</p>
          <button className="btn" onClick={() => setError(null)}>Dismiss</button>
        </div>
      )}
      {!saving && <p className="warning" role="status">This browser isn't letting the app save. Download any quiz you want to keep.</p>}

      <main className={`grid ${quiz && draft === null ? 'quiz-first' : ''}`}>
        <ArticlePanel
          session={opened} quiz={quiz} draft={draft} quote={shownQuote} jump={jump} making={making}
          hidden={hideArticle && tab === 'take' && !!question && pick === undefined}
          onSample={(q) => open({ quiz: library.find((l) => l.id === q.id) ?? q, draft: null }, { note: lostText() })}
          onBlank={() => open({ quiz: null, draft: '' }, { note: lostText() })}
          onDraft={(text) => { setDesk({ quiz, draft: text }); setNote(null); }}
          onCancel={() => { setDesk({ quiz, draft: null }); setNote(lostText()); }}
          onKeepQuestions={() => change({ source: draft ?? '' }, 'Article updated.')}
          onWriteOwn={() => { open({ quiz: newQuiz(draft ?? '', []), draft: null }); setTab('edit'); }}
          onGenerate={generate} onStop={stop}
        />

        <section className="panel quiz" aria-labelledby="quiz-h">
          <h2 id="quiz-h">{quiz ? quiz.title || 'Untitled quiz' : 'Quiz'}</h2>
          {making && <Waiting />}
          <div hidden={making}>
            <Tabs tab={tab} saved={library.length} onTab={(t) => { setTab(t); setQuote(null); }} />
            <div role="tabpanel" id="panel" aria-labelledby={`tab-${tab}`}>
              {tab === 'take' && (
                <TakeTab
                  quiz={quiz} run={run} dropped={dropped} active={!making} wantFocus={wantFocus}
                  hideArticle={hideArticle} onHideArticle={setHideArticle}
                  onPick={(o) => { setRun(answer(run, o)); setNote(null); }} onNext={next} onRestart={restart}
                  onShow={draft === null ? (q) => { setQuote(q); setJump(jump + 1); } : undefined} onEdit={() => setTab('edit')}
                />
              )}
              {/* Stays mounted so switching tabs doesn't lose a half-written question. */}
              <div hidden={tab !== 'edit'}>
                <EditTab key={`edit-${opened}`} quiz={quiz} onChange={change} onQuote={setQuote} />
              </div>
              {tab === 'share' && <ShareTab quiz={quiz} />}
              {tab === 'saved' && (
                <SavedTab
                  library={library} openId={quiz?.id}
                  onOpen={(q) => open({ quiz: q, draft: null }, { note: lostText() })}
                  onDelete={(q) => { setLibrary(library.filter((l) => l.id !== q.id)); setNote({ text: `Deleted “${q.title}”.`, undo: { desk, library, opened } }); }}
                  onFile={openFile}
                />
              )}
            </div>
          </div>
        </section>
      </main>

      <Toast
        text={note?.text}
        onUndo={note?.undo && (() => undo(note.undo!))}
        onDismiss={() => { setNote(null); focusTab(); }}
      />
    </div>
  );
}

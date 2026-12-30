import { useEffect, useState } from 'react';

export function Waiting() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="empty">
      <p role="status">Reading the article and writing questions. This usually takes about 20 seconds.</p>
      <p className="faint" aria-hidden="true">{seconds} {seconds === 1 ? 'second' : 'seconds'} so far</p>
    </div>
  );
}

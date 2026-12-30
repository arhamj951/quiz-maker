interface Props { text: string | undefined; onUndo: (() => void) | undefined; onDismiss: () => void }

export function Toast({ text, onUndo, onDismiss }: Props) {
  return (
    <div className="toast-area" role="status">
      {text && (
        <div className="toast" key={text}>
          <span>{text}</span>
          {onUndo && <button className="btn" onClick={onUndo}>Undo</button>}
          <button className="btn quiet" onClick={onDismiss}>Dismiss</button>
        </div>
      )}
    </div>
  );
}

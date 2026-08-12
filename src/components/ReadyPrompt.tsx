interface Props {
  content: string;
  onReady: (yes: boolean) => void;
}

export default function ReadyPrompt({ content, onReady }: Props) {
  return (
    <div className="ready-block">
      <p className="msg-text">{content}</p>
      <div className="ready-actions">
        <button type="button" className="ready-yes" onClick={() => onReady(true)}>
          Yes — set up campaign
        </button>
        <button type="button" className="ready-no" onClick={() => onReady(false)}>
          Not yet
        </button>
      </div>
    </div>
  );
}

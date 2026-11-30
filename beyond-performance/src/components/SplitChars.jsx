/** Splits a word into masked characters for staggered reveals. Screen readers get the whole word. */
export default function SplitChars({ text, className = '' }) {
  return (
    <span className={`split ${className}`} aria-label={text} role="text">
      {[...text].map((c, i) => (
        <span className="char" aria-hidden="true" key={i}>
          {c === ' ' ? ' ' : c}
        </span>
      ))}
    </span>
  );
}

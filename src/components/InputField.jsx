export default function InputField ({handleEntry, placeholder}) {
  // hints are stored as "clue | example sentence": show the example on its own line
  const text = placeholder ? "Clue: " + placeholder.replace(/\s*\|\s*/, "\n") : "Type your answer here…"
  return (
    <textarea onChange={handleEntry} placeholder={text}>
    </textarea>
  )
}

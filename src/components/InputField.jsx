export default function InputField ({handleEntry, placeholder, exampleHidden}) {
  // clue (hint) first, then the example sentence with the answer hidden on its own line
  const clue = placeholder ? "Clue: " + placeholder : ""
  const text = [clue, exampleHidden].filter(Boolean).join("\n") || "Type your answer here…"
  return (
    <textarea onChange={handleEntry} placeholder={text}>
    </textarea>
  )
}

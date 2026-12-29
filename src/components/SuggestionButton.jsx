import { useEffect, useRef, useState } from "react"
import { api } from "../api/api"
import "./creatingentries/style.css"

const origins = ["de", "en"]
const targets = ["en", "fr", "ru", "de"]

const nextTarget = (current, origin) => {
  const candidates = targets.filter(language => language !== origin)
  const index = candidates.indexOf(current)
  return candidates[(index + 1) % candidates.length]
}

// helper for the prompt and answer textareas: Ctrl/Cmd+Enter asks the SuggestionButton to search
export const suggestOnCtrlEnter = (requestSuggestions) => (event) => {
  if (event.key !== "Enter" || !(event.ctrlKey || event.metaKey)) return
  event.preventDefault()
  requestSuggestions()
}

// language state shared by the toggles next to the labels and the SuggestionButton
export const useLanguages = () => {
  const [origin, setOrigin] = useState("de")
  const [target, setTarget] = useState("en")

  const switchOrigin = () => {
    const newOrigin = origins.find(language => language !== origin)
    setOrigin(newOrigin)
    if (target === newOrigin) setTarget(nextTarget(target, newOrigin))
  }

  const switchTarget = () => setTarget(nextTarget(target, origin))

  return { origin, target, switchOrigin, switchTarget }
}

export function LanguageToggle ({ language, onSwitch, title }) {
  return <button type="button" className="langtoggle" onClick={onSwitch} title={title}>{language.toUpperCase()}</button>
}

export default function SuggestionButton ({ word, answer = "", origin, target, activeField = null, onPick, trigger = 0 }) {
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [reverse, setReverse] = useState(false)

  const clearResults = () => {
    setSuggestions([])
    setMessage("")
  }

  // old results belong to the previous language pair
  useEffect(() => {
    setSuggestions([])
    setMessage("")
  }, [origin, target])

  // reverse: look up the answer (target language) to suggest a prompt (origin language)
  const fetchSuggestions = async (isReverse = false) => {
    setLoading(true)
    clearResults()
    setReverse(isReverse)
    const response = await api.getTranslationSuggestions(isReverse
      ? { word: answer.trim(), from: target, to: origin }
      : { word: word.trim(), from: origin, to: target })
    setLoading(false)
    if (response instanceof Error) return setMessage(response.message || "Could not load suggestions")
    setSuggestions(response.translations || [])
  }

  // the field being typed in is the source, the other one gets filled; without focus the empty field is filled
  const hasPrompt = !!word.trim()
  const hasAnswer = !!answer.trim()
  let suggestsPrompt = activeField ? activeField === "answer" : (!hasPrompt && hasAnswer)
  if (suggestsPrompt && !hasAnswer && hasPrompt) suggestsPrompt = false
  if (!suggestsPrompt && !hasPrompt && hasAnswer) suggestsPrompt = true
  // a search always starts from de or en, so a prompt can only be suggested when the answer language is de or en
  const reverseSupported = origins.includes(target)
  const blockedReason =
    loading ? "A search is already running"
    : suggestsPrompt && !hasAnswer ? "Type an answer first"
    : suggestsPrompt && !reverseSupported ? "Prompts can only be suggested for answers in DE or EN"
    : !suggestsPrompt && !hasPrompt ? "Type a prompt first"
    : ""
  const canSuggest = !blockedReason
  // Ctrl/Cmd+click appends the pick as a new line instead of overwriting the field
  const pick = (field, value) => (event) => {
    const current = field === "prompt" ? word : answer
    const append = (event.ctrlKey || event.metaKey) && current.trim()
    onPick({ [field]: append ? current.replace(/\s+$/, "") + "\n" + value : value })
  }
  const suggest = () => { if (canSuggest) fetchSuggestions(suggestsPrompt) }

  // run a search whenever the parent bumps `trigger` (ignoring the initial render)
  const latestFetch = useRef(fetchSuggestions)
  latestFetch.current = suggest
  useEffect(() => {
    if (trigger > 0) latestFetch.current()
  }, [trigger])

  return (
    <div className="suggestions">
      <div className="buttoncontainer">
        <small className="suggestionhint">Tip: Ctrl+Enter in the prompt or answer also searches</small>
        <button type="button" className={canSuggest ? "blue" : "blue inactive"} onClick={suggest} aria-disabled={!canSuggest} title={blockedReason || undefined}>
          {loading ? "Loading…" : suggestsPrompt ? "← Suggest prompt" : "Suggest answer"}
        </button>
      </div>
      {message && <div>{message}</div>}
      {suggestions.length > 0 && (
        <div className="suggestionlist">
          <small className="suggestionhint">Tip: Ctrl+click a suggestion to add it as a new line</small>
          <div className="suggestionheader">
            <span>{origin.toUpperCase()}</span>
            <span>{target.toUpperCase()}</span>
          </div>
          {suggestions.map(({ source, target: translation }, index) => {
            // the response is in search direction: a reverse search starts from the answer language
            const prompt = reverse ? translation : source
            const answer = reverse ? source : translation
            return (
              <div className="suggestionrow" key={index}>
                <button type="button" onClick={pick("prompt", prompt)} title="Use as prompt (Ctrl+click adds it as a new line)">{prompt}</button>
                <button type="button" onClick={pick("answer", answer)} title="Use as answer (Ctrl+click adds it as a new line)">{answer}</button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from "react"
import Loading from "../loadingScreen/Loading"
import { useParams } from "react-router-dom"
import { api } from "../../api/api"
import SuggestionButton, { suggestOnCtrlEnter, useLanguages, LanguageToggle } from "../SuggestionButton"

export default function EditCard () {
  const [card, setCard] = useState(null)
  const [form, setForm] = useState(null)
  const languages = useLanguages()
  const [activeField, setActiveField] = useState(null)
  const [suggestTrigger, setSuggestTrigger] = useState(0)
  const [saveButtonText, setSaveButtonText] = useState("save")

  const switchAnswerAndPrompt = () => {
    const { answer, prompt } = form
    setForm({
      ...form,
      answer: prompt,
      prompt: answer
    })
  }

  const handleInput = (event) => {
    const { name, value } = event.target
    setForm({ ...form, [name]:value })
    setSaveButtonText("Save")
  }

  const { id } = useParams()
  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaveButtonText("Saving…")
    const response = await api.updateCard({ cardId: id,  ...form })
    if (response instanceof Error) return
    setSaveButtonText("Saved")
  }


  const init = () => {
    const get = async () => {
      const response = await api.getCard(id)
      if (response instanceof Error) return
      setCard(response.card)
      setForm(response.card)
    }
    get()
  }

  useEffect(init, [])

  if (!card) return (<Loading message={`Loading card ${id}`}/>)

  return(
    <>
      <h3>Edit Card {id}</h3>
      <form className="container" onSubmit={handleSubmit}>
        <div className="labelwithtoggle">
          <LanguageToggle language={languages.origin} onSwitch={languages.switchOrigin} title="Switch the language of the prompt" />
          <label>Prompt</label>
        </div>
        <textarea type="text" name="prompt" onFocus={() => setActiveField("prompt")} value={form.prompt} onChange={handleInput} onKeyDown={suggestOnCtrlEnter(() => setSuggestTrigger(n => n + 1))} required />

        <div className="labelwithtoggle">
          <LanguageToggle language={languages.target} onSwitch={languages.switchTarget} title="Switch the language of the answer" />
          <label>Answer</label>
        </div>
        <textarea type="text" name="answer" onFocus={() => setActiveField("answer")} value={form.answer} onChange={handleInput} onKeyDown={suggestOnCtrlEnter(() => setSuggestTrigger(n => n + 1))}  required />

        <label>Suggestions</label>
        <SuggestionButton activeField={activeField} origin={languages.origin} target={languages.target} word={form.prompt} answer={form.answer} onPickPrompt={(prompt) => { setForm({ ...form, prompt }); setSaveButtonText("Save") }} trigger={suggestTrigger} onPick={(answer) => { setForm({ ...form, answer }); setSaveButtonText("Save") }} />

        <label>Hint or context</label>
        <textarea type="text" name="hint" value={form.hint} onChange={handleInput} />
        <div>
        </div>
        <div className="buttoncontainer">
          <button className="blue" onClick={switchAnswerAndPrompt}>Switch answer and prompt</button>
          {!!form.categoryId && form.answer && form.prompt && <button value="Submit" className="green">{saveButtonText}</button>}
        </div>
      </form>
    </>
  )
}

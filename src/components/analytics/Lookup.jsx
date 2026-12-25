import { maxLevel } from "../../helpers/constants"
import { memo, useCallback, useDeferredValue, useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router"
import Searchbar from "./Searchbar"
import "../../list.css"
import Loading from "../loadingScreen/Loading"
import { api } from "../../api/api"

// Rows rendered per category before "Show more" is needed
const PAGE_SIZE = 100

const ListPair = memo(function ListPair ({card, onEdit, onDelete}) {
  const {prompt, answer, level, id} = card

  return (
    <div className={`list-entry reviewEntry`}>
      <p>{prompt}</p>
      <p>{answer}</p>
      <div className="buttoncontainer">
        <p className={level >= maxLevel ? "circlebutton green" : "circlebutton"}>{level}</p>
        <button className="circlebutton edit" onClick={() => onEdit(id)}>✎</button>
        <p className="circlebutton delete red" onClick={() => onDelete(id)}>␡</p>
      </div>
    </div>
  )
})

function CategorySection ({name, cards, onEdit, onDelete, query}) {
  const navigate = useNavigate()
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE)

  // Start from the first page again whenever the search changes
  useEffect(() => setVisibleCount(PAGE_SIZE), [query])

  const matches = useMemo(
    () => query ? cards.filter(card => card.haystack.includes(query)) : cards,
    [cards, query]
  )

  if (!cards.length) return (
    <section>
      <h2>{name}</h2>
      <div className="list">
        <div className="list-entry reviewEntry">
          <p>No entries yet</p>
          <p>… do you want to create some?</p>
          <button onClick={() => navigate("/new-entry")}>+ Add</button>
        </div>
      </div>
    </section>
  )

  // Counts and progress always refer to the whole category, not to the search result
  const donePercent = Number((cards.filter(card => card.level >= maxLevel).length) / cards.length * 100).toFixed(0)
  const visible = matches.slice(0, visibleCount)

  return (
    <section>
      <h2>{name} – {cards.length} {cards.length === 1 ? "card" : "cards"} – {donePercent}% done</h2>
      <div className="list">
        {visible.map(card => <ListPair key={card.id} card={card} onEdit={onEdit} onDelete={onDelete} />)}
        {query && !matches.length && (
          <div className="list-entry reviewEntry">
            <p>No matching cards</p>
          </div>
        )}
      </div>
      {matches.length > visible.length && (
        <button onClick={() => setVisibleCount(count => count + PAGE_SIZE)}>
          Show more ({matches.length - visible.length} left)
        </button>
      )}
    </section>
  )
}

const COLUMNS = ["category", "prompt", "answer", "level"]

const csvCell = (value) => {
  const text = String(value ?? "")
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
// Tabs and line breaks would break the row structure of a TSV
const tsvCell = (value) => String(value ?? "").replace(/\t/g, "    ").replace(/\r?\n/g, "\\n")

const FORMATS = {
  json: {
    mime: "application/json",
    serialize: (rows) => JSON.stringify(rows, null, 2),
  },
  csv: {
    mime: "text/csv",
    // BOM so Excel detects UTF-8
    serialize: (rows) => "\uFEFF" + [COLUMNS, ...rows.map(row => COLUMNS.map(col => row[col]))]
      .map(line => line.map(csvCell).join(",")).join("\r\n"),
  },
  tsv: {
    mime: "text/tab-separated-values",
    serialize: (rows) => [COLUMNS, ...rows.map(row => COLUMNS.map(col => row[col]))]
      .map(line => line.map(tsvCell).join("\t")).join("\n"),
  },
}

function DownloadSection ({categories}) {
  const [selected, setSelected] = useState("all")
  const [format, setFormat] = useState("csv")

  const handleDownload = () => {
    const chosen = selected === "all"
      ? categories
      : categories.filter(category => String(category.id ?? category.name) === selected)
    const rows = chosen.flatMap(category => category.cards.map(card => ({
      category: category.name,
      prompt: card.prompt,
      answer: card.answer,
      level: card.level,
    })))
    const {mime, serialize} = FORMATS[format]
    const url = URL.createObjectURL(new Blob([serialize(rows)], {type: `${mime};charset=utf-8`}))
    const link = document.createElement("a")
    link.href = url
    const baseName = selected === "all" ? "all-categories" : (chosen[0]?.name ?? "cards")
    const now = new Date()
    const pad = (n) => String(n).padStart(2, "0")
    const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
    link.download = `${date}_apprendio_${baseName.replace(/[^\w\-]+/g, "_")}.${format}`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <section>
      <label>Download cards: </label>
      <select value={selected} onChange={event => setSelected(event.target.value)} aria-label="Category">
        <option value="all">All categories</option>
        {categories.map(category => (
          <option key={category.id ?? category.name} value={String(category.id ?? category.name)}>{category.name}</option>
        ))}
      </select>
      <select value={format} onChange={event => setFormat(event.target.value)} aria-label="Format">
        <option value="csv">.csv</option>
        <option value="tsv">.tsv</option>
        <option value="json">.json</option>
      </select>
      <button onClick={handleDownload}>⬇ Download</button>
    </section>
  )
}

export default function Lookup() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)
  const [searchText, setSearchText] = useState("")
  // The input updates immediately, the list catches up without blocking typing
  const deferredSearchText = useDeferredValue(searchText)
  const query = deferredSearchText.trim().toLowerCase()

  const getCards = useCallback(() => {
    const get = async () => {
      const response = await api.getCategoriesWithCards()
      if (response instanceof Error) return
      // Precompute the lowercased search text once per load, not once per keystroke
      setData(response.categories.map(category => ({
        ...category,
        cards: category.cards.map(card => ({
          ...card,
          haystack: `${card.prompt}\n${card.answer}`.toLowerCase(),
        })),
      })))
    }
    get()
  }, [])
  useEffect(getCards, [getCards])

  const handleInput = (event) => setSearchText(event.target.value)
  const handleEdit = useCallback((id) => navigate(`/edit/${id}`), [navigate])
  const handleDelete = useCallback(async (id) => {
    const response = await api.deleteCard(id)
    if (response instanceof Error) return
    getCards()
  }, [getCards])

  if (!data) return <Loading message={"Loading cards…"} />

  return (
    <>
    <section>
      <Searchbar handleInput={handleInput}/>
    </section>
    <DownloadSection categories={data} />
    {data.map(category => <CategorySection key={category.id ?? category.name}
        name={category.name}
        cards={category.cards}
        onEdit={handleEdit}
        onDelete={handleDelete}
        query={query}
      />)}
    </>
  )
}

import { useEffect, useState } from "react"
import { makeHeaders } from "../../helpers/auth"
import Loading from "../loadingScreen/Loading"
import "./style.css"

const renderResult = ({ total, averageLevel, levels }) => (
  <div className="list center">
    <div className="list-header threeColumns">
      <p>Level</p>
      <p>Cards</p>
      <p>Percent</p>
    </div>
    {levels.map(({ level, count, percent }) => (
      <div key={level} className="list-entry threeColumns">
        <p><b>Level {level}</b></p>
        <p>{count}</p>
        <p>{percent.toFixed(0) + "%"}</p>
      </div>
    ))}
    <div className="list-header">
      <p>Total: {total !== 1 ? total + " cards" : total + " card"}</p>
      <p>Average Level: {averageLevel.toFixed(0)}</p>
    </div>
  </div>
)

export default function Analytics () {
  const [analytics, setAnalytics] = useState()

  const [failed, setFailed] = useState(false)

  const getData = () => {
    const get = async () => {
      setFailed(false)
      try {
        const options = {
          headers: makeHeaders()
        }
        const response = await fetch("/api/users/me/cards/analytics", options)
        if (response.status === 200) {
          const data = await response.json()
          setAnalytics(data.analytics)
        } else {
          setFailed(true)
        }
      } catch (error) {
        console.log(error, "something went wrong during request")
        setFailed(true)
      }
    }
    get()
  }

  useEffect(getData, [])

  if (failed) return (
    <div className="center">
      <p>Couldn&apos;t load your analytics.</p>
      <button onClick={getData}>Try again</button>
    </div>
  )

  if (!analytics) return <Loading message={"Loading cards…"}/>

  if (analytics.total === 0) return (
    <div className="center">
      You haven&apos;t created any cards yet.
    </div>
  )

  return renderResult(analytics)
}

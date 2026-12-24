import { useState } from 'react'
import Lesson from '../components/Lesson'
import { Metrics, Pick, Prose, Slide, TryIt } from '../components/LessonKit'
import { query } from '../sim/shell'
import type { Question } from '../components/Quiz'

const ID = 'data-storage'
const QUIZ: Question[] = [
  { text: 'You want last month’s hottest day from a million readings. What do you store them in?', opts: ['A text file', 'A database such as SQLite', 'Variables'], right: 1, why: 'A database finds and sums rows for you without loading everything into memory.' },
  { text: 'What does WHERE do in a query?', opts: ['Picks which rows to keep', 'Picks which columns to show', 'Says where the file is'], right: 0, why: 'SELECT chooses the columns, WHERE chooses the rows.' },
  { text: 'Why not write to an SD card every second?', opts: ['It’s too small', 'Each write wears it out a little', 'It’s against the rules'], right: 1, why: 'Flash memory survives a limited number of writes. Collect a few readings and save them together.' },
]

export default function DataStorage() {
  const [columns, setColumns] = useState('*')
  const [where, setWhere] = useState('')
  const [order, setOrder] = useState('')
  const [batch, setBatch] = useState(1)
  const [every, setEvery] = useState(5)
  const sql = `SELECT ${columns} FROM readings${where && ` WHERE ${where}`}${order && !columns.includes('(') ? ` ORDER BY ${order}` : ''}`
  const rows = query(sql).split('\n')
  const heads = columns === '*' ? ['time', 'temp', 'humidity'] : columns.split(', ')
  const writes = Math.round(86400 / (every * batch))
  const lost = every * batch / 60
  return <Lesson id={ID} goals={5} quiz={QUIZ} lead="A logger that forgets is only a thermometer. Choose where your readings go, and you can ask questions about them years later.">
    <Prose>
      <h2>A file or a database</h2>
      <p>A <strong>CSV file</strong> is a plain text table with commas. It’s easy to write and opens in any spreadsheet. It’s fine for one program and a few thousand rows.</p>
      <p>A <strong>database</strong> keeps the rows organised and answers questions about them. <strong>SQLite</strong> is a whole database in a single file, and Python already includes it. You ask questions in <strong>SQL</strong>:</p>
      <pre className="http">SELECT time, temp FROM readings WHERE temp &gt; 30 ORDER BY temp DESC</pre>
      <p>Read it as: show me these columns, from this table, for the rows where this is true, in this order.</p>
    </Prose>
    <TryIt lesson={ID} title="Ask the greenhouse" goals={[
      ['Show only the readings above 30 °C.', where === 'temp > 30' && !columns.includes('(')],
      ['Put the hottest reading at the top.', order === 'temp DESC' && !columns.includes('(')],
      ['Get the average temperature of the whole day as a single number.', columns === 'AVG(temp)' && !where],
    ]}>
      <div className="lab-controls">
        <Pick label="SELECT" value={columns} options={[['*', 'everything'], ['time, temp', 'time, temp'], ['MAX(temp)', 'MAX(temp)'], ['AVG(temp)', 'AVG(temp)'], ['COUNT(*)', 'COUNT(*)']]} onChange={setColumns} />
        <Pick label="WHERE" value={where} options={[['', 'all rows'], ['temp > 30', 'temp > 30'], ['humidity < 50', 'humidity < 50']]} onChange={setWhere} />
        <Pick label="ORDER BY" value={order} options={[['', 'as stored'], ['temp', 'temp'], ['temp DESC', 'temp DESC']]} onChange={setOrder} />
      </div>
      <pre className="http">{sql}</pre>
      <div className="table-scroll"><table className="truth-table"><thead><tr>{heads.map(h => <th key={h}>{h}</th>)}</tr></thead><tbody>{rows.map(r => <tr key={r}>{r.split('|').map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody></table></div>
    </TryIt>
    <Prose>
      <h2>Be kind to the SD card</h2>
      <p>A Pi stores everything on a memory card, and every write wears it slightly. Worse, a power cut in the middle of a write can damage the file. So save less often, in batches. The price is that a power cut loses whatever you hadn’t saved yet.</p>
    </Prose>
    <TryIt lesson={ID} first={3} title="Balance wear and risk" goals={[
      ['Save every reading as it arrives, and see how many writes that is.', batch === 1 && writes > 10000],
      ['Keep a reading at least every 10 seconds. Get below 300 writes a day without risking more than 10 minutes of data.', every <= 10 && writes < 300 && lost <= 10],
    ]}>
      <div className="lab-controls">
        <Slide label="Take a reading every" value={every} min={1} max={60} unit="s" onChange={setEvery} />
        <Slide label="Save together" value={batch} min={1} max={120} unit={batch === 1 ? 'reading' : 'readings'} onChange={setBatch} />
      </div>
      <Metrics items={[['Writes a day', writes.toLocaleString('en'), writes < 300 ? 'good' : writes > 5000 ? 'bad' : undefined], ['Lost in a power cut', lost < 1 ? `${Math.round(lost * 60)} s` : `${lost.toFixed(1)} min`, lost <= 10 ? 'good' : 'bad']]} />
    </TryIt>
    <Prose>
      <h2>In Python</h2>
      <pre className="http">{'import sqlite3\ndb = sqlite3.connect("data/readings.db")\ndb.execute("CREATE TABLE IF NOT EXISTS readings (time TEXT, temp REAL)")\ndb.execute("INSERT INTO readings VALUES (?, ?)", (now, temp))\ndb.commit()   # nothing is saved until this line'}</pre>
      <p>Always use <code className="code-inline">?</code> for values and never paste them into the text of the query. Otherwise someone who controls a value can slip in commands of their own.</p>
    </Prose>
  </Lesson>
}

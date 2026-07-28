import { useEffect, useRef, useState } from 'react'
import { COMMANDS, GREETING, SUGGESTIONS, ask, type Msg } from '../lib/mrcat'
import { ENDPOINTS } from '../lib/config'
import { Panel } from './Panel'

let seq = 0
const mkMsg = (from: Msg['from'], text: string): Msg => ({
  id: `m${seq++}`,
  from,
  text,
  ts: Date.now(),
})

const LABEL: Record<Msg['from'], string> = {
  cat: 'MR. CAT',
  user: 'YOU',
  sys: 'SYSTEM',
}

interface Props {
  tall?: boolean
  title?: string
  /** Extra opening line, used on the PRO desk. */
  intro?: string
}

export function MrCat({ tall, title = 'Mr. CAT — chief allocation officer', intro }: Props) {
  const [messages, setMessages] = useState<Msg[]>(() => [
    mkMsg('cat', GREETING),
    ...(intro ? [mkMsg('sys', intro)] : []),
  ])
  const [input, setInput] = useState('')
  const [thinking, setThinking] = useState(false)
  const [stream, setStream] = useState<string | null>(null)

  const logRef = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])

  // Keep the transcript pinned to the newest line.
  useEffect(() => {
    const el = logRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, stream, thinking])

  useEffect(
    () => () => {
      timers.current.forEach(window.clearTimeout)
      timers.current = []
    },
    [],
  )

  const type = (full: string) => {
    setThinking(false)
    let i = 0
    const step = () => {
      // Three characters a frame reads as typing without testing anyone's patience.
      i = Math.min(full.length, i + 3)
      setStream(full.slice(0, i))
      if (i < full.length) {
        timers.current.push(window.setTimeout(step, 12))
      } else {
        setStream(null)
        setMessages((m) => [...m, mkMsg('cat', full)])
      }
    }
    step()
  }

  const send = async (raw: string) => {
    const text = raw.trim()
    if (!text || thinking || stream !== null) return
    setInput('')

    const cmd = text.toLowerCase().split(/\s+/)[0]
    if (cmd in COMMANDS) {
      setMessages((m) => [...m, mkMsg('user', text)])
      if (cmd === '/clear') {
        setMessages([mkMsg('cat', GREETING)])
        return
      }
      const out = COMMANDS[cmd].run()
      setMessages((m) => [...m, mkMsg('sys', out)])
      return
    }

    const history = messages
    setMessages((m) => [...m, mkMsg('user', text)])
    setThinking(true)

    // A short pause before answering. He is a cat; he was not waiting for you.
    const delay = ENDPOINTS.mrcat ? 0 : 380 + Math.random() * 420
    const [reply] = await Promise.all([
      ask(text, history),
      new Promise((r) => timers.current.push(window.setTimeout(r, delay))),
    ])
    type(reply)
  }

  const busy = thinking || stream !== null

  return (
    <Panel
      title={title}
      accent="blue"
      meta={ENDPOINTS.mrcat ? 'LIVE' : 'ON-DESK'}
      flush
      className="chat"
    >
      <div className={`chat-log${tall ? ' tall' : ''}`} ref={logRef}>
        {messages.map((m) => (
          <div key={m.id} className={`msg ${m.from}`}>
            <span className="who">{LABEL[m.from]}</span>
            <span className="body">{m.text}</span>
          </div>
        ))}

        {stream !== null && (
          <div className="msg cat">
            <span className="who">MR. CAT</span>
            <span className="body">
              {stream}
              <span className="caret" />
            </span>
          </div>
        )}

        {thinking && (
          <div className="msg cat">
            <span className="who">MR. CAT</span>
            <span className="body thinking">
              considering<span className="caret" />
            </span>
          </div>
        )}
      </div>

      <div className="suggest">
        {SUGGESTIONS.map((s) => (
          <button key={s} className="chip" onClick={() => void send(s)} disabled={busy}>
            {s}
          </button>
        ))}
        <button className="chip" onClick={() => void send('/help')} disabled={busy}>
          /help
        </button>
      </div>

      <form
        className="chat-input"
        onSubmit={(e) => {
          e.preventDefault()
          void send(input)
        }}
      >
        <span className="prompt">&gt;</span>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={busy ? 'mr. cat is talking…' : 'ask mr. cat anything — or /help'}
          aria-label="Message Mr. CAT"
          autoComplete="off"
          spellCheck={false}
        />
        <button className="btn sm" type="submit" disabled={busy || !input.trim()}>
          Send
        </button>
      </form>
    </Panel>
  )
}

import { Link } from 'react-router-dom'
import { Countdown } from '../components/Countdown'
import { MrCat } from '../components/MrCat'
import { Panel, SectionHead } from '../components/Panel'
import { Reveal } from '../components/Reveal'
import { ReserveTiles, StatTiles } from '../components/StatTiles'
import { AirdropTable, ScanTable } from '../components/Tables'
import { LINKS, PROTOCOL, TOKEN } from '../lib/config'
import { fmtCompact, fmtInt } from '../lib/protocol'
import { useAirdrops, useNow, useScans, useStats } from '../lib/useProtocol'

export default function Terminal() {
  const scans = useScans(8)
  const drops = useAirdrops(8)
  const st = useStats()
  const now = useNow(5000)

  return (
    <div className="shell">
      {/* ---------------------------------------------------------- hero */}
      <section className="hero">
        <div className="hero-grid">
          <div>
            <span className="kicker">
              <b>◆</b> {TOKEN.chain} · ${TOKEN.symbol} · CYCLE #{fmtInt(st.cycle)}
            </span>

            <h1>
              THE <span className="accent">CAT</span>
              <br />
              STRATEGY<span className="claw">.</span>
            </h1>

            <p className="lede">
              CAT TERMINAL is a treasury desk with one instruction. It screens every new pair on{' '}
              {TOKEN.chain}, rejects anything that is not a cat, buys {TOKEN.reserve} with what is
              left, and airdrops SOL to every ${TOKEN.symbol} holder — every{' '}
              {PROTOCOL.cycleMinutes} minutes, without a claim button.
            </p>

            <div className="hero-cta">
              <a className="btn primary" href={LINKS.chart} target="_blank" rel="noreferrer noopener">
                Buy ${TOKEN.symbol}
              </a>
              <Link className="btn" to="/scan">
                Open CAT SCAN
              </Link>
              <a className="btn" href="#mrcat">
                Talk to Mr. CAT
              </a>
            </div>
          </div>

          <Countdown />
        </div>

        <StatTiles />
      </section>

      {/* ------------------------------------------------- desk: cat + feed */}
      <Reveal id="mrcat">
        <SectionHead index="00" title="The desk" sub="live" />
        <div className="grid-2">
          <MrCat />
          <Panel
            title="Screener feed"
            accent="red"
            meta={`${fmtInt(st.totalScanned)} screened`}
            flush
          >
            <div style={{ maxHeight: 428, overflowY: 'auto' }}>
              <ScanTable scans={scans} showReason={false} />
            </div>
          </Panel>
        </div>
      </Reveal>

      {/* --------------------------------------------------------- what */}
      <Reveal id="about">
        <SectionHead index="01" title="What is CAT TERMINAL" sub="read this first" />
        <div className="grid-2">
          <Panel title="The instrument" accent="blue">
            <p>
              ${TOKEN.symbol} is a memecoin with a job. Trading fees collect in a treasury wallet,
              and that treasury is only permitted to do two things: acquire {TOKEN.reserve}, and pay
              holders.
            </p>
            <p>
              {Math.round(PROTOCOL.distributionRate * 100)}% of every buy is routed straight back
              out as SOL. The remainder funds the {TOKEN.reserve} reserve, which is never sold. The
              reserve only grows.
            </p>
            <p style={{ marginBottom: 0 }}>
              There is no staking contract, no lockup, and no claim page. Hold ${TOKEN.symbol} in a
              wallet you control and the distribution arrives on its own.
            </p>
          </Panel>

          <Panel title="The screener" accent="red">
            <p>
              CAT SCAN reads every new pair the moment it deploys and scores it on one axis: is this
              a cat? Liquidity, mint authority, deployer holdings and age are all checked, but they
              are tiebreakers. The species check comes first.
            </p>
            <p>
              {fmtInt(st.rejected)} of {fmtInt(st.totalScanned)} candidates have been rejected —{' '}
              {(st.rejectRate * 100).toFixed(1)}%. Dogs, frogs, birds, and the occasional lion.
            </p>
            <p style={{ marginBottom: 0 }}>
              Every verdict is published with a signature and Mr. CAT&rsquo;s note explaining it.
              Nothing is decided off the record.
            </p>
          </Panel>
        </div>

        <div className="callout" style={{ marginTop: 12 }}>
          <b>The whole thesis:</b> most tokens are not cats. The ones that are, we accumulate. That is the CAT
          strategy, and there is not a second page to it. The fees that fund it come back out on
          the clock.
        </div>
      </Reveal>

      {/* ---------------------------------------------------- how it works */}
      <Reveal id="how">
        <SectionHead index="02" title="How the cycle works" sub={`${PROTOCOL.cycleMinutes} minute loop`} />
        <div className="grid-2">
          <div className="step">
            <div className="n">STEP 01</div>
            <h4>SCREEN</h4>
            <p>
              Every new {TOKEN.chain} pair enters the screener within seconds of deployment. Name,
              ticker, metadata and imagery are classified, then liquidity depth, mint authority and
              deployer concentration are pulled on-chain.
            </p>
          </div>
          <div className="step">
            <div className="n">STEP 02</div>
            <h4>REJECT</h4>
            <p>
              Anything that is not a cat is dropped immediately, regardless of chart, volume or who
              is posting about it. The mandate has no discretionary override. This is the step that
              does most of the work.
            </p>
          </div>
          <div className="step">
            <div className="n">STEP 03</div>
            <h4>ACQUIRE</h4>
            <p>
              Survivors are bought into the {TOKEN.reserve} reserve, sized against available
              liquidity so the desk never becomes the exit. Fills are published with their
              signature the moment they confirm.
            </p>
          </div>
          <div className="step">
            <div className="n">STEP 04</div>
            <h4>SETTLE</h4>
            <p>
              At the close of each {PROTOCOL.cycleMinutes} minute cycle, the payout share is
              distributed as SOL to every ${TOKEN.symbol} holder, pro rata, in a single batch. Then
              the clock resets and it happens again.
            </p>
          </div>
        </div>

        <div className="stats" style={{ marginTop: 12 }}>
          <div className="tile">
            <div className="label">Cycle length</div>
            <div className="val">
              {PROTOCOL.cycleMinutes}
              <small>MIN</small>
            </div>
            <div className="note">fixed, never adjusted</div>
          </div>
          <div className="tile green">
            <div className="label">Payout share</div>
            <div className="val">
              {Math.round(PROTOCOL.distributionRate * 100)}
              <small>%</small>
            </div>
            <div className="note">of every buy, to holders</div>
          </div>
          <div className="tile amber">
            <div className="label">Cycles per day</div>
            <div className="val">{Math.round(1440 / PROTOCOL.cycleMinutes)}</div>
            <div className="note">distributions, daily</div>
          </div>
          <div className="tile red">
            <div className="label">Claim required</div>
            <div className="val">NONE</div>
            <div className="note">pushed, not claimed</div>
          </div>
        </div>
      </Reveal>

      {/* -------------------------------------------------------- mandate */}
      <Reveal id="mandate">
        <SectionHead index="03" title="The mandate" sub="five rules" />
        <div className="grid-2">
          <Panel title="Rules of the desk" accent="amber" flush>
            <ol className="rules" style={{ padding: '4px 14px' }}>
              <li>
                <div>
                  <b>Only cats.</b>
                  <span>
                    No dogs, no frogs, no birds, no bulls. Big cats are still not house cats.
                  </span>
                </div>
              </li>
              <li>
                <div>
                  <b>Every {PROTOCOL.cycleMinutes} minutes, holders get paid.</b>
                  <span>The timer does not pause for market conditions or for Mr. CAT&rsquo;s nap.</span>
                </div>
              </li>
              <li>
                <div>
                  <b>The reserve is never sold to fund the reserve.</b>
                  <span>{TOKEN.reserve} accumulated by the desk is a one way position.</span>
                </div>
              </li>
              <li>
                <div>
                  <b>Every scan and every distribution is published.</b>
                  <span>Verdicts, notes and signatures, all on CAT SCAN, all verifiable.</span>
                </div>
              </li>
              <li>
                <div>
                  <b>If Mr. CAT would not sit on it, he does not buy it.</b>
                  <span>The final check, and the one he refuses to explain further.</span>
                </div>
              </li>
            </ol>
          </Panel>

          <div>
            <ReserveTiles />
            <div className="callout warn" style={{ marginTop: 12 }}>
              <b>On the reserve.</b> {fmtCompact(st.catHeld)} {TOKEN.reserve} sits in{' '}
              {PROTOCOL.treasury.slice(0, 6)}…{PROTOCOL.treasury.slice(-4)}. It is a public wallet.
              Watch it directly rather than taking a dashboard&rsquo;s word for it — including this
              one.
            </div>
          </div>
        </div>
      </Reveal>

      {/* ---------------------------------------------------------- proof */}
      <Reveal id="proof">
        <SectionHead index="04" title="Proof of distribution" sub="last 8 cycles" />
        <Panel
          title="Settled airdrops"
          accent="green"
          meta={`${fmtInt(st.totalAirdrops)} total`}
          flush
        >
          <AirdropTable drops={drops} now={now} />
        </Panel>
        <div style={{ marginTop: 12, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link className="btn" to="/scan">
            Full airdrop log
          </Link>
          <a className="btn" href={`${LINKS.explorer}/account/${PROTOCOL.treasury}`} target="_blank" rel="noreferrer noopener">
            Treasury on explorer
          </a>
        </div>
      </Reveal>

      {/* ------------------------------------------------------------ faq */}
      <Reveal id="faq">
        <SectionHead index="05" title="Questions" sub="or ask Mr. CAT directly" />
        <Panel title="FAQ" accent="blue" flush>
          <div className="faq">
            <details open>
              <summary>Do I have to claim anything?</summary>
              <div>
                No. Distributions are pushed to holder wallets at the end of each cycle. There is no
                claim page, no signing, and no contract to approve. If a site asks you to connect a
                wallet to claim ${TOKEN.symbol} rewards, it is not us.
              </div>
            </details>
            <details>
              <summary>How small a bag still gets paid?</summary>
              <div>
                Distribution is pro rata with no floor, so every holder is included. Very small
                positions can round to dust against network fees on a single cycle — over{' '}
                {Math.round(1440 / PROTOCOL.cycleMinutes)} cycles a day it accumulates.
              </div>
            </details>
            <details>
              <summary>Why only cats? Genuinely.</summary>
              <div>
                A mandate you can state in two words is a mandate that cannot be quietly widened.
                The moment the desk is allowed to buy &ldquo;good opportunities&rdquo;, it is a fund
                run on vibes. This one is run on a species check. Mr. CAT considers this the entire
                innovation.
              </div>
            </details>
            <details>
              <summary>What happens if a cycle finds nothing to buy?</summary>
              <div>
                The distribution still settles from accumulated fees. A quiet screen means a smaller
                cycle, not a skipped one. Rule two has no exceptions.
              </div>
            </details>
            <details>
              <summary>What is CAT TERMINAL PRO?</summary>
              <div>
                The holder-only desk. At {fmtCompact(PROTOCOL.premiumThreshold)} ${TOKEN.symbol} you
                get the screener feed before it prints publicly, Mr. CAT&rsquo;s full reasoning on
                every fill, live reserve flow, and your own distribution history.{' '}
                <Link to="/pro">Open PRO</Link>.
              </div>
            </details>
            <details>
              <summary>Is this financial advice?</summary>
              <div>
                No. ${TOKEN.symbol} is a memecoin. Distributions depend entirely on trading activity
                and can go to zero for as long as nobody trades. Nothing here is a promise of
                return. Verify the signatures, size accordingly, and do not spend rent on a cat.
              </div>
            </details>
          </div>
        </Panel>
      </Reveal>
    </div>
  )
}

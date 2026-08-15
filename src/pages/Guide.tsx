import { Link } from 'react-router-dom'
import { SectionHead } from '../components/Panel'

const TOC = [
  ['mechanics', '01 · What funding is'],
  ['objective', '02 · The tokenless objective'],
  ['rwa', '03 · Why RWA pairs'],
  ['normalise', '04 · The interval trap'],
  ['timing', '05 · Payout timing'],
  ['construct', '06 · Constructing the trade'],
  ['costs', '07 · The full cost stack'],
  ['worked', '08 · A worked example'],
  ['historical', '09 · Using history'],
  ['risk', '10 · Risk register'],
  ['automation', '11 · The automation ladder'],
  ['checklist', '12 · Operating checklist'],
]

export default function Guide() {
  return (
    <div className="shell">
      <div className="section" style={{ marginTop: 28 }}>
        <SectionHead
          index="//"
          title="Funding arbitrage on tokenless perp DEXs"
          sub="the whole method, start to finish"
        />

        <div className="guide-layout">
          <nav className="toc">
            {TOC.map(([id, label]) => (
              <a key={id} href={`#${id}`}>
                {label}
              </a>
            ))}
          </nav>

          <article className="prose">
            <p>
              This is the playbook the rest of the desk is built around. It assumes you have traded
              a perp before and nothing else. Every venue-specific number is on the{' '}
              <Link to="/venues">venues</Link> page with a source and a confidence badge attached —
              check them there rather than trusting a figure quoted in prose, including in this
              prose.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="mechanics">01 · What funding actually is</h3>
            <p>
              A perpetual future never expires, so nothing forces its price to converge on spot.
              Funding is the mechanism that does that job instead: a periodic payment between longs
              and shorts, sized by how far the perp has drifted from its index.
            </p>
            <p>
              One convention, and everything else follows from it:
            </p>
            <pre>
              <code>{`rate > 0   perp trading above index   →  LONGS PAY SHORTS
rate < 0   perp trading below index   →  SHORTS PAY LONGS`}</code>
            </pre>
            <p>
              So a positive rate is income if you are short and a cost if you are long. Almost every
              venue computes the rate the same way underneath — a{' '}
              <strong>premium index</strong> sampled continuously, averaged over the interval, plus
              a fixed <strong>interest rate</strong> term, then clamped to a cap:
            </p>
            <pre>
              <code>{`funding = clamp( average(premium) + interest , ±cap )`}</code>
            </pre>
            <p>
              The differences between venues live entirely in the details of that line — how often
              the premium is sampled, how long the averaging window is, how big the cap is, and
              whether there is a dead zone where small premiums produce no change at all. Those
              details are what make one venue a better leg than another.
            </p>
            <p>
              Two examples from this set. Pacifica samples every five seconds, settles hourly, caps
              at ±4% per hour, and applies a clamp that holds funding <em>static</em> through small
              premium moves. Variational samples the premium every sixty seconds and caps at ±2% per
              hour. The clamp matters more than it looks: a venue that holds a rate flat through
              noise gives you a more persistent, more predictable leg than one that repriced
              continuously.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="objective">02 · Why tokenless venues change the objective</h3>
            <p>
              Classic funding arbitrage is a yield trade. You go long spot, short the perp, collect
              positive funding, and the profit <em>is</em> the funding. On a venue with a live token
              and mature flow, that is the whole game, and loris.tools already scans 25+ venues for
              exactly those spreads.
            </p>
            <p>
              On a pre-token venue the objective inverts. The payoff you are actually chasing is the
              airdrop, and points overwhelmingly accrue to{' '}
              <strong>open interest held over time</strong> — on Variational, holding is reported to
              be worth roughly nine times trading the same dollar. So the position is not the trade.
              The position is the <em>ticket</em>, and funding is what the ticket costs to hold.
            </p>
            <p>That reframes the question you are optimising:</p>
            <table>
              <thead>
                <tr>
                  <th>Live-token venue</th>
                  <th>Tokenless venue</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>What does this pay?</td>
                  <td>
                    <strong>What does a point cost me?</strong>
                  </td>
                </tr>
                <tr>
                  <td>Maximise funding captured</td>
                  <td>Maximise OI-hours per dollar of carry</td>
                </tr>
                <tr>
                  <td>Exit when the spread closes</td>
                  <td>Exit when the snapshot passes or carry turns expensive</td>
                </tr>
                <tr>
                  <td>Edge is the spread</td>
                  <td>Edge is the spread <em>plus</em> a call option on the token</td>
                </tr>
              </tbody>
            </table>
            <p>
              This is why the public conversation is denominated in{' '}
              <strong>dollars per point</strong> or <strong>cost per million of notional</strong>{' '}
              rather than in APR. Figures in the $49–$80 per million range get quoted for
              bot-driven market making. The interesting claim in that discussion is not the number,
              it is the sign: run the carry on the right side and the cost goes{' '}
              <strong>negative</strong> — funding pays you to hold the ticket. That is the target
              state, and it is what the <Link to="/calc">calculator</Link> is built to test.
            </p>
            <blockquote>
              A negative cost per point is not a trick. It just means you chose legs where the rate
              you earn on the short exceeds the rate you pay on the long by more than fees. The
              points then arrive free, and the airdrop is pure upside on a position that was already
              paying for itself.
            </blockquote>

            {/* ---------------------------------------------------------- */}
            <h3 id="rwa">03 · Why RWA pairs, specifically</h3>
            <p>
              Once you accept that the position is a ticket rather than a trade, the question
              becomes: where can I hold the most open interest, for the longest, at the lowest
              carry? That question has a consistent answer on these venues, and it is not BTC.
            </p>
            <p>
              Crypto majors are the most heavily arbitraged funding markets that exist. A
              dislocation in BTC or ETH funding is competed away quickly by people with better
              infrastructure than yours. <strong>RWA and equity perps are different.</strong> They
              are newer, they sit on venues most funding bots have not integrated, and the natural
              flow is lopsided — people want leveraged long exposure to a handful of well-known
              names and nobody is naturally short. That imbalance is exactly what a positive
              funding rate is, and it tends to persist longer here than in crypto simply because
              fewer participants are set up to collect it.
            </p>
            <p>
              Two of the six venues here are RWA-heavy by design: Arcus lists a reported 95 stock
              tokens plus 35 RWA perps, and Ondo Perps is built on tokenized equity collateral.
              That is a large surface of thinly-arbitraged markets.
            </p>

            <h4>Rate is not the metric. Capacity is.</h4>
            <p>
              This is the part that gets inverted most often. If points accrue to OI held over
              time, then a 3bp/hour edge on a market with $200k of open interest is a{' '}
              <em>worse farm</em> than 0.8bp/hour on one with $20M — the first caps you at a
              position too small to matter, for the same management effort. What you are buying is{' '}
              <strong>OI-hours</strong>, and a fat rate is worthless if you cannot size into it.
            </p>
            <p>
              So the RWA panel on the desk is sorted by holdable capacity rather than by rate, and
              the figure it leads with is <strong>carry per $1M per day</strong> — the unit this
              conversation is actually conducted in, and directly comparable to the numbers people
              quote publicly. Negative and green means the position pays you to hold it. At that
              point the points are free and the airdrop is pure upside on a book that was already
              profitable.
            </p>
            <blockquote>
              &ldquo;Small RWA pairs&rdquo; is a real strategy statement, not a vibe. Small enough
              that no bot has bothered, deep enough that you can hold size, on the side of the flow
              that pays you. Those three conditions rarely coincide in crypto majors and routinely
              coincide in equity perps.
            </blockquote>

            <h4>What you take on in exchange</h4>
            <p>RWA is not a free lunch, and its risks are specific rather than general:</p>
            <ul>
              <li>
                <strong>The underlying closes.</strong> Equity and index perps track something with
                a closing bell. A book that is perfectly neutral at the close can gap through your
                margin on an overnight earnings release or a weekend headline, and you cannot
                rebalance into a market that is shut.
              </li>
              <li>
                <strong>Funding behaves differently across the gap.</strong> A 24/7 funding rate on
                an instrument whose underlying trades eight hours a day is doing something
                structurally different from a crypto pair. Do not assume weekday behaviour holds
                over a weekend — measure it before you rely on it.
              </li>
              <li>
                <strong>Depth is genuinely thin.</strong> The same absence of competition that
                leaves the rate on the table also means you may not exit at size in a hurry. Size
                by the depth of the thinner leg, always.
              </li>
              <li>
                <strong>Halts and corporate actions.</strong> Trading halts, circuit breakers,
                splits and dividends have no crypto equivalent, and venues handle them
                inconsistently. Read how yours does before you are holding through one.
              </li>
            </ul>
            <p>
              None of that argues against the trade. It argues for holding it at low leverage with
              a real margin buffer — the same conclusion the rest of this guide reaches by a
              different route.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="normalise">04 · The interval trap</h3>
            <p>
              This is the single most common way to lose money in this strategy while believing you
              are up, so it gets its own section.
            </p>
            <p>
              Venues publish funding <strong>per settlement interval</strong>, not per hour. A 1bp
              rate on an hourly venue and a 1bp rate on an eight-hourly venue are not the same rate.
              They differ by <strong>eight times</strong>. Put them side by side without normalising
              and you will construct pairs that look profitable and are not.
            </p>
            <pre>
              <code>{`hourly = ratePerInterval / intervalHours
APR    = hourly × 8760`}</code>
            </pre>
            <p>
              Everything on this desk is normalised to hourly before it is compared, and the raw
              per-interval figure is never shown next to a normalised one.
            </p>
            <h4>Where this bites hardest in this venue set</h4>
            <p>
              <strong>Variational&rsquo;s interval is not established.</strong> Their documentation
              describes the calculation window as inherited — Bybit&rsquo;s if the market trades
              there, otherwise Binance&rsquo;s, otherwise one hour. Widely-repeated third-party
              coverage instead states a flat four hours. Those cannot both be true, and the
              difference is up to 8× on every APR you compute against that leg.
            </p>
            <p>
              This desk refuses to guess. Variational shows{' '}
              <span className="conf conflicting">CONFLICTING</span> and is excluded from pair
              ranking until it is confirmed. <strong>Go and read it off the order ticket</strong>{' '}
              before you size anything against it — it is a five-minute job and it is the highest
              value five minutes in this entire guide.
            </p>
            <p>
              Ondo is worse in one specific way: its interval is not documented anywhere reviewed.
              Do not default it to 1h or 8h because those are common. Read it first.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="timing">05 · Payout timing, and the mismatch</h3>
            <p>
              Funding is not continuous. It lands in discrete payments at interval boundaries, and
              you must be holding the position <strong>at the boundary</strong> to be paid. Holding
              59 minutes of an hourly interval and closing early pays exactly nothing.
            </p>
            <p>Three consequences worth internalising:</p>
            <ol>
              <li>
                <strong>Entry timing is free money at the margins.</strong> Opening the receiving
                leg shortly before a settlement collects a full interval&rsquo;s funding for a few
                minutes of exposure. Do not build a strategy on this alone — you are paying spread
                and fees for it — but when you were going to enter anyway, enter before the
                boundary rather than after it.
              </li>
              <li>
                <strong>Exit timing is the same trade backwards.</strong> If you are paying on a
                leg, close before the boundary. If you are earning, wait for it.
              </li>
              <li>
                <strong>Mismatched legs do not settle together.</strong> An hourly leg against a
                four-hourly leg means your realised PnL lurches one side at a time and only tracks
                the quoted edge after both have settled. Over a long hold this washes out. Over a
                short one it is most of your variance.
              </li>
            </ol>
            <p>
              The settlement clocks on the <Link to="/">desk</Link> are there for exactly this, and
              the calculator reports how long until both of your chosen legs have settled at least
              once.
            </p>
            <h4>The snapshot clock is a second, separate clock</h4>
            <p>
              Points programmes have their own boundaries and they do not line up with funding.
              Variational is reported to distribute Fridays at 00:00 UTC against activity up to the
              prior Thursday 00:00 UTC. That Thursday cutoff, not the Friday, is the deadline that
              matters — OI placed after it counts toward the following week. If you are farming, put
              both clocks in the same calendar.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="construct">06 · Constructing the trade</h3>
            <h4>Choose the structure</h4>
            <p>There are three ways to be delta-neutral here, in increasing order of annoyance:</p>
            <ul>
              <li>
                <strong>Perp / perp across two venues.</strong> Long the venue with the cheaper
                funding, short the venue with the richer funding. Both legs earn points if both
                venues are farmable — this is the structure the desk is built around, and the only
                one that farms two programmes at once.
              </li>
              <li>
                <strong>Perp / spot.</strong> Short the perp on the farmed venue, hold spot
                elsewhere. Simpler and the hedge cannot be liquidated, but the spot leg earns no
                points and ties up full notional.
              </li>
              <li>
                <strong>Perp / CEX perp.</strong> Farm the DEX leg, hedge on a deep CEX. Best
                execution and depth, worst operational surface — you now have exchange risk and
                withdrawal risk on top of everything else.
              </li>
            </ul>
            <h4>Size it</h4>
            <p>
              Notional goes on both sides equally. Margin is posted twice, once per venue, so a
              nominal 3× position ties up notional ÷ 3 on each leg. Your real capital efficiency is
              total notional working divided by total margin posted, and it is always half what the
              leverage number suggests.
            </p>
            <p>
              <strong>Leverage in this strategy is not a return multiplier, it is a liquidation
              timer.</strong> Your funding edge is a fixed number of basis points per hour and
              leverage does not change it — it changes only how far price can move before one leg
              dies. Most experienced operators here run 2–3×, not because it pays better, but
              because the whole position is worthless if the hedge breaks.
            </p>
            <h4>Small pairs, not majors</h4>
            <p>
              Funding dislocations are far larger in illiquid markets than in BTC and ETH, where
              everyone is already arbitraging. The trade-off is depth: you will pay more spread
              going in and out, and in a squeeze you may not be able to exit the illiquid leg at
              all. Size a small pair by the depth of the <em>thinner</em> leg, never by your
              conviction.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="costs">07 · The full cost stack</h3>
            <p>
              Almost every failed version of this trade fails because something in this list was
              left out of the model.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Cost</th>
                  <th>Where it hides</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>Trading fees</strong>
                  </td>
                  <td>
                    Both legs, both directions. Four fills total. Perpl at a reported 8.8bps taker
                    is ~17.6bps round trip on that leg alone — many hours of typical funding just to
                    reach flat.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Spread and slippage</strong>
                  </td>
                  <td>
                    Usually larger than fees on small pairs, and completely absent from every APR
                    table including this one. Measure it on a small clip before sizing up.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Funding on the paying leg</strong>
                  </td>
                  <td>
                    The edge is a difference. A rich short leg with an equally rich long leg is no
                    trade.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Rebate epochs</strong>
                  </td>
                  <td>
                    Arcus pays maker rebates in epochs, so your realised fee is unknown at fill
                    time. Any cost-per-point computed mid-epoch is provisional.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Capital opportunity cost</strong>
                  </td>
                  <td>
                    Margin sitting on two venues is margin not earning elsewhere. If it could be
                    earning 4% in T-bills, that is your true hurdle rate, not zero.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Bridging and gas</strong>
                  </td>
                  <td>
                    Six venues across Solana, Monad, an Arbitrum L2 and more. Moving margin between
                    them is neither free nor instant, and it is slowest exactly when you need it
                    fastest.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Rebalancing</strong>
                  </td>
                  <td>
                    Delta drifts as prices move. Every rebalance is more fills and more fees.
                  </td>
                </tr>
              </tbody>
            </table>
            <p>
              The single number that folds most of this together is{' '}
              <strong>breakeven hold time</strong>: total round-trip fees divided by hourly edge in
              bps. If that comes out longer than you actually intend to hold, the trade is a loss
              before you place it, no matter how good the APR looked.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="worked">08 · A worked example</h3>
            <p>
              Arithmetic only — the rates below are <strong>illustrative</strong>, not quotes. Put
              real numbers from the matrix into the <Link to="/calc">calculator</Link>.
            </p>
            <pre>
              <code>{`Market            SOL
Long leg          Venue A   funding  +0.40 bps/hour   (you pay)
Short leg         Venue B   funding  +2.10 bps/hour   (you earn)

Gross edge        2.10 − 0.40            = 1.70 bps/hour
Annualised        1.70 × 8760 / 10000    = 148.9% APR   ← before fees

Notional          $100,000 per leg
Fees              A: 2 × 1.5bp = 3.0bp
                  B: 2 × 3.5bp = 7.0bp
                  total                  = 10.0 bps

Breakeven         10.0 / 1.70            = 5.9 hours
Hold 7 days       1.70 × 168 − 10.0      = 275.6 bps net
Net PnL           $100,000 × 0.02756     = $2,756

Margin at 3x      ($100,000 / 3) × 2     = $66,667
Return on margin  2,756 / 66,667         = 4.13% for the week
Liquidation       1/3 − 0.005            = 32.8% adverse move`}</code>
            </pre>
            <p>Now add the points layer, which is the actual reason for the position:</p>
            <pre>
              <code>{`Points accrued    12,000 over the week (both venues)
Net carry         +$2,756  (the carry PAID you)
Cost per point    −$0.2297   ← negative: the points were free

At $5/point       12,000 × 5 = $60,000 gross
Net of carry      $60,000 + $2,756 = $62,756`}</code>
            </pre>
            <p>
              Note what the negative cost per point means: there is no breakeven point value to
              clear, because the position was profitable without the airdrop. That is the state
              worth engineering toward, and it is entirely a function of leg selection.
            </p>
            <p>
              Now change one input. If the short leg&rsquo;s funding compresses from 2.10 to 0.55
              bps/hour — an entirely ordinary move — the edge falls to 0.15 bps/hour, breakeven
              stretches from 5.9 hours to 67 hours, and a week&rsquo;s hold nets 15.2bps, or $152.
              The position went from paying you $2,756 to barely covering its own fees{' '}
              <em>without price moving at all</em>. That sensitivity is the real risk in this trade
              and it is why monitoring matters more than entry.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="historical">09 · Using history properly</h3>
            <p>
              A live snapshot tells you what funding is now. It tells you nothing about whether it
              persists, and persistence is the entire thesis when your breakeven is measured in
              hours.
            </p>
            <h4>What to collect</h4>
            <p>
              Per venue, per market, per interval:{' '}
              <code>timestamp, rate, interval, open interest, mark, index</code>. Pacifica&rsquo;s
              documented history endpoint pages 4,000 rows at a time, which at hourly intervals is
              roughly 166 days in a single call — the best backfill in this venue set by a distance.
              For venues with no history endpoint the only route is to run the collector from today
              and accumulate your own, which is a good argument for starting it before you need it.
            </p>
            <h4>What to measure</h4>
            <ul>
              <li>
                <strong>Persistence.</strong> Given the spread is above X now, what fraction of the
                next N hours does it stay there? This is the number that validates a breakeven.
              </li>
              <li>
                <strong>Realised vs quoted.</strong> Compare the spread you would have quoted at
                entry against what actually settled. The gap is your true expected slippage on the
                funding itself.
              </li>
              <li>
                <strong>Time-of-day and weekend structure.</strong> Funding is not stationary across
                the day, and the equity-linked venues (Ondo, Arcus) have session boundaries that
                crypto pairs do not.
              </li>
              <li>
                <strong>Drawdown of the spread.</strong> Not price drawdown — spread drawdown. How
                negative does the edge go, for how long, before recovering?
              </li>
            </ul>
            <h4>Three ways backtests lie here</h4>
            <ol>
              <li>
                <strong>Survivorship in the venue set.</strong> These are new venues. Backfill only
                exists for the period they have been alive, which is by definition their
                incentive-heavy launch period, when funding is least representative of steady state.
              </li>
              <li>
                <strong>Your own impact.</strong> Historical rates were set without your OI in them.
                Take meaningful size in a thin market and you move the premium against yourself —
                the rate you backtested is not the rate you will receive.
              </li>
              <li>
                <strong>Points dilution is not in the price series.</strong> A fixed weekly pool
                split pro-rata means points per dollar decay as TVL grows. A backtest of funding
                alone will look identical while the actual payoff halves.
              </li>
            </ol>

            {/* ---------------------------------------------------------- */}
            <h3 id="risk">10 · Risk register</h3>
            <p>
              Delta-neutral is not risk-free. It removes one risk — direction — and leaves every
              other one intact.
            </p>
            <table>
              <thead>
                <tr>
                  <th>Risk</th>
                  <th>What it looks like</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <strong>One-sided liquidation</strong>
                  </td>
                  <td>
                    The clearest way to lose everything. Price runs, the losing leg liquidates on
                    venue A, and your profit is stranded as unrealised gain on venue B. You are now
                    naked long or short at the worst possible moment. This is why leverage is low
                    and why margin buffers matter more than edge.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Funding compression</strong>
                  </td>
                  <td>
                    The edge simply goes away, as in the worked example. Nothing breaks; the trade
                    just stops paying while your fees are already sunk.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Funding cap events</strong>
                  </td>
                  <td>
                    Pacifica caps at ±4% per hour. That is a colossal number. In a violent squeeze
                    the leg you are paying on can move to the cap and stay there.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Oracle / index divergence</strong>
                  </td>
                  <td>
                    Your legs are marked against different indices. They can disagree, and margin is
                    computed off each venue&rsquo;s own mark, not off your net position.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>ADL and socialised loss</strong>
                  </td>
                  <td>
                    Many venues auto-deleverage profitable positions to cover insolvency. Your
                    winning leg is exactly what gets cut, and cutting it un-hedges you.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Venue risk</strong>
                  </td>
                  <td>
                    These are new, unaudited-in-production systems. Downtime during volatility is
                    the norm, not the exception, and you cannot rebalance a leg you cannot reach.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Points rule changes</strong>
                  </td>
                  <td>
                    Formulas are private and change without notice. Programmes have historically
                    excluded wash-like or purely delta-neutral activity after the fact. Farming a
                    private formula is a bet that it will not be rewritten against you.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Sybil / eligibility</strong>
                  </td>
                  <td>
                    Splitting across wallets to game a curve is the most common way people lose an
                    entire farm. Read each programme&rsquo;s terms.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Equity session gaps</strong>
                  </td>
                  <td>
                    Ondo and Arcus list equity and index perps. The underlying closes. A book that
                    is neutral at the bell can gap through your margin before it reopens.
                  </td>
                </tr>
                <tr>
                  <td>
                    <strong>Tax</strong>
                  </td>
                  <td>
                    Funding received is usually income where you are, and it is realised
                    continuously across thousands of settlements. Keep the records as you go.
                  </td>
                </tr>
              </tbody>
            </table>

            {/* ---------------------------------------------------------- */}
            <h3 id="automation">11 · The automation ladder</h3>
            <p>
              You do not need a market making bot to do this. Timber&rsquo;s point stands: the bot
              is optimising execution, and execution is not where the edge is — leg selection and
              hold discipline are. Climb this ladder only as far as it pays.
            </p>
            <h4>Rung 1 — Automated data, manual execution</h4>
            <p>
              Where this repo already is. The collector runs on a schedule, writes a snapshot, and
              the desk ranks pairs and shows breakevens. You read it and click the buttons yourself.
              Honestly, this is where most people should stop — it removes the error-prone part
              (comparing rates across intervals in your head) and keeps a human on the risk.
            </p>
            <h4>Rung 2 — Alerting</h4>
            <p>
              Add a watcher on the snapshot that fires when a condition you defined is met: edge
              above a threshold, edge collapsing below your breakeven, a leg approaching its funding
              cap, margin ratio degrading, a points snapshot approaching. Push it to Telegram or
              Discord. This is perhaps thirty lines on top of what exists and it is the highest
              value rung on the ladder.
            </p>
            <pre>
              <code>{`// collector/alert.mjs — sketch
const snap = JSON.parse(await readFile('public/data/funding.json'))
for (const p of rankPairs(snap.quotes, roundTripFeeBps)) {
  if (p.edge.grossHourlyBps > 1.5 && p.edge.breakevenHours < 8) {
    await notify(\`\${p.long.market}: long \${p.long.venueId} / short \${p.short.venueId}
      \${p.edge.grossHourlyBps.toFixed(2)}bp/h · breakeven \${p.edge.breakevenHours.toFixed(1)}h\`)
  }
}`}</code>
            </pre>
            <h4>Rung 3 — Semi-automatic execution</h4>
            <p>
              Pre-compute the whole order set — both legs, both sizes, limit prices — and put it
              behind one confirmation. You keep the judgement call and the machine removes the
              fat-finger risk of manually sizing two legs on two venues under time pressure. Given
              these venues settle hourly, you have minutes, not milliseconds.
            </p>
            <h4>Rung 4 — Full automation</h4>
            <p>Only worth building if you have all four of these, and most people do not:</p>
            <ul>
              <li>Verified write API access on both venues, with keys scoped to trading only.</li>
              <li>
                A reconciliation loop that checks actual on-venue positions against intended state
                every cycle and halts on mismatch.
              </li>
              <li>
                A margin monitor with authority to reduce or close, and a hard kill switch you can
                hit from your phone.
              </li>
              <li>Tested behaviour for a venue being <em>down</em> mid-rebalance.</li>
            </ul>
            <blockquote>
              The failure mode of an unattended bot is not a missed opportunity, it is a
              half-executed hedge during the exact volatility that made the opportunity. Build rung
              2 well before you consider rung 4.
            </blockquote>
            <p>
              <Link to="/automate">Automate</Link> covers the scheduling and adapter mechanics.
            </p>

            {/* ---------------------------------------------------------- */}
            <h3 id="checklist">12 · Operating checklist</h3>
            <h4>Before entering</h4>
            <ul>
              <li>Confirm the funding interval on both venues, from the venue itself.</li>
              <li>Confirm the current fee schedule on both venues — beta rates expire.</li>
              <li>Compute breakeven hold. Is it shorter than you intend to hold? If not, stop.</li>
              <li>Check depth on the thinner leg at your intended size, not at $1k.</li>
              <li>Confirm both venues are funded with margin buffer beyond the minimum.</li>
              <li>Note when both legs next settle, and when the points snapshot falls.</li>
            </ul>
            <h4>While holding</h4>
            <ul>
              <li>Watch the spread, not the price. Price moving is fine; the spread closing is not.</li>
              <li>Watch margin ratio on both legs independently.</li>
              <li>Rebalance delta when it drifts past a band you set in advance, not on instinct.</li>
              <li>Log every funding payment as it settles. Reconstructing it later is miserable.</li>
            </ul>
            <h4>Before exiting</h4>
            <ul>
              <li>Close the paying leg before its boundary, the earning leg after.</li>
              <li>Check whether you are inside a points snapshot window before unwinding.</li>
              <li>Unwind both legs together. A leg left on is a naked directional position.</li>
            </ul>

            <div className="banner warn" style={{ marginTop: 26 }}>
              <span className="icon">▲</span>
              <div>
                <b>None of this is financial advice</b>
                Every venue parameter cited here was compiled from public sources on 15 Aug 2026 and
                none was confirmed against a live account. Funding rates, fee schedules and points
                formulas all change without notice, and points programmes have no obligation to pay
                anything at all. Verify before you size.
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
  )
}

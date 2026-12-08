import type { Dict } from "./hi";

export const en: Dict = {
  meta: { appName: "TradeKundli", tagline: "See the kundli of your trades." },
  lang: { label: "Language", hi: "Hinglish", en: "English" },

  upload: {
    title: "Drop your Zerodha F&O tradebook",
    subtitle: "Drop the CSV and see where your money leaks, in seconds.",
    drop: "Drop your CSV here",
    or: "or",
    choose: "Choose a file",
    limits: ".csv · max 20 MB",
    howTo: "Where to get it: Console → Reports → Tradebook → Segment: F&O → download CSV",
    privacy: "Your trades never leave your phone/laptop.",
    dragging: "Let go, we'll take a look",
  },

  loading: "Building your kundli...",

  problems: {
    title: "We can't use this file",
    not_csv: "Only .csv files work. Download the F&O CSV from Console → Reports → Tradebook.",
    empty_file: "This file is empty.",
    too_big: "The file is larger than 20 MB. Try a tradebook for a shorter date range.",
    pnl_report:
      "This looks like a P&L report. Download the F&O CSV from Console → Reports → Tradebook and upload that.",
    unknown_format:
      "This doesn't look like a Zerodha tradebook CSV. Download the F&O CSV from Console → Reports → Tradebook.",
    no_rows: "No trades found in this file.",
    no_valid_trades: "None of the rows in this file could be read. See what went wrong below.",
    read_failed: "We couldn't read the file. Is it a valid CSV?",
    tryAgain: "Try another file",
  },

  hero: {
    netLabel: "Net P&L",
    afterCharges: "after charges",
    leakLine: (amount: string, n: number) =>
      `${amount} went to just ${n} ${n === 1 ? "habit" : "habits"}.`,
    noLeakLine: "No major bad habits found. Nice!",
    fewTripsLine: (n: number, min: number) =>
      `Only ${n} round trips so far. We need at least ${min} to spot habits.`,
    period: "Period",
    trips: "Round trips",
    score: "Kundli score",
    scoreAria: (score: number) => `Kundli score ${score} out of 100`,
    scoreHint: "100 = no leaks",
    scoreNA: "after 10+ trips",
    scoreNAAria: "Kundli score not available yet",
    leadTwo: (amount: string, n: number) =>
      `${amount} went to ${n} ${n === 1 ? "habit" : "habits"}, led by {a} and {b}.`,
    leadOne: (amount: string, n: number) =>
      `${amount} went to ${n} ${n === 1 ? "habit" : "habits"}, led by {a}.`,
    profitClean: (pct: number) => `Profitable period. Charges took ${pct}% of your gross profit.`,
    profitLeak: (amount: string) => `Profitable, but {a} cost you ${amount}.`,
    topLeaksTwo: "Most of the damage came from {a} and {b}.",
    topLeaksOne: "Most of the damage came from {a}.",
    scoreExplain:
      "Starts at 100 and loses 10 points for every 1% of your turnover that went to these habits.",
  },

  leaks: {
    heading: "Where it leaked",
    subheading: "Biggest leak first. One trade can show up in several leaks, so don't add them up.",
    impact: "Cost",
    severity: { high: "Big leak", medium: "Medium", low: "Small" },
    lowConfidence: "Needs a bit more data",
    showTrades: "See which trades",
    seeTrades: (n: number) => `See the ${n} ${n === 1 ? "trade" : "trades"}`,
    hideTrades: "Hide",
    noEvidence: "This applies to every trade.",
    moreTrades: (n: number) => `+${n} more trades`,
    hidden: (n: number, min: number) =>
      `Leaks need at least ${min} round trips. You have ${n}, so we're showing stats only.`,
    none: "No clear leaks in this data.",
  },

  stats: {
    heading: "Numbers",
    winRate: "Win rate",
    winsLosses: (w: number, l: number) => `${w} wins · ${l} losses`,
    avgWinLoss: "Avg win vs avg loss",
    expectancy: "Average per trade",
    maxDrawdown: "Max drawdown",
    charges: "Total charges",
    bestDay: "Best day",
    worstDay: "Worst day",
    cePe: "CE vs PE",
    expiryVsNormal: "Expiry day vs normal day",
    expiry: "Expiry",
    normal: "Normal",
    winShort: "Win",
    lossShort: "Loss",
    ce: "CE",
    pe: "PE",
    none: "—",
  },

  charts: {
    heading: "By the hour",
    slotsNote: (min: number) => `Net P&L by entry time, in ${min}-minute slots (IST).`,
    equityHeading: "Running total",
    equityNote: "Net P&L added up after each round trip.",
    equity: "Cumulative net P&L",
    equityX: "Trade number",
    equityY: "Net P&L (₹)",
    slots: "Net P&L by time slot",
    slotsX: "Entry time (IST)",
    slotsY: "Net P&L (₹)",
    tripN: (n: number) => `Trade #${n}`,
    tripsInSlot: (n: number) => `${n} trades`,
  },

  trueCost: {
    heading: "The true cost",
    gross: "Gross P&L",
    charges: "Charges",
    net: "Net P&L",
    line: (charges: string, net: string, profit: boolean) =>
      `You paid ${charges} in charges and ${profit ? "made" : "lost"} ${net}.`,
    breakdown: "Charges breakdown",
    components: {
      brokerage: "Brokerage",
      stt: "STT",
      exchangeTxn: "Exchange txn",
      sebi: "SEBI fee",
      stampDuty: "Stamp duty",
      gst: "GST",
      total: "Total",
    },
    openCharges: (amount: string) =>
      `${amount} of this is on orders for open positions, not yet counted in net P&L.`,
    exercisedStt: "Extra STT on exercised options is not included.",
    notIncluded: "DP charges and call & trade fees are not included either.",
  },

  trips: {
    heading: "All round trips",
    show: (n: number) => `See all ${n} round trips`,
    symbol: "Symbol",
    side: "Side",
    qty: "Qty",
    entry: "Entry",
    exit: "Exit",
    held: "Held",
    gross: "Gross",
    charges: "Charges",
    net: "Net",
    long: "LONG",
    short: "SHORT",
    expiredBadge: "Held to expiry · ₹0 assumed",
    approxMark: "approx",
  },

  open: {
    heading: "Open / carried forward",
    note: "No exit in this file, so not included in P&L.",
    onlyOpenTitle: "All positions are still open",
    onlyOpenBody: "Nothing in this file was closed, so there's no P&L or leaks to show yet.",
    avgEntry: "Avg entry",
    since: "Since",
    pastExpiry: "Past expiry",
  },

  notes: {
    heading: "Please note",
    chargesApprox: "Charges on older trades are approximate",
    heldToExpiry:
      "Held to expiry: if it was ITM, actual P&L and charges will differ (exercise STT + brokerage).",
    heldToExpiryList: (symbols: string) => `These positions: ${symbols}`,
    method:
      "Trades are matched FIFO (one round trip = position from zero back to zero). Charges are per executed order, then split by quantity.",
    issues: (errors: number, warnings: number) => `${errors} rows skipped · ${warnings} warnings`,
    row: (n: number) => `Row ${n}`,
    file: "File",
  },

  breakeven: {
    heading: "Break-even meter",
    below: (need: number, have: number) =>
      `You need ${need}% wins to break even. You have ${have}%.`,
    above: (pts: number, need: number, have: number) =>
      `You're ${pts} ${pts === 1 ? "point" : "points"} above break-even: you need ${need}% wins and have ${have}%.`,
    at: (pct: number) => `You're right at break-even: you need ${pct}% wins and have ${pct}%.`,
    belowTag: (pts: number) => `${pts} ${pts === 1 ? "point" : "points"} below`,
    aboveTag: (pts: number) => `${pts} ${pts === 1 ? "point" : "points"} above`,
    atTag: "at break-even",
    needed: (p: number) => `Needed ${p}%`,
    you: (p: number) => `You ${p}%`,
    scaleLabel: (need: number, have: number, rel: string) =>
      `Win rate scale from 0 to 100%. Needed ${need}%, you ${have}%: ${rel}.`,
    averages: (win: string, loss: string, payoff: string) =>
      `Average win ${win} vs average loss ${loss} (payoff ${payoff})`,
    needWin: (amount: string) =>
      `At your current win rate, your average win would need to be ${amount}.`,
    basisLabel: "P&L basis",
    net: "Net",
    gross: "Gross",
    basisNote: { net: "After charges.", gross: "Before charges." },
    lowConfidence: "Needs a bit more data (need 20+ closed trades)",
    noWins: "No winning trades yet, so there is no break-even win rate to show.",
    noLosses:
      "No losing trades: every closed trade made money, so there is nothing to break even against.",
    empty: "No closed trades with a profit or loss yet.",
    scratches: (n: number) =>
      `${n} ${n === 1 ? "trade" : "trades"} closed at exactly ₹0 ${n === 1 ? "is" : "are"} left out.`,
  },

  tilt: {
    heading: "Tilt meter",
    levels: {
      steady: "Steady",
      some: "Some tilt",
      high: "High tilt",
      not_enough_data: "Not enough data",
    },
    answer: (ratio: string, gap: string) =>
      `After a loss you trade ${ratio}× bigger, and come back in ${gap}.`,
    steady: "You stay steady after losses.",
    minutes: (n: number) => `${n} ${n === 1 ? "minute" : "minutes"}`,
    notEnough: (after: number, base: number, min: number) =>
      `Not enough to judge yet: ${after} trades came right after a loss and ${base} didn't. We need at least ${min} of each.`,
    normal: "Normal trade",
    afterLoss: "After a loss",
    barValue: (amount: string, n: number) =>
      `${amount} median · ${n} ${n === 1 ? "trade" : "trades"}`,
    barsAria: (normal: string, after: string) =>
      `Median trade size: normal ${normal}, after a loss ${after}`,
    sizeNote: "Size = premium paid to open the trade (options only).",
    timeTitle: "Time to next trade",
    winTitle: "Win rate",
    vs: (after: string, normal: string) => `${after} after a loss vs ${normal} normally`,
    netTitle: "Net P&L of after-loss trades",
    none: "—",
    showExamples: "See examples",
    hideExamples: "Hide examples",
    exampleSize: (size: string, ratio: string) => `${size} · ${ratio}× your normal`,
    samePattern: (n: number) => `Same pattern as leak #${n}`,
    futures: (n: number) =>
      `${n} futures ${n === 1 ? "trade is" : "trades are"} left out of the size comparison: lot sizes aren't known, and a future's value can't be compared with option premium.`,
  },

  pro: {
    eyebrow: "Plans",
    title: "Free today. Pro soon.",
    tableLabel: "Free and Pro features",
    featureCol: "Feature",
    free: "Free",
    freeSub: "₹0, always",
    pro: "Pro",
    proSub: "Price · soon",
    features: {
      leak_report: "Leak report",
      what_if: "What-if simulator",
      meters: "Break-even and tilt meters",
      share_card: "Share card",
      rule_tracker: "Monthly rule tracker",
      history: "Month vs month history",
      loss_alerts: "Live loss-limit alerts",
      weekly_review: "Hinglish weekly review",
      multi_account: "Multiple broker accounts",
      pdf_export: "PDF report export",
    },
    included: "Included",
    notIncluded: "Not included",
    footnote: "Free features stay free when Pro launches.",
    usingIt: "You're using it",
    interested: "I'm interested",
    onList: "✓ You're on the list",
    note: "Interest only: there is nothing to buy, no payment and no login. Tapping sends only your language and the link you came from, never your trades.",
    collapsed: "Pro coming soon · see what's planned",
    headerLink: "Pro",
  },

  whatIf: {
    heading: "What if you had rules?",
    subheading:
      "Turn on a rule and see what your own trades would have made. We only remove trades you took; nothing is invented and no market data is used.",
    rulesLabel: "Rules",
    rules: {
      dailyLossCapPaise: { pre: "Stop for the day after a loss of ₹", post: "" },
      maxTradesPerDay: { pre: "At most", post: "trades a day" },
      noNewTradesAfter: { pre: "No new trades after", post: "" },
      minOptionPremiumPaise: { pre: "Skip option buys under ₹", post: "premium" },
      skipExpiryDayLongOptions: { pre: "Skip option buys on their expiry day", post: "" },
      cooldownAfterLossMin: { pre: "Wait", post: "min after a losing trade" },
    },
    ruleNames: {
      dailyLossCapPaise: "Daily loss cap",
      maxTradesPerDay: "Max trades a day",
      noNewTradesAfter: "No new trades after",
      minOptionPremiumPaise: "Minimum option premium",
      skipExpiryDayLongOptions: "No expiry-day option buys",
      cooldownAfterLossMin: "Cooldown after a loss",
    },
    invalid: "Enter a valid value; this rule is off until then.",
    invalidTime: "Enter a time between 09:15 and 15:30; this rule is off until then.",
    suggested: "Use suggested rules",
    noSuggestions: "No suggested rules: none of the leaks they fix showed up.",
    reset: "Reset",
    actual: "Actual",
    withRules: "With your rules",
    off: "Turn on a rule to replay your trades with it.",
    same: "Same result: these rules don't skip any of your trades.",
    more: (amount: string) => `You would have kept ${amount} more.`,
    less: (amount: string) =>
      `You would have ended ${amount} lower. These rules would have cost you money.`,
    kept: "Trades kept",
    skipped: "skipped",
    winRate: "Win rate",
    drawdown: "Max drawdown",
    chartLabel: "Running net P&L, actual vs with your rules",
    honesty:
      "Rules picked after seeing your results always look good. Test them on your next month.",
    showSkipped: (n: number) => `Which trades were skipped? (${n})`,
    hideSkipped: "Hide skipped trades",
    groupTotal: (n: number, amount: string) =>
      `${n} ${n === 1 ? "trade" : "trades"} · net ${amount}`,
  },

  footer: {
    privacy: "Your trades never leave your phone/laptop. No server, no login.",
    disclaimer: "Not investment advice. Only an analysis of your past trades.",
    reset: "Upload a new file",
    working: "What's working",
    workingSlot: (slot: string, amount: string) => `Trades entered at ${slot} made ${amount}.`,
    workingNone: "No time slot is net positive yet.",
  },

  header: {
    newFile: "New file",
    shareCard: "Share card",
    trips: (n: number) => `${n} round ${n === 1 ? "trip" : "trips"}`,
    switchTo: "Switch language",
  },

  card: {
    heading: "Share your Kundli",
    subheading: "The image is made on your device. Nothing is uploaded.",
    hideAmounts: "Hide ₹ amounts",
    hideAmountsHint: "Shows only %, score and badges",
    size: "Size",
    sizes: { portrait: "Post 4:5", story: "Story 9:16" },
    preview: "Share card preview",
    download: "Download",
    share: "Share",
    copyLink: "Copy link",
    copied: "Link copied",
    copyFailed: "Couldn't copy. Link: ",
    working: "Making the image...",
    failed: "Couldn't make the image. Please try again.",
    shareTitle: "My Trade Kundli",
    shareText: "I checked my Trade Kundli. See yours for free:",
    score: "Kundli score",
    winRate: "Win rate",
    trips: "Round trips",
    net: "Net P&L",
    badgesTitle: "My trading habits",
    noBadges: (min: number) => `Badges unlock after ${min}+ round trips`,
    cta: "See your kundli for free",
    punchLeakAmount: (amount: string, n: number) =>
      `${amount} lost to just ${n} ${n === 1 ? "habit" : "habits"}.`,
    punchLeakPct: (pct: number, n: number) =>
      `${n} bad ${n === 1 ? "habit" : "habits"} showed up in ${pct}% of trades.`,
    punchClean: "No big bad habits. Solid discipline!",
    punchFew: (n: number) => `Only ${n} round trips so far. Full kundli soon!`,
    breakeven: (need: number, have: number) => `Needs ${need}% · Has ${have}%`,
    breakevenLabel: "Break-even",
    tilt: (level: string) => `Tilt: ${level}`,
    tiltLevels: { steady: "Steady", some: "Some", high: "High" },
    lowConfidence: "low data",
    badges: {
      leak: {
        revenge: "Revenge trader",
        bad_hours: (slot: string) => `Trouble at ${slot}`,
        expiry_otm: "Expiry day gambler",
        holding_losers: "Holds on to losers",
        overtrading: "Trade machine",
        charges_drag: "Broker's favourite",
      },
      clean: {
        revenge: "Disciplined",
        bad_hours: "Good timing",
        expiry_otm: "Expiry restraint",
        holding_losers: "Cuts losses fast",
        overtrading: "Picky trader",
        charges_drag: "Charges in control",
      },
    },
  },

  nav: {
    home: "Home",
    howTo: "How to download your tradebook",
    privacy: "Privacy",
    disclaimer: "Disclaimer",
    back: "Back to upload",
    main: "Site links",
  },

  landing: {
    headline: "See your trading kundli",
    subline: "Find out where your money leaks. Free. No login.",
    stepsLabel: "How it works",
    steps: [
      { title: "Download CSV from Console", body: "Zerodha Console → Reports → Tradebook → F&O" },
      { title: "Upload", body: "The file is read right here in your browser and goes nowhere" },
      { title: "Kundli", body: "Leaks, rupee impact, score and a share card" },
    ],
    howToLink: "Step-by-step guide",
    demo: "See a demo",
    demoHint: "No file handy? See a full report from a synthetic (made-up) tradebook.",
    previewTitle: "Sample Kundli",
    previewAlt:
      "Sample Kundli card from the synthetic demo tradebook: score 62 out of 100, three habits: holds on to losers, trouble at 9:15–9:45 AM, revenge trader.",
  },

  howTo: {
    metaTitle: "How to download your Zerodha tradebook",
    title: "How to download your Zerodha F&O tradebook",
    intro:
      "TradeKundli needs the F&O tradebook CSV from Zerodha Console. Not the P&L report: the tradebook.",
    zerodha: "Zerodha",
    steps: [
      "Open console.zerodha.com and log in with your Kite user ID.",
      "In the top menu, go to Reports → Tradebook.",
      "Pick the Futures & Options (F&O) segment.",
      "Pick the date range you want analysed.",
      "When the results show, download the CSV.",
      "Come back here and upload that .csv file.",
    ],
    tipsTitle: "Keep in mind",
    tips: [
      "Only a .csv file works, not Excel (.xlsx) or PDF.",
      "It must be the F&O tradebook, not equity.",
      "If you upload the P&L report we'll tell you; it has to be the tradebook.",
      "The file never leaves your device.",
    ],
    others: "Other brokers",
    othersNote: "Only Zerodha for now. More brokers are on the way.",
    brokers: ["Upstox", "Angel One", "Groww", "Dhan", "Fyers"],
    comingSoon: "Coming soon",
    cta: "Go to upload",
  },

  privacy: {
    metaTitle: "Privacy",
    title: "Privacy: your trades stay with you",
    sections: [
      {
        h: "Where does your file go? Nowhere.",
        p: "The CSV is read inside your browser, on your phone or laptop. Parsing, trade matching, charges, leaks and the share image are all made there. This site is just static files: there is no server of ours that could receive your file.",
      },
      {
        h: "What we never see",
        p: "Your symbols, prices, quantities, trade IDs, order IDs, P&L or charges: none of it reaches us. No login, no database, no cookies.",
      },
      {
        h: "Not just a promise: a technical lock",
        p: "The site's Content-Security-Policy only lets the browser talk to this site and the analytics host. Before every release an automated test uploads a demo file and checks that no network request carries any symbol, price or trade ID.",
      },
      {
        h: "Share image",
        p: "The Kundli card is made on your device. When you share it, it goes to the app you pick, not to us.",
      },
    ],
    analyticsTitle: "Analytics: the only things we count",
    analyticsIntro:
      "We use Plausible (cookie-less analytics) to count only the anonymous events below. No event contains an amount, symbol, price or trade detail.",
    events: {
      upload_started: "An upload started (file or demo)",
      upload_failed: "An upload failed, reason code only (e.g. pnl_report)",
      report_viewed: "A report was shown, trip range only (e.g. 10-50)",
      card_generated: "A share image was made (size, whether amounts were hidden)",
      card_shared: "It was shared through the share sheet",
      language_toggled: "The language was switched",
      pageview: "A page was opened (a visit), plus which link you came from (ref, e.g. tg_group1)",
      feedback_submitted: "Feedback was given, rating only (yes / partly / wrong)",
      feature_requested: "A feature chip was tapped, feature name only",
      updates_signup: "Someone signed up for updates, channel only (email or whatsapp)",
      pro_interest: 'Someone tapped "I\'m interested" on the Pro plans, language only',
    },
    refNote:
      "Each event carries only a 'ref' code (the link you came from, e.g. ?ref=reel_12), so we can see which channel works. It lives only in this browser tab's session.",
    formsTitle: "Feedback and updates",
    formsBody:
      "The feedback box under the report is optional. If you send it, only your rating, your own text and the names of the leaks shown (like revenge) go to a Formspree form; no amounts, symbols or trades. A number/email given in 'Send me updates' is saved in a separate request, only with your consent, and is never linked to trade data. To be removed, just reply to any update. Tapping \"I'm interested\" on the Pro plans sends only the type (pro_interest), the link you came from, your language and the time to the same form service; there is no payment and nothing to buy.",
    analyticsOff:
      "Autocapture, session recording and person profiles are off. The site works fully even if analytics is blocked.",
  },

  disclaimer: {
    metaTitle: "Disclaimer",
    title: "Disclaimer",
    points: [
      "This is not investment advice. TradeKundli only analyses your past trades. It never tells you what to buy or sell.",
      "We are not a SEBI-registered investment adviser or research analyst.",
      "Calculations may differ from your broker's statements. Charges are estimated from published rates; rounding, rate changes and broker-specific fees can make them differ. Your contract notes and Console P&L are final.",
      "STT on exercised options is not included. Options held to expiry are treated as closed at ₹0; if they were ITM, the actual P&L and charges will differ.",
      "DP charges, call & trade fees, interest and penalties are not included.",
      "Do not use this report for tax filing. Use your CA's or broker's tax P&L.",
    ],
  },

  beta: {
    heading: "This is a beta: tell us what you think",
    privacyNote:
      "Nothing you send here includes your trades, amounts or symbols. Only your answer and the names of the leaks shown above (like revenge, bad_hours).",
    feedbackTitle: "Did the Kundli feel right?",
    ratings: { yes: "Yes, spot on", partly: "Partly right", wrong: "It's wrong" },
    textLabel: "Anything else? (optional)",
    textHint: "Please don't write your trades, amounts or account details.",
    charsLeft: (n: number) => `${n} characters left`,
    send: "Send",
    sending: "Sending...",
    thanks: "Thanks! We got your feedback.",
    failed: "Couldn't send. Please try again in a bit.",
    featuresTitle: "Want a new feature?",
    featuresHint: "Tap what you want. Only the feature name is counted.",
    features: {
      auto_sync: "Auto-sync with broker",
      monthly_comparison: "Monthly comparison",
      tax_report: "Tax / turnover report",
      whatsapp_alerts: "WhatsApp alerts",
      other_brokers: "Other brokers",
    },
    featureNoted: "Noted!",
    updatesTitle: "Send me updates",
    updatesHint:
      "We'll tell you when new features land. This contact is saved separately, never with your trades or report.",
    contactLabel: "WhatsApp number or email",
    contactPlaceholder: "98765 43210 or name@email.com",
    contactInvalid: "Enter a valid WhatsApp number (10 digits) or email.",
    consent:
      "I allow TradeKundli to send product updates to this number/email. I can opt out any time.",
    subscribe: "Send me updates",
    subscribed: "Done! You'll get updates.",
  },
};

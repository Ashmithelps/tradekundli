// Hinglish: Hindi in Roman script, the way traders talk. No Devanagari.
// Every UI string lives here (and in en.ts with the same shape).

export const hi = {
  meta: { appName: "TradeKundli", tagline: "Apne trades ki kundli dekho." },
  lang: { label: "Bhasha", hi: "Hinglish", en: "English" },

  upload: {
    title: "Apna Zerodha F&O tradebook daalo",
    subtitle: "CSV drop karo, 10 second mein pata chalega paisa kahan leak ho raha hai.",
    drop: "CSV yahan drop karo",
    or: "ya",
    choose: "File choose karo",
    limits: ".csv · max 20 MB",
    howTo: "Kahan milega? Console → Reports → Tradebook → Segment: F&O → CSV download",
    privacy: "Aapke trades aapke phone/laptop se bahar nahi jaate.",
    dragging: "Chhod do, hum dekh lete hain",
  },

  loading: "Kundli ban rahi hai...",

  problems: {
    title: "Ye file nahi chalegi",
    not_csv: "Sirf .csv file chalegi. Console → Reports → Tradebook se F&O CSV download karo.",
    empty_file: "Ye file khaali hai.",
    too_big: "File 20 MB se badi hai. Chhoti date range ka tradebook try karo.",
    pnl_report:
      "Ye P&L report lag raha hai. Console → Reports → Tradebook se F&O CSV download karke upload karo.",
    unknown_format:
      "Ye Zerodha tradebook CSV nahi lag raha. Console → Reports → Tradebook se F&O CSV download karke upload karo.",
    no_rows: "Is file mein koi trade nahi mila.",
    no_valid_trades:
      "Is file ki ek bhi row sahi se padhi nahi ja saki. Neeche dekho kya gadbad hai.",
    read_failed: "File padh nahi paaye. Kya ye sahi CSV hai?",
    tryAgain: "Doosri file try karo",
  },

  hero: {
    netLabel: "Net P&L",
    afterCharges: "charges ke baad",
    leakLine: (amount: string, n: number) =>
      `${amount} sirf ${n} ${n === 1 ? "aadat" : "aadaton"} se gaya.`,
    noLeakLine: "Koi badi galat aadat nahi mili. Badhiya!",
    fewTripsLine: (n: number, min: number) =>
      `Abhi sirf ${n} round trips hain. Aadatein pakadne ke liye kam se kam ${min} chahiye.`,
    period: "Period",
    trips: "Round trips",
    score: "Kundli score",
    scoreAria: (score: number) => `Kundli score ${score} out of 100`,
    scoreHint: "100 = koi leak nahi",
    scoreNA: "10+ trips ke baad",
    scoreNAAria: "Kundli score abhi nahi bana",
    leadTwo: (amount: string, n: number) =>
      `${amount} ${n} ${n === 1 ? "aadat" : "aadaton"} mein gaya, sabse zyada {a} aur {b} mein.`,
    leadOne: (amount: string, n: number) =>
      `${amount} ${n} ${n === 1 ? "aadat" : "aadaton"} mein gaya, sabse zyada {a} mein.`,
    profitClean: (pct: number) =>
      `Profit wala period. Charges ne aapke gross profit ka ${pct}% le liya.`,
    profitLeak: (amount: string) => `Profit mein ho, lekin {a} ne ${amount} kha liye.`,
    topLeaksTwo: "Sabse zyada nuksaan {a} aur {b} se hua.",
    topLeaksOne: "Sabse zyada nuksaan {a} se hua.",
    scoreExplain:
      "100 se shuru hota hai. Aapke turnover ka har 1% jo in aadaton mein gaya, us par 10 points kam.",
  },

  leaks: {
    heading: "Paisa kahan leak hua",
    subheading:
      "Sabse bada leak sabse upar. Ek trade kai leaks mein aa sakta hai, isliye inko jodo mat.",
    impact: "Nuksaan",
    severity: { high: "Bada leak", medium: "Medium", low: "Chhota" },
    lowConfidence: "Thoda aur data chahiye",
    showTrades: "Dekho kaunse trades",
    seeTrades: (n: number) => `Dekho kaunse ${n} trades`,
    hideTrades: "Chhupao",
    noEvidence: "Ye har trade par lagta hai.",
    moreTrades: (n: number) => `+${n} aur trades`,
    hidden: (n: number, min: number) =>
      `Leaks dekhne ke liye kam se kam ${min} round trips chahiye. Abhi ${n} hain, isliye sirf stats dikha rahe hain.`,
    none: "Is data mein koi clear leak nahi mila.",
  },

  stats: {
    heading: "Numbers",
    winRate: "Win rate",
    winsLosses: (w: number, l: number) => `${w} jeet · ${l} haar`,
    avgWinLoss: "Avg jeet vs avg haar",
    expectancy: "Har trade ka average",
    maxDrawdown: "Max drawdown",
    charges: "Total charges",
    bestDay: "Sabse accha din",
    worstDay: "Sabse bura din",
    cePe: "CE vs PE",
    expiryVsNormal: "Expiry din vs normal din",
    expiry: "Expiry",
    normal: "Normal",
    winShort: "Jeet",
    lossShort: "Haar",
    ce: "CE",
    pe: "PE",
    none: "—",
  },

  charts: {
    heading: "Ghante ke hisaab se",
    slotsNote: (min: number) =>
      `Entry time ke hisaab se net P&L, ${min} minute ke slots mein (IST).`,
    equityHeading: "Chalta hua total",
    equityNote: "Har round trip ke baad ka jod kar net P&L.",
    equity: "Cumulative net P&L",
    equityX: "Trade number",
    equityY: "Net P&L (₹)",
    slots: "Time slot ke hisaab se net P&L",
    slotsX: "Entry time (IST)",
    slotsY: "Net P&L (₹)",
    tripN: (n: number) => `Trade #${n}`,
    tripsInSlot: (n: number) => `${n} trades`,
  },

  trueCost: {
    heading: "Asli kharcha",
    gross: "Gross P&L",
    charges: "Charges",
    net: "Net P&L",
    line: (charges: string, net: string, profit: boolean) =>
      `Aapne ${charges} charges diye aur ${net} ${profit ? "kamaya" : "gawaya"}.`,
    breakdown: "Charges ka hisaab",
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
      `Isme ${amount} khuli positions ke orders ka hai, jo net P&L mein abhi nahi gina.`,
    exercisedStt: "Exercised options ka extra STT shamil nahi hai.",
    notIncluded: "DP charges aur call & trade fees bhi shamil nahi.",
  },

  trips: {
    heading: "Saare round trips",
    show: (n: number) => `Saare ${n} round trips dekho`,
    symbol: "Symbol",
    side: "Side",
    qty: "Qty",
    entry: "Entry",
    exit: "Exit",
    held: "Kitni der",
    gross: "Gross",
    charges: "Charges",
    net: "Net",
    long: "LONG",
    short: "SHORT",
    expiredBadge: "Expiry tak · ₹0 maana",
    approxMark: "approx",
  },

  open: {
    heading: "Open / carried forward",
    note: "Inka exit is file mein nahi hai, isliye P&L mein shamil nahi.",
    onlyOpenTitle: "Saari positions abhi khuli hain",
    onlyOpenBody:
      "Is file mein koi bhi position band nahi hui, isliye P&L ya leaks abhi nahi bana sakte.",
    avgEntry: "Avg entry",
    since: "Kab se",
    pastExpiry: "Expiry nikal gayi",
  },

  notes: {
    heading: "Dhyan dein",
    chargesApprox: "Purane trades ke charges approx hain",
    heldToExpiry:
      "Expiry tak hold kiya — agar ITM tha toh actual P&L aur charges alag honge (exercise STT + brokerage).",
    heldToExpiryList: (symbols: string) => `Ye positions: ${symbols}`,
    method:
      "Trades FIFO se match kiye (ek round trip = position zero se zero tak). Charges har executed order par, phir quantity ke hisaab se baante.",
    issues: (errors: number, warnings: number) => `${errors} rows chhodi · ${warnings} warnings`,
    row: (n: number) => `Row ${n}`,
    file: "File",
  },

  breakeven: {
    heading: "Break-even meter",
    below: (need: number, have: number) =>
      `Break-even ke liye ${need}% jeet chahiye. Aapki ${have}% hai.`,
    above: (pts: number, need: number, have: number) =>
      `Aap break-even se ${pts} points upar ho: chahiye ${need}% jeet, aapki ${have}% hai.`,
    at: (pct: number) =>
      `Aap bilkul break-even pe ho: chahiye ${pct}% jeet, aapki bhi ${pct}% hai.`,
    belowTag: (pts: number) => `${pts} points neeche`,
    aboveTag: (pts: number) => `${pts} points upar`,
    atTag: "break-even pe",
    needed: (p: number) => `Chahiye ${p}%`,
    you: (p: number) => `Aap ${p}%`,
    scaleLabel: (need: number, have: number, rel: string) =>
      `Win rate scale 0 se 100% tak. Chahiye ${need}%, aapki ${have}%: ${rel}.`,
    averages: (win: string, loss: string, payoff: string) =>
      `Average jeet ${win} vs average haar ${loss} (payoff ${payoff})`,
    needWin: (amount: string) =>
      `Aapke abhi ke win rate pe, average jeet ${amount} honi chahiye thi.`,
    basisLabel: "P&L basis",
    net: "Net",
    gross: "Gross",
    basisNote: { net: "Charges ke baad.", gross: "Charges se pehle." },
    lowConfidence: "Thoda aur data chahiye (need 20+ closed trades)",
    noWins: "Abhi tak koi jeet wala trade nahi, isliye break-even win rate nahi ban sakta.",
    noLosses: "Koi loss wala trade nahi: har closed trade mein paisa bana.",
    empty: "Abhi koi profit ya loss wala closed trade nahi hai.",
    scratches: (n: number) => `${n} trades bilkul ₹0 pe band hue, unhe gina nahi.`,
  },

  tilt: {
    heading: "Tilt meter",
    levels: {
      steady: "Steady",
      some: "Thoda tilt",
      high: "High tilt",
      not_enough_data: "Data kam hai",
    },
    answer: (ratio: string, gap: string) =>
      `Loss ke baad aap ${ratio}× bada trade lete ho, aur ${gap} mein wapas aa jaate ho.`,
    steady: "Loss ke baad bhi aap steady rehte ho.",
    minutes: (n: number) => `${n} minute`,
    notEnough: (after: number, base: number, min: number) =>
      `Abhi kehna mushkil hai: ${after} trades loss ke turant baad the aur ${base} normal. Dono mein kam se kam ${min} chahiye.`,
    normal: "Normal trade",
    afterLoss: "Loss ke baad",
    barValue: (amount: string, n: number) => `${amount} median · ${n} trades`,
    barsAria: (normal: string, after: string) =>
      `Median trade size: normal ${normal}, loss ke baad ${after}`,
    sizeNote: "Size = trade kholne mein diya premium (sirf options).",
    timeTitle: "Agla trade kitni der mein",
    winTitle: "Win rate",
    vs: (after: string, normal: string) => `loss ke baad ${after}, normal ${normal}`,
    netTitle: "Loss ke baad wale trades ka net P&L",
    none: "—",
    showExamples: "Examples dekho",
    hideExamples: "Examples chhupao",
    exampleSize: (size: string, ratio: string) => `${size} · normal ka ${ratio}×`,
    samePattern: (n: number) => `Leak #${n} wala hi pattern`,
    futures: (n: number) =>
      `${n} futures trades size comparison mein nahi gine: lot size pata nahi, aur future ki value option premium se compare nahi hoti.`,
  },

  pro: {
    eyebrow: "Plans",
    title: "Aaj free. Pro jaldi.",
    tableLabel: "Free aur Pro features",
    featureCol: "Feature",
    free: "Free",
    freeSub: "₹0, hamesha",
    pro: "Pro",
    proSub: "Price · jaldi",
    features: {
      leak_report: "Leak report",
      what_if: "What-if simulator",
      meters: "Break-even aur tilt meter",
      share_card: "Share card",
      rule_tracker: "Monthly rule tracker",
      history: "Mahine vs mahine history",
      loss_alerts: "Live loss-limit alerts",
      weekly_review: "Hinglish weekly review",
      multi_account: "Kai broker accounts",
      pdf_export: "PDF report export",
    },
    included: "Included",
    notIncluded: "Included nahi",
    footnote: "Pro aane par bhi free features free hi rahenge.",
    usingIt: "Aap use kar rahe ho",
    interested: "Main interested hoon",
    onList: "✓ Aap list mein ho",
    note: "Sirf interest: abhi kuch kharidna nahi, koi payment nahi, koi login nahi. Tap karne par sirf aapki bhasha aur jis link se aaye wo jaata hai, trades kabhi nahi.",
    collapsed: "Pro jaldi aa raha hai · dekho kya plan hai",
    headerLink: "Pro",
  },

  whatIf: {
    heading: "Agar rules hote toh?",
    subheading:
      "Rule on karo aur dekho aapke apne trades se kya banta. Hum sirf aapke liye gaye trades hatate hain; koi naya trade nahi banate, market data use nahi hota.",
    rulesLabel: "Rules",
    rules: {
      dailyLossCapPaise: { pre: "Din ka loss ₹", post: "ho jaaye toh us din band" },
      maxTradesPerDay: { pre: "Din mein max", post: "trades" },
      noNewTradesAfter: { pre: "Iske baad naya trade nahi:", post: "" },
      minOptionPremiumPaise: { pre: "₹", post: "se saste option mat khareedo" },
      skipExpiryDayLongOptions: { pre: "Expiry wale din us option ko mat khareedo", post: "" },
      cooldownAfterLossMin: { pre: "Loss wale trade ke baad", post: "min ruko" },
    },
    ruleNames: {
      dailyLossCapPaise: "Daily loss limit",
      maxTradesPerDay: "Din mein max trades",
      noNewTradesAfter: "Time ke baad trade nahi",
      minOptionPremiumPaise: "Minimum option premium",
      skipExpiryDayLongOptions: "Expiry din option buy nahi",
      cooldownAfterLossMin: "Loss ke baad break",
    },
    invalid: "Sahi value daalo; tab tak ye rule band hai.",
    invalidTime: "09:15 se 15:30 ke beech ka time daalo; tab tak ye rule band hai.",
    suggested: "Suggested rules lagao",
    noSuggestions: "Koi suggested rule nahi: jin leaks ke liye ye hain, wo nahi mile.",
    reset: "Reset",
    actual: "Asli",
    withRules: "Rules ke saath",
    off: "Koi rule on karo, phir aapke trades usse dobara chalenge.",
    same: "Result same hai: in rules se aapka koi trade nahi hatta.",
    more: (amount: string) => `Aap ${amount} zyada bacha lete.`,
    less: (amount: string) => `Aap ${amount} kam pe khatam karte. In rules se nuksaan hota.`,
    kept: "Trades rakhe",
    skipped: "hataye",
    winRate: "Win rate",
    drawdown: "Max drawdown",
    chartLabel: "Chalta hua net P&L, asli vs rules ke saath",
    honesty:
      "Results dekhne ke baad chune gaye rules hamesha acche dikhte hain. Agle mahine inhe test karo.",
    showSkipped: (n: number) => `Kaunse trades hate? (${n})`,
    hideSkipped: "Hate hue trades chhupao",
    groupTotal: (n: number, amount: string) => `${n} trades · net ${amount}`,
  },

  footer: {
    privacy:
      "Aapke trades aapke phone/laptop se bahar nahi jaate. Koi server nahi, koi login nahi.",
    disclaimer: "Not investment advice. Sirf aapke past trades ka analysis.",
    reset: "Naya file upload karo",
    working: "Kya kaam kar raha hai",
    workingSlot: (slot: string, amount: string) =>
      `${slot} par liye gaye trades se ${amount} bane.`,
    workingNone: "Abhi koi bhi time slot net profit mein nahi hai.",
  },

  header: {
    newFile: "Naya file",
    shareCard: "Card share karo",
    trips: (n: number) => `${n} round trips`,
    switchTo: "Bhasha badlo",
  },

  card: {
    heading: "Apni Kundli share karo",
    subheading: "Image aapke device par hi banti hai. Kuch bhi upload nahi hota.",
    hideAmounts: "₹ amounts chhupao",
    hideAmountsHint: "Sirf %, score aur badges dikhenge",
    size: "Size",
    sizes: { portrait: "Post 4:5", story: "Story 9:16" },
    preview: "Share card ka preview",
    download: "Download",
    share: "Share",
    copyLink: "Link copy karo",
    copied: "Link copy ho gaya",
    copyFailed: "Copy nahi hua. Link: ",
    working: "Image ban rahi hai...",
    failed: "Image nahi ban payi. Dobara try karo.",
    shareTitle: "Meri Trade Kundli",
    shareText: "Maine apni Trade Kundli dekhi. Apni kundli free mein dekho:",
    // On the card itself
    score: "Kundli score",
    winRate: "Win rate",
    trips: "Round trips",
    net: "Net P&L",
    badgesTitle: "Meri trading aadatein",
    noBadges: (min: number) => `Badges ${min}+ round trips ke baad milte hain`,
    cta: "Apni kundli free mein dekho",
    punchLeakAmount: (amount: string, n: number) =>
      `${amount} sirf ${n} ${n === 1 ? "aadat" : "aadaton"} se gaya.`,
    punchLeakPct: (pct: number, n: number) =>
      `${pct}% trades mein ${n} ${n === 1 ? "galat aadat" : "galat aadatein"} dikhi.`,
    punchClean: "Koi badi galat aadat nahi. Discipline zabardast!",
    punchFew: (n: number) => `Abhi sirf ${n} round trips. Poori kundli jald hi!`,
    breakeven: (need: number, have: number) => `Chahiye ${need}% · Hai ${have}%`,
    breakevenLabel: "Break-even",
    tilt: (level: string) => `Tilt: ${level}`,
    tiltLevels: { steady: "Steady", some: "Thoda", high: "High" },
    lowConfidence: "kam data",
    badges: {
      leak: {
        revenge: "Revenge trader",
        bad_hours: (slot: string) => `${slot} mein gadbad`,
        expiry_otm: "Expiry day gambler",
        holding_losers: "Loss pakad ke baitha",
        overtrading: "Trade machine",
        charges_drag: "Broker ka favourite",
      },
      clean: {
        revenge: "Disciplined",
        bad_hours: "Time ka pakka",
        expiry_otm: "Expiry pe sanyam",
        holding_losers: "Loss jaldi kaata",
        overtrading: "Chuninda trades",
        charges_drag: "Charges pe control",
      },
    },
  },

  nav: {
    home: "Home",
    howTo: "Tradebook kaise download karein",
    privacy: "Privacy",
    disclaimer: "Disclaimer",
    back: "Wapas upload par",
    main: "Site links",
  },

  landing: {
    headline: "Apne trades ki kundli dekho",
    subline: "Pata chalega paisa kahan leak ho raha hai. Free. Bina login.",
    stepsLabel: "Kaise kaam karta hai",
    steps: [
      { title: "Console se CSV download", body: "Zerodha Console → Reports → Tradebook → F&O" },
      { title: "Upload", body: "File isi browser mein padhi jaati hai, kahin nahi jaati" },
      { title: "Kundli", body: "Leaks, rupee impact, score aur share card" },
    ],
    howToLink: "Step-by-step guide",
    demo: "Demo dekho",
    demoHint: "File nahi hai? Ek synthetic (nakli) tradebook se poori report dekho.",
    previewTitle: "Sample Kundli",
    previewAlt:
      "Synthetic demo tradebook se bana sample Kundli card: score 62 out of 100, teen aadatein: Loss pakad ke baitha, 9:15–9:45 AM mein gadbad, Revenge trader.",
  },

  howTo: {
    metaTitle: "Zerodha tradebook kaise download karein",
    title: "Zerodha F&O tradebook kaise download karein",
    intro:
      "TradeKundli ko Zerodha Console ka F&O tradebook CSV chahiye. P&L report nahi, tradebook.",
    zerodha: "Zerodha",
    steps: [
      "console.zerodha.com kholo aur apne Kite user ID se login karo.",
      "Upar menu mein Reports → Tradebook par jao.",
      "Segment mein Futures & Options (F&O) chuno.",
      "Date range chuno, jitne time ka analysis chahiye.",
      "Results aane ke baad CSV download karo.",
      "Yahan wapas aao aur woh .csv file upload karo.",
    ],
    tipsTitle: "Dhyan rahe",
    tips: [
      "Sirf .csv file chalegi, Excel (.xlsx) ya PDF nahi.",
      "Equity nahi, F&O segment ka tradebook chahiye.",
      "P&L report upload karoge toh hum bata denge; tradebook hi chahiye.",
      "File aapke device se bahar nahi jaati.",
    ],
    others: "Doosre brokers",
    othersNote: "Abhi sirf Zerodha. Baaki brokers jald aa rahe hain.",
    brokers: ["Upstox", "Angel One", "Groww", "Dhan", "Fyers"],
    comingSoon: "Coming soon",
    cta: "Upload karne chalo",
  },

  privacy: {
    metaTitle: "Privacy",
    title: "Privacy: aapke trades aapke paas",
    sections: [
      {
        h: "Aapki file kahan jaati hai? Kahin nahi.",
        p: "CSV aapke browser mein hi padhi jaati hai, aapke phone ya laptop par. Parsing, trade matching, charges, leaks aur share image, sab wahin banta hai. Ye site sirf static files hai: hamara koi server nahi jo aapki file le sake.",
      },
      {
        h: "Hum kya nahi dekhte",
        p: "Aapke symbols, prices, quantities, trade ID, order ID, P&L ya charges: inme se kuch bhi humein nahi milta. Koi login nahi, koi database nahi, koi cookie nahi.",
      },
      {
        h: "Ye sirf vaada nahi, technical rok bhi hai",
        p: "Site ki Content-Security-Policy browser ko sirf is site aur analytics host se baat karne deti hai. Har release se pehle ek automated test demo file upload karta hai aur check karta hai ki kisi bhi network request mein koi symbol, price ya trade ID na ho.",
      },
      {
        h: "Share image",
        p: "Kundli card aapke device par banta hai. Share karoge toh woh aapke chune hue app mein jaata hai, hamare paas nahi.",
      },
    ],
    analyticsTitle: "Analytics: hum sirf ye ginte hain",
    analyticsIntro:
      "Hum Plausible (cookie-less analytics) se sirf neeche wale anonymous events ginte hain. Kisi event mein amount, symbol, price ya trade detail nahi hota.",
    events: {
      upload_started: "Upload shuru hua (file ya demo)",
      upload_failed: "Upload fail hua, sirf reason code (jaise pnl_report)",
      report_viewed: "Report dikhi, sirf trips ki range (jaise 10-50)",
      card_generated: "Share image bani (size, amounts chhupe the ya nahi)",
      card_shared: "Share sheet se share hua",
      language_toggled: "Bhasha badli",
      pageview: "Page khula (visit), aur kis link se aaye (ref, jaise tg_group1)",
      feedback_submitted: "Feedback diya, sirf rating (haan / thoda / galat)",
      feature_requested: "Feature chip tap kiya, sirf feature ka naam",
      updates_signup: "Updates ke liye sign up, sirf channel (email ya whatsapp)",
      pro_interest: 'Pro plans par "Main interested hoon" tap kiya, sirf bhasha',
    },
    refNote:
      "Har event ke saath sirf 'ref' code jaata hai (jis link se aap aaye, jaise ?ref=reel_12), taaki pata chale kaunsa channel kaam karta hai. Ye is browser tab ke session mein hi rehta hai.",
    formsTitle: "Feedback aur updates",
    formsBody:
      "Report ke neeche ka feedback box optional hai. Bhejne par sirf aapki rating, aapka likha text aur dikhe hue leaks ke naam (jaise revenge) Formspree form par jaate hain; koi amount, symbol ya trade nahi. 'Mujhe update bhejo' mein diya number/email alag request mein, aapki ijaazat ke saath hi save hota hai, aur kabhi trade data ke saath nahi joda jaata. Hatwana ho toh update message ka reply karke bol do. Pro plans par \"Main interested hoon\" tap karne par sirf type (pro_interest), jis link se aaye, aapki bhasha aur time usi form service ko jaata hai; koi payment nahi, kuch kharidna nahi.",
    analyticsOff:
      "Autocapture, session recording aur person profiles band hain. Analytics na chale tab bhi site poori chalti hai.",
  },

  disclaimer: {
    metaTitle: "Disclaimer",
    title: "Disclaimer",
    points: [
      "Ye investment advice nahi hai. TradeKundli sirf aapke past trades ka analysis dikhata hai. Kya khareedna ya bechna hai, ye kabhi nahi batata.",
      "Hum SEBI-registered investment adviser ya research analyst nahi hain.",
      "Calculations aapke broker ke statement se alag ho sakti hain. Charges published rates se estimate kiye gaye hain; rounding, rate changes aur broker ke apne fees se farak aa sakta hai. Final figure ke liye contract note aur Console P&L dekho.",
      "Exercised options ka STT shamil nahi hai. Expiry tak hold kiye options ₹0 par band maane gaye hain; ITM the toh asli P&L aur charges alag honge.",
      "DP charges, call & trade fees, interest aur penalties shamil nahi hain.",
      "Tax filing ke liye is report ka use mat karo. Apne CA ya broker ka tax P&L dekho.",
    ],
  },

  beta: {
    heading: "Beta hai, aapki raay chahiye",
    privacyNote:
      "Yahan jo bhejoge usme aapke trades, amounts ya symbols nahi jaate. Sirf aapka jawab aur upar dikhe leaks ke naam (jaise revenge, bad_hours).",
    feedbackTitle: "Kundli sahi lagi?",
    ratings: { yes: "Haan bilkul", partly: "Thoda sahi", wrong: "Galat hai" },
    textLabel: "Kuch aur batana hai? (optional)",
    textHint: "Apne trades, amounts ya account details mat likhna.",
    charsLeft: (n: number) => `${n} characters baaki`,
    send: "Bhejo",
    sending: "Bhej rahe hain...",
    thanks: "Shukriya! Aapka feedback mil gaya.",
    failed: "Bhej nahi paaye. Thodi der baad try karo.",
    featuresTitle: "Naya feature chahiye?",
    featuresHint: "Jo chahiye uspe tap karo. Sirf feature ka naam gina jaata hai.",
    features: {
      auto_sync: "Broker se auto-sync",
      monthly_comparison: "Monthly comparison",
      tax_report: "Tax / turnover report",
      whatsapp_alerts: "WhatsApp alerts",
      other_brokers: "Doosre brokers",
    },
    featureNoted: "Noted!",
    updatesTitle: "Mujhe update bhejo",
    updatesHint:
      "Naye features aane par batayenge. Ye contact alag se save hota hai, aapke trades ya report ke saath kabhi nahi.",
    contactLabel: "WhatsApp number ya email",
    contactPlaceholder: "98765 43210 ya naam@email.com",
    contactInvalid: "Sahi WhatsApp number (10 digit) ya email daalo.",
    consent:
      "Main TradeKundli ko is number/email par product updates bhejne ki ijaazat deta/deti hoon. Kabhi bhi mana kar sakta/sakti hoon.",
    subscribe: "Update bhejo",
    subscribed: "Ho gaya! Updates aate rahenge.",
  },
};

export type Dict = typeof hi;

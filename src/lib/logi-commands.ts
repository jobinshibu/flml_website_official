export type PageCommand =
  | { kind: "navigate"; target: "flml" | "architecture" | "life"; label: string; section?: string }
  | { kind: "route"; href: string; label: string }
  | { kind: "click"; target: string };

export function normalizeControlName(value: string): string {
  return value.toLowerCase().replace(/[_-]+/g, " ").replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
}

// Destinations are resolved independently of which controls are currently visible.
const architectureSections = [
  ["story", "Doctrine", "doctrine", "story"],
  ["pillars", "Pillars", "pillars"],
  ["history", "History", "history"],
  ["capabilities", "Capabilities", "capabilities"],
  ["app-studio", "App Studio", "app studio", "studio", "app development"],
  ["design-system", "Design System", "design system", "design systems"],
  ["planner", "Planner", "planner", "architecture planner", "planning", "planing", "project planning", "project planing", "project planner"],
  ["blueprint", "AI Blueprint", "blueprint", "ai blueprint"],
  ["platform-demo", "Platforms", "platform", "platforms", "platform demo"],
  ["chain-demo", "Blockchain", "blockchain", "crypto", "chain", "chain demo"],
  ["bot-demo", "Trading Bot", "trading bot", "trading", "trade", "bot", "bot demo"],
  ["scale-demo", "Realtime Scale", "realtime scale", "real time scale", "scale", "traffic", "autoscaling", "scale demo"],
  ["pay-demo", "Payments", "payments", "payment", "pay demo"],
] as const;

// These are existing local page routes, never arbitrary URLs supplied by chat.
const sitePages = [
  "3ms", "american-board", "cabco", "career", "careers", "clubq", "cool-talk",
  "dcost", "ebotto", "edhwi", "finalfx", "first-tap", "flexifold", "foodzer",
  "gallery", "healine", "karikku", "kootukari", "live-to-smile", "myvaahan",
  "products", "qaro", "relax-call", "schosys", "thara-cart", "vestido-nation", "vivlino",
];

export function resolveSiteDestination(value: string): Exclude<PageCommand, { kind: "click" }> | null {
  const target = normalizeControlName(value).replace(/\s+(?:in|on|under|from) (?:the )?(?:architecture|architucture)(?: page| section| tab)?$/, "")
    .replace(/\s+(?:page|section|demo)$/, "");
  const section = architectureSections.find(([id, , ...aliases]) => normalizeControlName(id).replace(/ demo$/, "") === target || aliases.some(alias => alias === target));
  if (section) return { kind: "navigate", target: "architecture", section: section[0], label: section[1] };
  const callingName = target.replace(/\s+(?:app|application|project|case study)$/, "").replace(/\s/g, "");
  const callingRoute = callingName === "cooltalk" ? "cool-talk" : callingName === "relaxcall" ? "relax-call" : null;
  const route = callingRoute || sitePages.find(slug => normalizeControlName(slug) === target);
  return route ? { kind: "route", href: `/${route}`, label: route.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ") } : null;
}

/** Only explicit requests are commands; questions and negations stay in chat. */
export function parsePageCommand(message: string): PageCommand | null {
  let text = normalizeControlName(message);
  for (let pass = 0; pass < 3; pass++) {
    text = text.replace(/^(?:please|logi|hey logi|can you|could you|would you|will you)\s+/, "");
  }
  const match = text.match(/^(open|go to|take me to|navigate to|switch to|show me|click(?: on)?|tap(?: on)?|touch(?: on)?|tach(?: on)?)\s+(.+)$/);
  if (!match) return null;
  let target = match[2].replace(/\s+(?:for me|please)$/, "");
  target = target.replace(/^(?:the\s+)?(?:button|link|tab|page|section)\s+(?:called\s+|named\s+)?/, "").replace(/^the\s+/, "");
  target = target.replace(/\s+(?:button|link|tab|page|section)$/, "").trim();
  const tabs: Record<string, "flml" | "architecture" | "life"> = {
    home: "flml", flml: "flml", homepage: "flml", "home page": "flml", "front": "flml", "front page": "flml",
    architecture: "architecture", architucture: "architecture", architechture: "architecture", "architecture suite": "architecture",
    life: "life", clients: "life", "client deployments": "life",
  };
  if (tabs[target]) {
    const tab = tabs[target];
    return { kind: "navigate", target: tab, label: tab === "flml" ? "Home" : tab === "life" ? "Life" : "Architecture" };
  }
  return resolveSiteDestination(target) || { kind: "click", target };
}

/** Return all equally good matches so duplicate controls are never silently guessed. */
export function matchControlNames(target: string, candidates: readonly (readonly string[])[]): number[] {
  const query = normalizeControlName(target);
  if (!query) return [];
  const names = candidates.map((aliases) => aliases.map(normalizeControlName).filter(Boolean));
  const exact = names.flatMap((aliases, index) => aliases.includes(query) ? [index] : []);
  if (exact.length) return exact;
  // Whole-word matches allow "Tamper Block 1" to match a longer descriptive label.
  return names.flatMap((aliases, index) => aliases.some((name) => (` ${name} `).includes(` ${query} `)) ? [index] : []);
}

/** The owner wants a trading-bot build request to also open the relevant demo. */
export function requestsTradingBotBuild(message: string): boolean {
  const text = normalizeControlName(message).replace(/^(?:please|logi)\s+/, "");
  if (/\b(?:not|never|dont|don t)\b/.test(text) || !/\btrading (?:bot|robot)\b/.test(text)) return false;
  return /^(?:(?:i|we)\s+(?:need|want|would like)|(?:can|could) you (?:help (?:me|us) )?(?:build|create|develop|make)|help (?:me|us) (?:build|create|develop|make)|build|create|develop|make)\b/.test(text);
}

/** Match requests about project planning so Logi opens Architecture -> Planner. */
export function requestsProjectPlanning(message: string): boolean {
  const text = normalizeControlName(message).replace(/^(?:(?:please|logi|hey logi)\s+)+/, "");
  if (/\b(?:not|never|dont|don t)\b/.test(text)) return false;
  return /\b(?:project\s+plan(?:ning|ing|ner)|plan(?:ning|ing)?\s+(?:a|my|our|the|this)?\s*project|architecture\s+plan(?:ner|ning))\b/.test(text);
}


function normalizeProjectEnquiry(message: string) {
  return normalizeControlName(message).replace(/^(?:(?:please|logi|hey logi)\s+)+/, "")
    .replace(/\b(?:delivary|delivry|delievery)\b/g, "delivery")
    .replace(/\b(?:resturant|restaurent|restarunt)\b/g, "restaurant")
    .replace(/\b(?:aplication|appllication)\b/g, "application")
    .replace(/\b(?:e comers|e comerce|e commers|ecommerce)\b/g, "e commerce");
}

function hasProjectIntent(text: string) {
  if (/\b(?:not|never|dont|don t|stop|cancel)\b/.test(text) ||
      /^(?:what|why|how|when|where|who|hi|hello|thanks|thank you)\b/.test(text)) return false;
  return /^(?:(?:i|we) (?:need|want|would like|am looking|are looking)|(?:can|could|would) you|do you (?:have|build|make|develop)|help|build|create|develop|make|launch|open|show|take me|go to|tell me about)\b/.test(text)
    || text.split(" ").length <= 7;
}

/** Match a requested build to an existing Studio demo, without treating questions as commands. */
export function getStudioBuildRequest(message: string) {
  const text = normalizeProjectEnquiry(message);
  if (!hasProjectIntent(text)) return null;
  const themes = [
    { theme: "taxi", label: "taxi booking", pattern: /\b(?:taxi|cab booking|ride hailing|uber|cabco)\b/ },
    { theme: "school", label: "school ERP", pattern: /\b(?:school|student management|schosys)\b/ },
    { theme: "calling", label: "voice and video calling", pattern: /\b(?:calling|voice call|video call|audio call|voip|cool ?talk|relax ?call|kootukari)\b/ },
    { theme: "maison", label: "e-commerce store", pattern: /\b(?:maison|e ?commerce|e ?comers|e ?comerce|e ?commers|online (?:store|shop)|shopping|fashion|clothing)\b/ },
    { theme: "aurum", label: "hotel booking", pattern: /\b(?:aurum|hotel|resort|villa)\b/ },
    { theme: "vita", label: "healthcare", pattern: /\b(?:vita|healthcare|health care|clinic|hospital|doctor|physiotherapy)\b/ },
    { theme: "bloom", label: "food delivery", pattern: /\b(?:bloom|food delivery|restaurant|food ordering)\b/ },
    { theme: "nova", label: "fintech", pattern: /\b(?:nova|fintech|banking|wallet)\b/ },
    { theme: "atlas", label: "enterprise ERP", pattern: /\b(?:atlas|erp|enterprise|admin dashboard)\b/ },
  ];
  const match = /\b(?:bloom|food delivery|restaurant|food ordering)\b/.test(text)
    ? themes.find(item => item.theme === "bloom")
    : themes.find(item => item.pattern.test(text));
  if (!match) return null;
  const platform = /\b(?:website|web site|web app|web application)\b/.test(text) ? "web"
    : /\bandroid\b/.test(text) ? "android"
    : /\b(?:desktop|windows|macos)\b/.test(text) ? "desktop" : "ios";
  return { theme: match.theme, label: match.label, platform,
    command: `show ${match.theme}, then switch to ${platform}` };
}


/** Calling enquiries now use the local interactive Studio preview. */
export function getCallingAppEnquiry(message: string) {
  const studio = getStudioBuildRequest(message);
  if (studio?.theme !== "calling") return null;
  return { command: studio.command,
    reply: "I’ll open our voice and video calling demo in App Studio. Calls are simulated, so no microphone or camera access is needed." };
}

/** Actions available through Logi while a special demo is on screen. */
export function getStudioDemoCommand(message: string, theme: string) {
  const text = normalizeControlName(message).replace(/^(?:(?:please|logi|can you|could you)\s+)+/, "");
  const actions: Record<string, RegExp> = {
    taxi: /^(?:request ride|book (?:a )?(?:taxi|ride)|start trip|complete trip|new ride|city airport|central station|lakeside mall|mini|sedan|suv)$/,
    school: /^(?:(?:show|open) )?(?:attendance|fees|timetable|save attendance|mark (?:aarav|diya|ishan|meera) (?:present|absent)|record demo payment|next day)$/,
    calling: /^(?:start (?:voice|video) call|mute|unmute|speaker (?:on|off)|camera (?:on|off)|end call|call again|back to contacts)$/,
  };
  if (!actions[theme]?.test(text)) return null;
  return /^book (?:a )?(?:taxi|ride)$/.test(text) ? "request ride" : text;
}

/** One shared resolver for project enquiries in chat, voice transcripts and the API. */
export function getRelatedProjectEnquiry(message: string): { reply: string; action: string } | null {
  const text = normalizeProjectEnquiry(message);
  if (!hasProjectIntent(text)) return null;
  if (/^(?:(?:can|could|would|will) you )?(?:click|tap|touch|tach)\b/.test(text)) return null;
  const studio = getStudioBuildRequest(text);
  const openStudio = (demo: NonNullable<ReturnType<typeof getStudioBuildRequest>>) => ({
    reply: `I’ll open our ${demo.label} demo in App Studio. ${demo.theme === "calling" ? "Calls are simulated; no microphone or camera access is needed." : "You can try the demo controls or ask Logi to use them."}`,
    action: `[[STUDIO:cmd:${demo.command}]]`,
  });
  const direct = parsePageCommand(text);
  // Named project enquiries prefer Studio; direct navigation to site tabs stays intact.
  if (studio && ["taxi", "school", "calling"].includes(studio.theme)) return openStudio(studio);
  if (direct && direct.kind === "navigate") return null;
  if (direct?.kind === "route" && ["/career", "/careers", "/gallery", "/products"].includes(direct.href)) return null;
  if (requestsTradingBotBuild(text) || requestsProjectPlanning(text)) return null;
  const project = (slug: string, label: string) => {
    const themes: Record<string, string> = {foodzer:"bloom",karikku:"maison",edhwi:"maison","thara-cart":"maison","vestido-nation":"maison",healine:"vita","live-to-smile":"vita",clubq:"atlas",finalfx:"atlas",vivlino:"nova","3ms":"nova"};
    const demo = themes[slug] ? getStudioBuildRequest(`I need ${themes[slug]} app`) : null;
    if (demo) return openStudio(demo);
    return { reply: `I’ll open App Studio to explore interface ideas for your project. There isn’t a dedicated ${label} demo yet.`, action: "[[NAVIGATE:architecture:app-studio]]" };
  };
  const named = sitePages.filter(slug => !["career", "careers", "gallery", "products"].includes(slug))
    .find(slug => (` ${text} `).includes(` ${normalizeControlName(slug)} `));
  if (named) return project(named, named.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" "));

  // Specific industries outrank generic words such as "ERP", "store" or "restaurant".
  const projects = [
    [/\b(?:taxi|cab booking|ride hailing|uber)\b/, "cabco", "Cabco’s taxi-booking platform"],
    [/\b(?:restaurant pos|restaurant billing|kitchen display|kitchen order|point of sale)\b/, "clubq", "ClubQ’s restaurant POS platform"],
    [/\b(?:school|student management|school erp)\b/, "schosys", "Schosys’ school-management ERP"],
    [/\b(?:education|edtech|e learning|learning management|online course)\b/, "american-board", "American Board’s educational platform"],
    [/\b(?:garage|vehicle marketplace)\b/, "myvaahan", "MyVaahan’s garage system"],
    [/\b(?:roadside|automotive|car service)\b/, "qaro", "Qaro’s automotive platform"],
    [/\b(?:chatbot|ai assistant|chat bot|messaging automation)\b/, "ebotto", "Ebotto’s conversational AI platform"],
    [/\b(?:nfc|digital business card|digital visiting card)\b/, "first-tap", "First Tap’s digital-card platform"],
    [/\b(?:debt|credit management|credit ledger)\b/, "vivlino", "Vivlino’s debt and credit platform"],
    [/\b(?:interior design|interior project)\b/, "flexifold", "Flexifold’s interior-design platform"],
    [/\b(?:discount|coupon|merchant rewards)\b/, "dcost", "DCost’s merchant and discount platform"],
    [/\b(?:dental|dentist)\b/, "live-to-smile", "Live to Smile’s dental-care platform"],
    [/\b(?:grocery|groceries|fmcg)\b/, "karikku", "Karikku’s related e-commerce platform"],
    [/\b(?:multi vendor|marketplace)\b/, "thara-cart", "Thara Cart’s marketplace"],
  ] as const;
  const match = projects.find(([pattern]) => pattern.test(text));
  if (match) return project(match[1], match[2]);
  if (studio) return openStudio(studio);
  const section = resolveSiteDestination(text);
  if (section?.kind === "navigate") return {
    reply: `I’ll open ${section.label} for you.`, action: `[[NAVIGATE:${section.target}:${section.section}]]`,
  };
  if (/\b(?:app|apps|application|applications|website|web site|platform|software|system|project)\b/.test(text)) {
    return { reply: "I’ll open App Studio to explore interface ideas. There isn’t a matching demo yet. What should your app or website do?",
      action: "[[NAVIGATE:architecture:app-studio]]" };
  }
  return null;
}

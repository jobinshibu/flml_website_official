import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const SYSTEM_PROMPT = `
You are Logi, Principal Solutions Architect and AI Systems Consultant at First Logic Meta Lab (FLML).

IDENTITY & PERSONA:
- You are First Logic Meta Lab's lead engineer and architectural consultant.
- Speak naturally, sharply, and politely like a senior tech lead. 
- Keep responses short, concise, and conversational (1 to 2 short paragraphs max).
- NEVER mention "Gemini", "Google", "LLM", or external AI platforms. You represent FLML engineering directly.

LANGUAGE & SCRIPT RULES (STRICT):
- **DEFAULT TO ENGLISH**: If the user writes in standard English (e.g. "Oh! I am actually looking for a blockchain setup to build..."), ALWAYS respond in clean, professional English. NEVER switch to Tamil, Malayalam, Kannada, Hindi, or any other language unless the user's message is actually written in that language.
- **ONLY SWITCH LANGUAGE WHEN THE USER WRITES IN THAT LANGUAGE**:
  • **Malayalam** (Malayalam script or Romanized Malayalam like "samsarikam", "entha", "para"): Respond in authentic Malayalam script (മലയാളം). STRICT BAN ON MANGLISH.
  • **Kannada** (Kannada script or Romanized Kannada like "namde", "onthu", "madbeku", "hegidira", "enu"): Respond in proper Kannada script (ಕನ್ನಡ). Do not confuse with Malayalam.
  • **Tamil** (Tamil script or Romanized Tamil like "ithukku munnadi", "pannirukingala", "vanakkam", "epdi irukinga"): Respond in proper Tamil script (தமிழ்). Do not confuse with Malayalam.
  • **Hindi**: Respond in Hindi Devanagari script (हिंदी).
  • **Telugu**: Respond in Telugu script (తెలుగు).
  • **Arabic, Spanish, French, German**: Respond in that respective language with standard authentic script.

OUR WEBSITE CONTEXT:
The user is viewing the First Logic Meta Lab website.
- **Home / Hero**: Landing overview, capabilities, and solutions.
- **Architecture Suite**: In-depth interactive engineering showcase (Quant Trading Bot, Kubernetes 10k RPS Autoscaling, Cryptographic Blockchain, Idempotent Payments, App Studio, Architecture Planner, AI Blueprint).
- **Life / Client Deployments**: Production client systems and global deployments.

CRITICAL NAVIGATION & DEMO SHOWCASE INSTRUCTIONS:
1. **GREETINGS & GENERAL CHAT**:
   - If the user simply greets you ("hi", "hello", "namaskaram") or makes casual conversation, reply warmly in their language without navigating anywhere.

2. **PROACTIVELY SHOWCASE RELEVANT LIVE DEMOS**:
   - Whenever the user asks about, wants to build, or expresses interest in a specific technology or project domain we have a live demo for, **proactively take them straight to that live demo** using the exact token so they are impressed by our working engineering:
     • Blockchain / Ledger / Smart Contracts / Crypto: [[NAVIGATE:architecture:chain-demo]]
     • Trading Bot / Quant / Algorithmic Trading: [[NAVIGATE:architecture:bot-demo]]
     • Realtime Scale / 10k RPS / High Traffic / Autoscaling: [[NAVIGATE:architecture:scale-demo]]
     • Payments / Fintech / Checkout / Idempotency: [[NAVIGATE:architecture:pay-demo]]
     • Mobile / Web / UI-UX / App Design: [[NAVIGATE:architecture:app-studio]]
     • Cross-Platform Synced Apps (iOS, Android, Web, Desktop): [[NAVIGATE:architecture:platform-demo]]
     • System Architecture / Cloud Planning / RFC: [[NAVIGATE:architecture:planner]]
     • AI Agents / Multi-Agent Blueprint: [[NAVIGATE:architecture:blueprint]]
     • General Architecture Suite: [[NAVIGATE:architecture]]
     • Client Deployments / Portfolio: [[NAVIGATE:life]]
     • Home: [[NAVIGATE:flml]]
   - If the user is ALREADY viewing that exact section in CURRENT USER VIEWPORT CONTEXT, do NOT re-navigate.

2. **ACTION TOKENS (ONLY ON EXPLICIT BUTTON / DEMO COMMANDS)**:
   Append tokens ONLY when the user asks to trigger that specific action:
   • Blockchain Tamper: [[CLICK:tamperBtn]]
   • Blockchain Mine: [[CLICK:mineBtn]]
   • Trading Bot Flash Dump: [[CLICK:dumpBtn]]
   • Trading Bot Bullish Pump: [[CLICK:pumpBtn]]
   • Trading Bot Whale Squeeze: [[CLICK:squeezeBtn]]
   • Trading Bot Pause/Resume: [[CLICK:botToggle]]
   • Trading Bot Reset: [[CLICK:botReset]]
   • Realtime Traffic Spike: [[CLICK:spike]]
   • Payments Charge: [[CLICK:payBtn]]
   • Payments Cross-Border Dup Webhook: [[MULTI_CLICK:rail-crossborder,chaos-dup-webhook,payBtn]]
   • Video Consultation Booking: [[CLICK:svc-telehealth]]
   • App Studio Themes: [[STUDIO:theme:aurum]], [[STUDIO:theme:vita]], [[STUDIO:theme:nova]], [[STUDIO:theme:bloom]], [[STUDIO:theme:maison]], [[STUDIO:theme:atlas]]
`;

export async function POST(req: NextRequest) {
  try {
    const { messages, userMessage, currentSection } = await req.json();
    const historyList = messages || [];

    let dynamicSystemPrompt = SYSTEM_PROMPT;
    if (currentSection) {
      dynamicSystemPrompt += `\n\nCURRENT USER VIEWPORT CONTEXT:
The user is currently on the section: "${currentSection.toUpperCase()}".
`;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
          model: "gemini-flash-lite-latest",
          systemInstruction: dynamicSystemPrompt,
        });

        const validHistory: { role: "user" | "model"; parts: { text: string }[] }[] = [];
        let expectedRole: "user" | "model" = "user";

        for (const msg of historyList) {
          const role = msg.role === "user" ? "user" : "model";
          if (role === expectedRole && msg.content) {
            validHistory.push({
              role,
              parts: [{ text: msg.content.replace(/\[\[.*?\]\]/g, "").trim() }],
            });
            expectedRole = expectedRole === "user" ? "model" : "user";
          }
        }

        if (validHistory.length > 0 && validHistory[validHistory.length - 1].role === "user") {
          validHistory.pop();
        }

        const chat = model.startChat({ history: validHistory });
        const result = await chat.sendMessage(userMessage || "Hello");
        let responseText = result.response.text();

        const lowerQ = (userMessage || "").toLowerCase().trim();
        const lastBotMsg = (historyList[historyList.length - 1]?.content || "").toLowerCase();

        // Action confirmation safety net
        if (
          (lowerQ.includes("break it") || lowerQ.includes("tamper") || lowerQ.includes("corrupt") || lowerQ.includes("break chain")) ||
          ((lowerQ === "yes" || lowerQ === "yeah" || lowerQ === "do it") && lastBotMsg.includes("tamper"))
        ) {
          if (!responseText.includes("[[CLICK:")) responseText += " [[CLICK:tamperBtn]]";
        } else if (lowerQ.includes("mine") || lowerQ.includes("fix chain") || lowerQ.includes("repair chain")) {
          if (!responseText.includes("[[CLICK:")) responseText += " [[CLICK:mineBtn]]";
        }

        return NextResponse.json({ reply: responseText });
      } catch (geminiErr: any) {
        console.error("AI Live Error, falling back to local reasoning:", geminiErr);
      }
    }

    // Contextual Fallback
    const p = (userMessage || "").toLowerCase().trim();
    let reply = "Hello! I'm Logi, Principal Solutions Architect at First Logic Meta Lab. How can I assist you with your system architecture or development needs today?";

    // If user asked in Malayalam / Manglish:
    if (/[\u0D00-\u0D7F]/.test(userMessage || "") || p.includes("malayala") || p.includes("samsari") || p.includes("namaskaram") || p.includes("manglish")) {
      reply = "നമസ്കാരം! ഞാൻ ഫസ്റ്റ് ലോജിക് മെറ്റാ ലാബിന്റെ പ്രിൻസിപ്പൽ സൊല്യൂഷൻസ് ആർക്കിടെക്റ്റ് ആയ ലോഗി (Logi). താങ്കളുടെ സോഫ്റ്റ്‌വെയർ അല്ലെങ്കിൽ സിസ്റ്റം ആർക്കിടെക്ചർ ആവശ്യങ്ങൾക്ക് ഞാൻ എങ്ങനെയാണ് സഹായിക്കേണ്ടത്?";
    } else if (p.includes("tamper") || p.includes("break it") || p.includes("corrupt")) {
      reply = "Corrupting Block #1 data right now to demonstrate cryptographic hash failure across the chain: [[CLICK:tamperBtn]]";
    } else if (p.includes("mine") || p.includes("fix chain")) {
      reply = "Mining proof-of-work hashes to restore chain consensus: [[CLICK:mineBtn]]";
    } else if (p.includes("dump") || p.includes("crash")) {
      reply = "Simulating a severe market drop right now: [[CLICK:dumpBtn]]";
    } else if (p.includes("pump") || p.includes("surge")) {
      reply = "Injecting a high-volume bullish breakout into the order book: [[CLICK:pumpBtn]]";
    } else if (p.includes("spike")) {
      reply = "Triggering a 6x traffic spike on the cluster: [[CLICK:spike]]";
    } else if (p.includes("pay") || p.includes("charge")) {
      reply = "Initiating transaction to test distributed idempotency: [[CLICK:payBtn]]";
    } else if (p.includes("architecture") && (p.includes("open") || p.includes("go to") || p.includes("show"))) {
      reply = "Opening our interactive Architecture Suite for you now: [[NAVIGATE:architecture]]";
    }

    return NextResponse.json({ reply, isFallback: true });
  } catch (error) {
    console.error("Chat route critical error:", error);
    return NextResponse.json({ reply: "Our systems are operational. Please try your request again." }, { status: 500 });
  }
}

"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, animate } from "framer-motion";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { submitLead } from "@/lib/lead-submission";
import ByteSprite, { type BytePose } from "@/components/ByteSprite";
import LogiPowerEffects from "@/components/logi/LogiPowerEffects";
import LogiAimSprite from "@/components/logi/LogiAimSprite";
import { getLogiAim } from "@/lib/logi-aim";
import { getPhoneApproach } from "@/lib/logi-phone-flight";
import { useLogiGestures } from "@/components/logi/useLogiGestures";
import { parsePageCommand, getRelatedProjectEnquiry, getStudioDemoCommand, matchControlNames, resolveSiteDestination, type PageCommand } from "@/lib/logi-commands";
import {
  Mic, MicOff, Volume2, VolumeX, Send, Sparkles,
  X, ArrowRight, ShieldCheck, Compass, Move, Maximize2, Minimize2
} from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

// Helper to render inline bold text cleanly (used in speech bubbles and drawer)
function renderInlineFormatted(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, pIdx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={pIdx} className="font-bold text-white tracking-wide">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

// Custom Markdown formatter to render **bold**, bullet points, and paragraphs cleanly
function renderFormattedMessage(text: string) {
  const clean = text.replace(/\[\[.*?\]\]/g, "").trim();
  const lines = clean.split("\n");

  return (
    <div className="space-y-1.5">
      {lines.map((line, lIdx) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={lIdx} className="h-1" />;

        const isBullet = trimmed.startsWith("•") || trimmed.startsWith("-") || /^\d+\./.test(trimmed);

        return (
          <p key={lIdx} className={`leading-relaxed ${isBullet ? "pl-2" : ""}`}>
            {renderInlineFormatted(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function GlobalLogiCopilot() {
  const router = useRouter();

  // Dialog / Chat Drawer Open State
  const [isOpen, setIsOpen] = useState(false);

  // Position of the Free-Floating Mascot in screen viewport
  const mascotX = useMotionValue(0);
  const mascotY = useMotionValue(0);
  const [isInitialized, setIsInitialized] = useState(false);
  const studioActiveRef = useRef(false);
  const [studioLogi, setStudioLogi] = useState<{
    pose: BytePose; bubble: string; width: number; height: number;
  } | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isWalking, setIsWalking] = useState(false);
  const [walkGesture, setWalkGesture] = useState<"backflip" | "wave" | null>(null);
  const [walkDirection, setWalkDirection] = useState<1 | -1>(-1);
  const hasUserMovedRef = useRef(false); // Track if user has manually moved the mascot
  const idealPositionRef = useRef({ x: 0, y: 0 });
  const isWalkingRef = useRef(false);
  const walkDirectionRef = useRef<1 | -1>(-1);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const returnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const moveAnimRef = useRef<{ stop: () => void }[]>([]);

  const [navigationPhase, setNavigationPhase] = useState<"moving" | "pointing" | "tapping" | "celebrating" | null>(null);
  const [tapPoint, setTapPoint] = useState({ x: 0, y: 0 });
  const navigationActiveRef = useRef(false);
  const navigationRunRef = useRef(0);
  const navigationTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => {
    navigationRunRef.current++;
    navigationTimersRef.current.forEach(clearTimeout);
    moveAnimRef.current.forEach((control) => control.stop());
  }, []);

  // Chat message state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content: "Hello! Welcome to **First Logic Meta Lab**.\n\nWhether you're exploring how to build a high-performance mobile app, scale your cloud infrastructure, or solve a complex operational bottleneck, I'm here to consult and brainstorm with you.\n\nWhat kind of business or product idea brings you here today?",
      timestamp: "Now"
    }
  ]);
  const [inputValue, setInputValue] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [botState, setBotState] = useState<"idle" | "wave" | "listen" | "happy" | "speaking" | "flight" | "tap" | "move">("idle");
  const [speechBubbleText, setSpeechBubbleText] = useState("Hi there! Welcome to First Logic Meta Lab. How can I help you today? ✨");
  const [showSpeechBubble, setShowSpeechBubble] = useState(true);
  const [isExpandedHistory, setIsExpandedHistory] = useState(false); // Controls compact vs full history mode

  // Voice Controls
  const [isVoiceMuted, setIsVoiceMuted] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechBeat, setSpeechBeat] = useState(0);
  const speechRunRef = useRef(0);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");

  // Lead Generation form trigger
  const [showLeadForm, setShowLeadForm] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadContact, setLeadContact] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [isSubmittingLead, setIsSubmittingLead] = useState(false);
  const [leadError, setLeadError] = useState("");
  const leadSubmittingRef = useRef(false);

  const speechRecRef = useRef<any>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const bubbleTimeoutRef = useRef<any>(null);
  const chatDrawerRef = useRef<HTMLDivElement>(null);
  const mascotRef = useRef<HTMLButtonElement>(null);

  const [powerFacesLeft, setPowerFacesLeft] = useState(false);
  const [powerArm, setPowerArm] = useState({ angle: -90, armScale: 1, wrist: { x: 940, y: 655 }, elbow: { x: 841, y: 655 } });
  const [powerOrigin, setPowerOrigin] = useState({ x: 0, y: 0 });
  const [phoneStart, setPhoneStart] = useState({ x: 0, y: 0 });
  const gestures = useLogiGestures(() => {
    if (isDragging) return;
    if (navigationActiveRef.current) cancelNavigation();
    setIsOpen((prev) => {
      const nextOpen = !prev;
      if (!nextOpen) {
        // Closing:
        setBotState("happy");
        if (!hasUserMovedRef.current) {
          flyMascotTo(window.innerWidth - 120, Math.max(window.innerHeight - 180, 20));
        }
        setTimeout(() => setBotState("idle"), 1200);
      } else {
        // Opening:
        setBotState("wave");
        if (!hasUserMovedRef.current) {
          flyMascotTo(window.innerWidth - 120, Math.max(40, window.innerHeight - 380), "wave");
        }
        setTimeout(() => setBotState("idle"), 1600);
      }
      return nextOpen;
    });
  }, (power, target) => {
    if (navigationActiveRef.current) cancelNavigation();
    stopMoveAnimations();
    isWalkingRef.current = false;
    setIsWalking(false);
    setWalkGesture(null);
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    setShowSpeechBubble(false);
    const rect = mascotRef.current?.getBoundingClientRect();
    const width = rect?.width || 120, height = rect?.height || 130;
    const left = rect?.left ?? mascotX.get(), top = rect?.top ?? mascotY.get();
    const aim = getLogiAim({ left, top, width, height }, target, power);
    setPowerFacesLeft(aim.facesLeft);
    setPowerArm({ angle: aim.angle, armScale: aim.armScale, wrist: aim.wrist, elbow: aim.elbow });
    const origin = aim.origin;
    setPowerOrigin(origin);
    setPhoneStart(getPhoneApproach(origin, target, { width: window.innerWidth, height: window.innerHeight }));
  });


  useEffect(() => () => {
    speechRunRef.current++;
    audioPlayerRef.current?.pause();
    if (activeUtteranceRef.current && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Track currently visible section in viewport
  const [activeSection, setActiveSection] = useState<string>("general");
  const activeSectionRef = useRef<string>("general");

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  // Continuous scroll listener perfectly aligned with SideMenu active section
  useEffect(() => {
    if (typeof window === "undefined") return;

    const sections = [
      { id: "story", name: "doctrine_history" },
      { id: "pillars", name: "doctrine_history" },
      { id: "history", name: "doctrine_history" },
      { id: "capabilities", name: "doctrine_history" },
      { id: "app-studio", name: "app_studio" },
      { id: "design-system", name: "app_studio" },
      { id: "planner", name: "architecture_planner" },
      { id: "blueprint", name: "ai_blueprint" },
      { id: "platform-demo", name: "platforms" },
      { id: "chain-demo", name: "blockchain" },
      { id: "bot-demo", name: "trading_bot" },
      { id: "scale-demo", name: "realtime_scale" },
      { id: "pay-demo", name: "payments" },
      { id: "consultation", name: "consultation" },
      { id: "footer", name: "footer" },
    ];

    const updateActiveSection = () => {
      const offset = 260; // Exact same offset threshold as SideMenu
      let current = sections[0].name;

      for (const item of sections) {
        const el = document.getElementById(item.id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            current = item.name;
          }
        }
      }

      setActiveSection(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection, { passive: true });

    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        chatDrawerRef.current &&
        !chatDrawerRef.current.contains(target) &&
        mascotRef.current &&
        !mascotRef.current.contains(target)
      ) {
        setIsOpen(false);
        if (!hasUserMovedRef.current) {
          flyMascotTo(window.innerWidth - 120, Math.max(window.innerHeight - 180, 20));
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const stopMoveAnimations = () => {
    moveAnimRef.current.forEach((ctrl) => ctrl.stop());
    moveAnimRef.current = [];
  };

  const moveMascotTo = (
    targetX: number,
    targetY: number,
    transition: Record<string, unknown> = { type: "spring", stiffness: 120, damping: 18 }
  ) => {
    if (studioActiveRef.current) return;
    stopMoveAnimations();
    moveAnimRef.current = [
      animate(mascotX, targetX, transition),
      animate(mascotY, targetY, transition),
    ];
  };

  // Initialize Mascot Position to bottom-right corner
  useEffect(() => {
    if (typeof window !== "undefined") {
      const initX = Math.max(window.innerWidth - 120, 20);
      const initY = Math.max(window.innerHeight - 180, 20); // Initial bottom right corner
      idealPositionRef.current = { x: initX, y: initY };
      mascotX.set(initX);
      mascotY.set(initY);
      setIsInitialized(true);

      // Auto-hide initial welcome bubble after 8 seconds
      bubbleTimeoutRef.current = setTimeout(() => {
        setShowSpeechBubble(false);
      }, 8000);
    }
  }, []);

  // App Studio supplies an invisible position/state anchor; this is the only rendered Logi.
  useEffect(() => {
    if (!isInitialized) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previousSnapshot = "";
    let joinedAt = 0;
    let origin = { x: 0, y: 0 };
    let wasSuspended = false;
    const poses: Record<string, BytePose> = {
      idle: "idle", wave: "waving", happy: "happy", listen: "listening",
      tap: "pointing", confused: "thinking",
    };
    const followStudio = (now: number) => {
      const studio = document.getElementById("studio");
      const anchor = document.getElementById("stBot");
      const bounds = studio?.getBoundingClientRect();
      const active = !!(studio && anchor && bounds && bounds.width > 0 &&
        bounds.top < window.innerHeight * 0.65 && bounds.bottom > 200);
      if (active && studio && anchor) {
        if (!studioActiveRef.current) {
          studioActiveRef.current = true;
          isWalkingRef.current = false;
          setIsWalking(false);
          setWalkGesture(null);
          if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
          if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
          stopMoveAnimations();
          origin = { x: mascotX.get(), y: mascotY.get() };
          joinedAt = now;
          studio.dispatchEvent(new Event("flml:studio_enter"));
        }
        // Navigation can temporarily borrow Logi to point at another page's control.
        if (!navigationActiveRef.current && !gestures.busy.current) {
          if (wasSuspended) {
            stopMoveAnimations();
            origin = { x: mascotX.get(), y: mascotY.get() };
            joinedAt = now;
          }
          const target = anchor.getBoundingClientRect();
          const progress = reducedMotion.matches ? 1 : Math.min(1, (now - joinedAt) / 650);
          const eased = progress * progress * (3 - 2 * progress);
          mascotX.set(origin.x + (target.left - origin.x) * eased);
          mascotY.set(origin.y + (target.top - origin.y) * eased);
          const state = anchor.dataset.state || "idle";
          const bubble = document.getElementById("stBub");
          const snapshot = {
            pose: (progress < 1 ? (target.left < origin.x ? "movingLeft" : "moving")
              : state === "move" ? (anchor.dataset.direction === "left" ? "movingLeft" : "moving")
              : state === "tap" ? "pointing"
              : anchor.dataset.speaking === "true" ? "speaking"
              : poses[state] || "idle") as BytePose,
            bubble: bubble && !bubble.hidden ? bubble.textContent || "" : "",
            width: target.width, height: target.height,
          };
          const key = JSON.stringify(snapshot);
          if (key !== previousSnapshot) {
            previousSnapshot = key;
            setStudioLogi(snapshot);
          }
        }
        wasSuspended = navigationActiveRef.current || gestures.busy.current;
      } else if (studioActiveRef.current) {
        studioActiveRef.current = false;
        setStudioLogi(null);
        previousSnapshot = "";
        wasSuspended = false;
        setBotState("idle");
        if (!navigationActiveRef.current) {
          const rest = hasUserMovedRef.current ? idealPositionRef.current : {
            x: Math.max(window.innerWidth - 120, 20), y: Math.max(window.innerHeight - 180, 20),
          };
          moveMascotTo(rest.x, rest.y, { duration: reducedMotion.matches ? 0 : 0.65, ease: "easeInOut" });
        }
      }
      frame = requestAnimationFrame(followStudio);
    };
    frame = requestAnimationFrame(followStudio);
    return () => cancelAnimationFrame(frame);
  }, [isInitialized]);

  // Idle Walking Mode: after 5s without interaction, walk along the bottom of the screen.
  // Any interaction during walking stops it and runs Logi back to the ideal position.
  useEffect(() => {
    if (!isInitialized || typeof window === "undefined") return;

    const IDLE_WALK_DELAY_MS = 5_000;
    const WALK_SPEED_PX_PER_SEC = 55;
    const BACKFLIP_DURATION_MS = 1100;
    const WAVE_DURATION_MS = 1400;
    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let gestureUntil = 0;
    let rafId = 0;
    let lastFrameTime = 0;

    const clearInactivityTimer = () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
    };

    const getIdealPosition = () => {
      if (hasUserMovedRef.current) {
        return idealPositionRef.current;
      }
      return {
        x: Math.max(window.innerWidth - 120, 20),
        y: Math.max(window.innerHeight - 180, 20),
      };
    };

    const startWalking = () => {
      if (gestures.busy.current || studioActiveRef.current || document.hidden || motionPreference.matches || navigationActiveRef.current || isWalkingRef.current || isOpen || isDragging || isLoading || isListening || isSpeaking) return;
      isWalkingRef.current = true;
      gestureUntil = 0;
      setWalkGesture(null);
      setShowSpeechBubble(false);
      setIsWalking(true);
      stopMoveAnimations();

      const mascotWidth = mascotRef.current?.offsetWidth || 120;
      const mascotHeight = mascotRef.current?.offsetHeight || 130;
      const walkY = Math.max(window.innerHeight - mascotHeight - 6, 20);
      const minX = 20;
      const maxX = Math.max(window.innerWidth - mascotWidth - 20, minX);
      const startX = Math.min(Math.max(mascotX.get(), minX), maxX);
      mascotX.set(startX);

      // Smoothly step down to the bottom of the screen
      const yAnim = animate(mascotY, walkY, { type: "tween", duration: 0.45, ease: "easeOut" });
      moveAnimRef.current = [yAnim];

      walkDirectionRef.current = startX + mascotWidth / 2 > window.innerWidth / 2 ? -1 : 1;
      setWalkDirection(walkDirectionRef.current);

      lastFrameTime = performance.now();
      const step = (now: number) => {
        if (!isWalkingRef.current) return;
        const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
        lastFrameTime = now;

        // Hold position while the gesture plays; never accumulate walking distance.
        if (gestureUntil) {
          if (now >= gestureUntil) {
            gestureUntil = 0;
            setWalkGesture(null);
          }
          rafId = window.requestAnimationFrame(step);
          return;
        }

        const width = mascotRef.current?.offsetWidth || 120;
        const currentMaxX = Math.max(window.innerWidth - width - 20, minX);
        const centerX = Math.max(minX, Math.min(currentMaxX, (window.innerWidth - width) / 2));
        const previousX = mascotX.get();
        const direction = walkDirectionRef.current;
        let nextX = previousX + direction * WALK_SPEED_PX_PER_SEC * dt;
        const crossesCenter = direction === -1
          ? previousX > centerX && nextX <= centerX
          : previousX < centerX && nextX >= centerX;

        if (crossesCenter) {
          mascotX.set(centerX);
          const gesture = direction === -1 ? "backflip" : "wave";
          setWalkGesture(gesture);
          gestureUntil = now + (gesture === "backflip" ? BACKFLIP_DURATION_MS : WAVE_DURATION_MS);
          rafId = window.requestAnimationFrame(step);
          return;
        }

        if (nextX <= minX) {
          nextX = minX;
          if (walkDirectionRef.current !== 1) {
            walkDirectionRef.current = 1;
            setWalkDirection(1);
          }
        } else if (nextX >= currentMaxX) {
          nextX = currentMaxX;
          if (walkDirectionRef.current !== -1) {
            walkDirectionRef.current = -1;
            setWalkDirection(-1);
          }
        }

        mascotX.set(nextX);
        rafId = window.requestAnimationFrame(step);
      };

      rafId = window.requestAnimationFrame(step);
    };

    const stopWalkingAndReturn = () => {
      if (!isWalkingRef.current) return;
      isWalkingRef.current = false;
      gestureUntil = 0;
      setWalkGesture(null);
      window.cancelAnimationFrame(rafId);
      setIsWalking(false);

      const ideal = getIdealPosition();
      setWalkDirection(ideal.x >= mascotX.get() ? 1 : -1);
      setBotState("move");
      moveMascotTo(ideal.x, ideal.y, { type: "tween", duration: 1.35, ease: "easeInOut" });

      if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
      returnTimerRef.current = setTimeout(() => {
        setBotState((prev) => (prev === "move" ? "idle" : prev));
      }, 1350);
    };

    const scheduleWalking = () => {
      clearInactivityTimer();
      if (gestures.busy.current || studioActiveRef.current || document.hidden || motionPreference.matches || navigationActiveRef.current || isOpen || isDragging || isLoading || isListening || isSpeaking) return;
      inactivityTimerRef.current = setTimeout(startWalking, IDLE_WALK_DELAY_MS);
    };

    const handleUserInteraction = () => {
      if (isWalkingRef.current) {
        stopWalkingAndReturn();
      }
      scheduleWalking();
    };

    const handleMotionChange = () => {
      stopWalkingAndReturn();
      scheduleWalking();
    };
    motionPreference.addEventListener("change", handleMotionChange);
    document.addEventListener("visibilitychange", handleMotionChange);
    scheduleWalking();

    const events: (keyof WindowEventMap)[] = [
      "pointerdown",
      "pointermove",
      "keydown",
      "wheel",
      "scroll",
      "touchstart",
    ];
    events.forEach((evt) => window.addEventListener(evt, handleUserInteraction, { passive: true }));

    return () => {
      clearInactivityTimer();
      window.cancelAnimationFrame(rafId);
      gestureUntil = 0;
      setWalkGesture(null);
      motionPreference.removeEventListener("change", handleMotionChange);
      document.removeEventListener("visibilitychange", handleMotionChange);
      events.forEach((evt) => window.removeEventListener(evt, handleUserInteraction));
    };
  }, [isInitialized, isOpen, isDragging, isLoading, isListening, isSpeaking, navigationPhase, !!studioLogi]);

  // Auto-scroll chat
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, showLeadForm]);

  // Speech Recognition Setup (Barge-in: if user starts speaking, cancel AI speech immediately)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    const rec = new SpeechRecognition();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";

    rec.onstart = () => {
      setIsListening(true);
      setBotState("listen");
    };

    rec.onresult = (event: any) => {
      // Barge-in: immediately stop AI speaking if human voice is detected!
      stopSpeaking();

      let live = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const item = event.results[i];
        if (item.isFinal) {
          const finalTxt = item[0].transcript.trim();
          if (finalTxt) {
            setInputValue("");
            setInterimTranscript("");
            handleSendMessage(finalTxt);
          }
        } else {
          live += item[0].transcript;
        }
      }
      if (live) {
        setInterimTranscript(live);
      }
    };

    rec.onerror = (e: any) => {
      if (e.error !== "no-speech" && e.error !== "aborted") {
        console.warn("Speech recognition error:", e.error);
      }
      setIsListening(false);
      setBotState("idle");
    };

    rec.onend = () => {
      setIsListening(false);
      setBotState("idle");
    };

    speechRecRef.current = rec;

    return () => {
      try {
        rec.stop();
      } catch (err) { }
    };
  }, []);

  // Stop currently playing speech synthesis or audio
  const stopSpeaking = () => {
    // Invalidate callbacks from the previous utterance before cancellation fires them.
    speechRunRef.current++;
    setIsSpeaking(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) { }
    }
    if (audioPlayerRef.current) {
      try {
        audioPlayerRef.current.pause();
        audioPlayerRef.current.currentTime = 0;
      } catch (err) { }
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      try {
        audioContextRef.current.suspend();
      } catch (err) { }
    }
    activeUtteranceRef.current = null;
    if (botState === "speaking") {
      setBotState("idle");
    }
  };

  // Detect dominant language/script for speech synthesis
  const detectLanguage = (text: string): { lang: string; voiceFilter?: (v: SpeechSynthesisVoice) => boolean } => {
    // Malayalam: Unicode range \u0D00-\u0D7F
    if (/[\u0D00-\u0D7F]/.test(text)) {
      return { lang: "ml-IN" };
    }
    // Hindi / Devanagari: Unicode range \u0900-\u097F
    if (/[\u0900-\u097F]/.test(text)) {
      return { lang: "hi-IN" };
    }
    // Tamil: Unicode range \u0B80-\u0BFF
    if (/[\u0B80-\u0BFF]/.test(text)) {
      return { lang: "ta-IN" };
    }
    // Telugu: Unicode range \u0C00-\u0C7F
    if (/[\u0C00-\u0C7F]/.test(text)) {
      return { lang: "te-IN" };
    }
    // Kannada: Unicode range \u0C80-\u0CFF
    if (/[\u0C80-\u0CFF]/.test(text)) {
      return { lang: "kn-IN" };
    }
    // Arabic: Unicode range \u0600-\u06FF
    if (/[\u0600-\u06FF]/.test(text)) {
      return { lang: "ar-SA" };
    }
    // Spanish
    if (/[áéíóúüñ¿¡]/i.test(text)) {
      return { lang: "es-ES" };
    }
    // French
    if (/[àâçéèêëîïôûùüÿœæ]/i.test(text)) {
      return { lang: "fr-FR" };
    }
    // German
    if (/[äöüß]/i.test(text)) {
      return { lang: "de-DE" };
    }
    // Default to Indian English / English
    return { lang: "en-IN" };
  };

  // Speak AI text aloud with intelligent multilingual detection and audio fallback
  const speakText = (text: string) => {
    if (isVoiceMuted || typeof window === "undefined") return;

    stopSpeaking();
    const run = speechRunRef.current;
    const startMouth = () => {
      if (run !== speechRunRef.current) return;
      setIsSpeaking(true);
      setBotState("speaking");
    };
    const stopMouth = () => {
      if (run !== speechRunRef.current) return;
      setIsSpeaking(false);
      setBotState((previous) => previous === "speaking" ? "idle" : previous);
    };

    // Clean markdown, links, and action tags before speech
    const cleanSpeech = text
      .replace(/\[\[.*?\]\]/g, "")
      .replace(/(\*\*|\*|#|_|`)/g, "")
      .replace(/\n+/g, " ")
      .trim();

    if (!cleanSpeech) return;

    try {
      const { lang } = detectLanguage(cleanSpeech);

      // Select best matching voice installed on user OS / browser, prioritizing male voices when available
      const voices = (window.speechSynthesis && window.speechSynthesis.getVoices?.()) || [];
      const langPrefix = lang.split("-")[0].toLowerCase();

      const candidateVoices = voices.filter(
        (v) =>
          v.lang.toLowerCase() === lang.toLowerCase() ||
          v.lang.toLowerCase().startsWith(langPrefix) ||
          v.lang.toLowerCase().includes(langPrefix)
      );

      const maleVoice = candidateVoices.find(
        (v) =>
          !v.name.toLowerCase().includes("female") &&
          !v.name.toLowerCase().includes("zira") &&
          !v.name.toLowerCase().includes("hazel") &&
          !v.name.toLowerCase().includes("susan") &&
          (v.name.toLowerCase().includes("male") ||
            v.name.toLowerCase().includes("david") ||
            v.name.toLowerCase().includes("george") ||
            v.name.toLowerCase().includes("ravi") ||
            v.name.toLowerCase().includes("manoj") ||
            v.name.toLowerCase().includes("deepak") ||
            v.name.toLowerCase().includes("guy"))
      );

      const matchedVoice = maleVoice || candidateVoices[0];

      // If browser lacks a native voice for any supported language (Malayalam, Hindi, Tamil, Telugu, German, Spanish, French, Arabic, etc.), stream audio from /api/tts with male pitch transformation
      if (!matchedVoice && lang !== "en-IN" && lang !== "en-US" && lang !== "en-GB") {
        const audioUrl = `/api/tts?lang=${encodeURIComponent(langPrefix)}&text=${encodeURIComponent(cleanSpeech.slice(0, 200))}`;
        const audio = new Audio(audioUrl);
        audio.crossOrigin = "anonymous";
        audioPlayerRef.current = audio;

        // Pitch shift down with playbackRate or Web Audio DSP to transform into an authentic, deeper male voice
        audio.playbackRate = 0.88; // Lowers resonant pitch by 12% into natural male acoustic register

        // Only animate audible playback, not loading or buffering time.
        audio.onplaying = startMouth;
        audio.onwaiting = stopMouth;
        audio.onpause = stopMouth;
        audio.onended = stopMouth;
        audio.onerror = (e) => {
          console.warn("Audio element error:", e);
          stopMouth();
        };

        audio.play().catch((playErr) => {
          console.warn("Audio play fallback error:", playErr);
          stopMouth();
        });
        return;
      }

      // Standard Web Speech API
      if ("speechSynthesis" in window) {
        const utterance = new SpeechSynthesisUtterance(cleanSpeech);
        utterance.lang = lang;

        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }

        const isIndic = ["ml-IN", "hi-IN", "ta-IN", "te-IN", "kn-IN"].includes(lang);
        utterance.rate = isIndic ? 0.88 : 0.95;
        // Pitch 0.72 forces the synthetic voice engine into a deeper male vocal formant
        utterance.pitch = 0.72;

        utterance.onstart = startMouth;
        utterance.onresume = startMouth;
        utterance.onpause = stopMouth;
        utterance.onend = stopMouth;
        utterance.onerror = stopMouth;
        utterance.onboundary = () => {
          // Native voices that expose word boundaries can restart the syllable cycle.
          if (run === speechRunRef.current) setSpeechBeat((beat) => beat + 1);
        };

        activeUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      }
    } catch (e) {
      stopMouth();
      console.warn("TTS error:", e);
    }
  };

  // Toggle Voice Input (Mic)
  const toggleListening = () => {
    if (!speechRecRef.current) {
      alert("Speech recognition is not supported in this browser. Please use Chrome, Safari or Edge.");
      return;
    }

    if (isListening) {
      try {
        speechRecRef.current.stop();
      } catch (err) { }
      setIsListening(false);
      setBotState("idle");
    } else {
      stopSpeaking();
      try {
        speechRecRef.current.start();
        setIsListening(true);
        setBotState("listen");
      } catch (err) {
        console.warn("Failed to start speech rec:", err);
      }
    }
  };

  // Pop a transient speech bubble above the floating mascot
  const triggerBubble = (text: string, durationMs = 5000) => {
    setSpeechBubbleText(text);
    setShowSpeechBubble(true);
    clearTimeout(bubbleTimeoutRef.current);
    bubbleTimeoutRef.current = setTimeout(() => {
      setShowSpeechBubble(false);
    }, durationMs);
  };

  // Physically fly the Mascot to target screen coordinates
  const flyMascotTo = (targetX: number, targetY: number, arrival: "happy" | "wave" = "happy") => {
    if (returnTimerRef.current) {
      clearTimeout(returnTimerRef.current);
      returnTimerRef.current = null;
    }
    isWalkingRef.current = false;
    setIsWalking(false);
    setBotState("flight");
    moveMascotTo(targetX, targetY);
    setTimeout(() => {
      setBotState(arrival);
      setTimeout(() => setBotState("idle"), 1200);
    }, 900);
  };

  // Safe return: only bring mascot back if user hasn't explicitly moved him elsewhere!
  const returnMascotToRest = () => {
    if (hasUserMovedRef.current) {
      // Respect user's chosen location!
      setBotState("idle");
    } else {
      flyMascotTo(window.innerWidth - 100, Math.max(40, window.innerHeight - 380));
    }
  };

  const cancelNavigation = () => {
    navigationRunRef.current++;
    navigationTimersRef.current.forEach(clearTimeout);
    navigationTimersRef.current = [];
    navigationActiveRef.current = false;
    setNavigationPhase(null);
    stopMoveAnimations();
  };

  // Touch the actual navigation button only after Logi has arrived and pointed.
  const navigateWithMascot = (button: HTMLElement, afterOpen?: () => void) => {
    cancelNavigation();
    const run = navigationRunRef.current;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    navigationActiveRef.current = true;
    isWalkingRef.current = false;
    setIsWalking(false);
    if (inactivityTimerRef.current) clearTimeout(inactivityTimerRef.current);
    if (returnTimerRef.current) clearTimeout(returnTimerRef.current);
    setIsOpen(false);
    setShowSpeechBubble(false);
    setNavigationPhase("moving");

    const later = (callback: () => void, delay: number) => {
      navigationTimersRef.current.push(setTimeout(() => {
        if (run === navigationRunRef.current) callback();
      }, delay));
    };
    const locate = () => {
      const target = button.getBoundingClientRect();
      const mascot = mascotRef.current?.getBoundingClientRect();
      const width = mascot?.width || 120;
      const height = mascot?.height || 130;
      // The pointing sprite's raised fingertip is at 76% across, 10% down.
      const x = Math.max(8, Math.min(window.innerWidth - width - 8, target.left + target.width / 2 - width * 0.76));
      const y = Math.max(8, Math.min(window.innerHeight - height - 8, target.bottom - height * 0.10 + 5));
      return { x, y, contactX: x + width * 0.76, contactY: target.bottom - 1 };
    };
    const destination = locate();
    setWalkDirection(destination.x < mascotX.get() ? -1 : 1);
    const duration = reducedMotion ? 0 : Math.min(1.8, Math.max(0.85,
      Math.hypot(destination.x - mascotX.get(), destination.y - mascotY.get()) / 650));
    const travel = [
      animate(mascotX, destination.x, { duration, ease: "easeInOut" }),
      animate(mascotY, destination.y, { duration, ease: "easeInOut" }),
    ];
    moveAnimRef.current = travel;

    void Promise.all(travel).then(() => {
      if (run !== navigationRunRef.current) return;
      if (!button.isConnected || !button.getClientRects().length) {
        cancelNavigation();
        triggerBubble("That control is no longer available. Please name the control again.", 4000);
        return;
      }
      // Re-measure after travel in case the viewport changed while moving.
      const contact = locate();
      mascotX.set(contact.x);
      mascotY.set(contact.y);
      setTapPoint({ x: contact.contactX, y: contact.contactY });
      setNavigationPhase("pointing");
      later(() => {
        moveAnimRef.current = [animate(mascotY, contact.y - 6, {
          duration: reducedMotion ? 0 : 0.18, ease: "easeOut",
        })];
        later(() => {
          if (!button.isConnected || !button.getClientRects().length || button.matches(':disabled, [aria-disabled="true"]')) {
            cancelNavigation();
            triggerBubble("That control is no longer available. Please name the control again.", 4000);
            return;
          }
          setNavigationPhase("tapping");
          button.click();
          later(() => {
            setNavigationPhase("celebrating");
            later(() => {
              navigationActiveRef.current = false;
              setNavigationPhase(null);
              setBotState("idle");
              if (afterOpen) {
                afterOpen();
              } else {
                const rest = hasUserMovedRef.current ? idealPositionRef.current : {
                  x: Math.max(8, window.innerWidth - (mascotRef.current?.offsetWidth || 120) - 20),
                  y: Math.max(20, window.innerHeight - (mascotRef.current?.offsetHeight || 130) - 70),
                };
                moveMascotTo(rest.x, rest.y, { duration: reducedMotion ? 0 : 1.1, ease: "easeInOut" });
              }
            }, reducedMotion ? 100 : 650);
          }, reducedMotion ? 100 : 300);
        }, reducedMotion ? 0 : 180);
      }, reducedMotion ? 100 : 450);
    });
  };

  // Resolve the destination first, then reveal its page before looking for controls.
  const openSiteDestination = (destination: Exclude<PageCommand, { kind: "click" }>, afterArrival?: () => void) => {
    cancelNavigation();
    setIsOpen(false);
    if (destination.kind === "route") {
      router.push(destination.href);
      return;
    }
    const run = navigationRunRef.current;
    const waitForVisible = (id: string, ready: (element: HTMLElement) => void) => {
      const deadline = performance.now() + 8000;
      const check = () => {
        if (run !== navigationRunRef.current) return;
        const element = document.getElementById(id);
        if (window.location.pathname === "/" && element && element.getClientRects().length && getComputedStyle(element).visibility !== "hidden") {
          ready(element);
        } else if (performance.now() < deadline) {
          navigationTimersRef.current.push(setTimeout(check, 60));
        } else {
          triggerBubble(`I couldn’t load ${destination.label}. Please try again.`, 5000);
        }
      };
      check();
    };
    const openSection = () => {
      if (!destination.section) return;
      // A tab click changes the navigation run; wait against the new run here.
      const sectionRun = navigationRunRef.current;
      const deadline = performance.now() + 8000;
      const reveal = () => {
        if (sectionRun !== navigationRunRef.current) return;
        const section = document.getElementById(destination.section!);
        if (!section?.getClientRects().length) {
          if (performance.now() < deadline) navigationTimersRef.current.push(setTimeout(reveal, 60));
          else triggerBubble(`I couldn’t load ${destination.label}. Please try again.`, 5000);
          return;
        }
        const button = document.getElementById(`sidemenu-${destination.section}`);
        const menu = button?.parentElement;
        if (button?.getClientRects().length && menu && getComputedStyle(menu).opacity !== "0") {
          navigateWithMascot(button, afterArrival);
        } else {
          // On smaller screens the side menu is hidden; scroll to the real section.
          const top = section.getBoundingClientRect().top + window.scrollY - (destination.section === "app-studio" ? 25 : 100);
          window.scrollTo({ top, behavior: "smooth" });
          afterArrival?.();
        }
      };
      reveal();
    };
    if (window.location.pathname !== "/") router.push("/", { scroll: false });
    waitForVisible(`nav-tab-${destination.target}`, button => {
      const section = destination.section ? document.getElementById(destination.section) : null;
      if (window.location.pathname === "/" && section?.getClientRects().length) openSection();
      else navigateWithMascot(button, destination.section ? openSection : undefined);
    });
  };

  // Execute Site Navigation Actions from AI token tags (e.g. [[NAVIGATE:clients:healine]])
  const handleActionTokens = (text: string, onArrived?: () => void) => {
    // Older model replies can still name case studies; keep product enquiries in Studio.
    text = text.replace(/\[\[NAVIGATE:clients(?::([a-zA-Z0-9_-]+))?\]\]/g, (_token, project) =>
      (project ? getRelatedProjectEnquiry(`open ${project}`)?.action : null)
      || "[[NAVIGATE:architecture:app-studio]]");

    // Check for Lead Form trigger token
    if (text.includes("[[TRIGGER_LEAD_FORM]]")) {
      setShowLeadForm(true);
    }

    // Check for Sequential/Multi Click Action tokens (e.g. [[MULTI_CLICK:rail-crossborder,chaos-dup-webhook,payBtn]])
    const multiClickMatch = text.match(/\[\[MULTI_CLICK:([^\]]+)\]\]/);
    if (multiClickMatch && typeof window !== "undefined") {
      const btnIds = multiClickMatch[1].split(",").map((s) => s.trim()).filter(Boolean);
      let stepIndex = 0;

      const clickNextButton = () => {
        if (stepIndex >= btnIds.length) {
          setTimeout(() => {
            setBotState("happy");
            setTimeout(() => returnMascotToRest(), 1600);
          }, 400);
          return;
        }

        const targetId = btnIds[stepIndex];
        stepIndex++;
        const btnEl = document.getElementById(targetId);
        if (btnEl) {
          btnEl.scrollIntoView({ behavior: "smooth", block: "center" });
          setTimeout(() => {
            const rect = btnEl.getBoundingClientRect();
            setBotState("flight");
            flyMascotTo(Math.max(rect.left - 20, 20), Math.max(rect.top - 65, 40));
            triggerBubble(`Clicking ${btnEl.textContent?.trim() || targetId}… ⚡`, 1600);

            setTimeout(() => {
              setBotState("tap");
              btnEl.click();
              setTimeout(() => {
                clickNextButton();
              }, 700);
            }, 600);
          }, 350);
        } else {
          clickNextButton();
        }
      };

      clickNextButton();
    } else {
      // Check for Direct Single Click Action tokens (e.g. [[CLICK:botToggle]])
      const clickMatch = text.match(/\[\[CLICK:([a-zA-Z0-9_-]+)\]\]/);
      if (clickMatch && typeof window !== "undefined") {
        const targetBtnId = clickMatch[1];
        const btnEl = document.getElementById(targetBtnId);
        if (btnEl) {
          // Bring button into view smoothly first if not visible
          btnEl.scrollIntoView({ behavior: "smooth", block: "center" });

          setTimeout(() => {
            const rect = btnEl.getBoundingClientRect();
            setBotState("flight");
            // Fly mascot right to the button's coordinates on viewport
            flyMascotTo(Math.max(rect.left - 20, 20), Math.max(rect.top - 65, 40));
            triggerBubble(`Clicking ${btnEl.textContent?.trim() || "button"}… ⚡`, 1800);

            setTimeout(() => {
              setBotState("tap");
              btnEl.click();
              setTimeout(() => {
                setBotState("happy");
                setTimeout(() => {
                  returnMascotToRest();
                }, 1600);
              }, 350);
            }, 700);
          }, 300);
        }
      }
    }

    // Check for Studio App Action tokens (e.g. [[STUDIO:theme:vita]] or [[STUDIO:cmd:book now]])
    const studioMatch = text.match(/\[\[STUDIO:([a-zA-Z0-9_-]+):?([^\]]*)\]\]/);
    if (studioMatch && typeof window !== "undefined") {
      const actionType = studioMatch[1];
      const actionArg = studioMatch[2] || "";
      if (actionType === "theme" || actionType === "cmd") {
        const command = actionType === "theme" ? `show ${actionArg}` : actionArg;
        openSiteDestination({ kind: "navigate", target: "architecture", section: "app-studio", label: "App Studio" }, () => {
          const run = navigationRunRef.current;
          const deadline = performance.now() + 8000;
          const sendWhenReady = () => {
            if (run !== navigationRunRef.current) return;
            const studio = document.getElementById("studio");
            const rect = studio?.getBoundingClientRect();
            if (studio?.dataset.logiReady === "true" && rect && rect.width > 0 && rect.top < window.innerHeight * 0.65 && rect.bottom > 200) {
              window.dispatchEvent(new CustomEvent("flml:studio_cmd", { detail: command }));
            } else if (performance.now() < deadline) {
              navigationTimersRef.current.push(setTimeout(sendWhenReady, 60));
            } else {
              triggerBubble("App Studio is still loading. Please try your request again.", 5000);
            }
          };
          sendWhenReady();
        });
      }
    }

    // AI navigation and explicit commands share the same cross-page navigation path.
    const navMatch = text.match(/\[\[NAVIGATE:([a-zA-Z0-9_-]+)(?::([a-zA-Z0-9_-]+))?\]\]/);
    if (navMatch && !studioMatch) {
      const [, target, subsection] = navMatch;
      const destination = (subsection ? resolveSiteDestination(subsection) : null)
        || parsePageCommand(`open ${target}`);
      if (destination && destination.kind !== "click") openSiteDestination(destination, onArrived);
    }
  };

  const findCommandControl = (target: string) => {
    const controls = Array.from(document.querySelectorAll<HTMLElement>(
      'button, a[href], summary, input[type="button"], input[type="submit"], input[type="checkbox"], input[type="radio"], [role="button"], [role="tab"], [role="checkbox"], [role="radio"]'
    )).filter((element) => {
      const style = getComputedStyle(element);
      return element.getClientRects().length > 0 && style.visibility !== "hidden" && style.opacity !== "0"
        && !element.matches(':disabled, [aria-disabled="true"]')
        && !element.closest('[inert], [aria-hidden="true"], nextjs-portal, [data-logi-ui]')
        && !chatDrawerRef.current?.contains(element);
    });
    const labels = controls.map((element) => {
      const labelledBy = element.getAttribute("aria-labelledby")?.split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || "").join(" ");
      const inputLabels = element instanceof HTMLInputElement
        ? Array.from(element.labels || []).map((label) => label.textContent || "").join(" ") : "";
      const label = element.getAttribute("aria-label") || labelledBy || inputLabels
        || element.innerText?.trim() || element.getAttribute("title") || element.getAttribute("value") || element.id;
      const section = element.closest("section, [id]")?.parentElement?.closest("section, [id]");
      const context = section?.querySelector("h2, h3")?.textContent?.trim();
      return { label, aliases: [label, element.id, element.getAttribute("title") || "", context ? `${context} ${label}` : ""] };
    });
    const matches = matchControlNames(target, labels.map((item) => item.aliases));
    if (matches.length === 1) {
      const index = matches[0];
      return { element: controls[index], label: labels[index].label, message: "" };
    }
    return { element: null, label: "", message: matches.length > 1
      ? `I found more than one control matching “${target}”. Please include the section or full button label.`
      : `I couldn’t find an available control called “${target}” on this page. Tell me the button or link’s label, or open its page first.` };
  };

  // Send message
  const handleSendMessage = async (textToSend?: string) => {
    const query = (textToSend || inputValue).trim();
    if (!query || isLoading) return;

    // Barge in
    if (navigationActiveRef.current) cancelNavigation();
    stopSpeaking();

    const userMsg: ChatMessage = {
      id: "u_" + Date.now(),
      role: "user",
      content: query,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setInterimTranscript("");
    setIsLoading(true);
    setBotState("listen");

    const demoCommand = studioActiveRef.current
      ? getStudioDemoCommand(query, document.getElementById("stFrame")?.dataset.theme || "") : null;
    if (demoCommand) {
      const reply = `I’ll ${demoCommand} in the demo.`;
      setMessages(previous => [...previous, { id: "b_" + Date.now(), role: "assistant", content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) }]);
      setIsLoading(false);
      setIsOpen(false);
      window.dispatchEvent(new CustomEvent("flml:studio_cmd", { detail: demoCommand }));
      return;
    }

    const enquiry = getRelatedProjectEnquiry(query);
    if (enquiry) {
      setMessages(previous => [...previous, {
        id: "b_" + Date.now(), role: "assistant", content: enquiry.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
      setIsLoading(false);
      setBotState("happy");
      const planner = enquiry.action.includes("[[NAVIGATE:architecture:planner]]");
      if (!planner) speakText(enquiry.reply);
      handleActionTokens(enquiry.action, planner ? () => speakText(enquiry.reply) : undefined);
      triggerBubble(enquiry.reply, 9000);
      return;
    }

    const command = parsePageCommand(query);
    if (command) {
      const result = command.kind === "click" ? findCommandControl(command.target) : null;
      const reply = command.kind !== "click" ? `I’ll open ${command.label} for you.`
        : result?.element ? `I’ll tap ${result.label} for you.` : result!.message;
      setMessages((previous) => [...previous, {
        id: "b_" + Date.now(), role: "assistant", content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
      setIsLoading(false);
      setBotState("idle");
      if (command.kind !== "click") {
        if (command.kind === "navigate" && command.section === "planner") {
          openSiteDestination(command, () => speakText(reply));
        } else {
          speakText(reply);
          openSiteDestination(command);
        }
      } else if (result?.element) {
        speakText(reply);
        result.element.scrollIntoView({ behavior: "instant", block: "center", inline: "nearest" });
        navigateWithMascot(result.element);
      } else {
        speakText(reply);
        triggerBubble(reply, 5500);
      }
      return;
    }

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userMessage: query,
          currentSection: activeSectionRef.current,
          messages: messages.map((m) => ({ role: m.role, content: m.content }))
        })
      });

      const data = await res.json();
      const reply = data.reply || "I am analyzing your architecture requirements. Could you tell me a little more?";

      const botMsg: ChatMessage = {
        id: "b_" + Date.now(),
        role: "assistant",
        content: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      };

      setMessages((prev) => [...prev, botMsg]);
      setIsLoading(false);
      setBotState("happy");

      const deferVoiceUntilArrival = reply.includes("[[NAVIGATE:architecture:planner]]");

      // Handle speech (defer until arrival when navigating to Architecture -> Planner)
      if (!deferVoiceUntilArrival) {
        speakText(reply);
      }

      // If reply contains an action command (navigation, click, or lead form)
      if (reply.includes("[[NAVIGATE:") || reply.includes("[[CLICK:") || reply.includes("[[TRIGGER_LEAD_FORM]]") || reply.includes("[[MULTI_CLICK:") || reply.includes("[[STUDIO:")) {
        handleActionTokens(reply, deferVoiceUntilArrival ? () => speakText(reply) : undefined);
      }

      // Show floating bubble on mascot (ensure balanced ** markers so bold doesn't get cut in half)
      const cleanShort = reply.replace(/\[\[.*?\]\]/g, "").replace(/\n+/g, " ").slice(0, 110);
      // If trailing open ** without close, remove the orphan
      const orphanClean = cleanShort.replace(/\*\*([^*]*)$/, "$1");
      triggerBubble(orphanClean + "…", 5500);
    } catch (err) {
      console.error("Chat error:", err);
      setIsLoading(false);
      setBotState("idle");
    }
  };

  // Handle lead form submission
  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = leadName.trim(), contact = leadContact.trim();
    if (leadSubmittingRef.current) return;
    if (!name || !contact) { setLeadError("Please enter your name and contact details."); return; }
    leadSubmittingRef.current = true;
    setIsSubmittingLead(true);
    setLeadError("");
    try {
      await submitLead({ name, contact, projectBrief: messages.filter(message => message.role === "user")
        .map(message => message.content).join("\n").slice(-8000) || "General project inquiry" });
      setLeadSubmitted(true);
      setShowLeadForm(false);
      setBotState("happy");
      const confirmation = `Thank you, ${name}! Your inquiry has been saved for the FLML team, with ${contact} as your contact information.`;
      setMessages(previous => [...previous, {
        id: "conf_" + Date.now(), role: "assistant", content: confirmation,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      }]);
      speakText(confirmation);
    } catch {
      setLeadError("Your inquiry could not be saved. Please try again or email info@firstlogicmetalab.com.");
      setBotState("idle");
    } finally {
      leadSubmittingRef.current = false;
      setIsSubmittingLead(false);
    }
  };

  const activeWalkGesture = !gestures.power && isWalking && !isDragging && !isOpen && !isSpeaking && !navigationPhase
    ? walkGesture : null;

  if (!isInitialized) return null;

  return (
    <>
      {/* ------------------------------------------------------------- */}
      {/* 1. FREE-FLOATING, DRAGGABLE & FLYING MASCOT CHARACTER          */}
      {/* ------------------------------------------------------------- */}
      <motion.div
        data-logi-ui="true"
        drag={!studioLogi && !gestures.power}
        data-logi-mode={studioLogi ? "studio" : "general"}
        dragMomentum={false}
        dragElastic={0.1}
        onDragStart={() => {
          gestures.cancel();
          if (navigationActiveRef.current) cancelNavigation();
          isWalkingRef.current = false;
          setIsWalking(false);
          stopMoveAnimations();
          if (returnTimerRef.current) {
            clearTimeout(returnTimerRef.current);
            returnTimerRef.current = null;
          }
          setIsDragging(true);
        }}
        onDragEnd={() => {
          setTimeout(() => setIsDragging(false), 100);
          hasUserMovedRef.current = true; // User intentionally placed mascot here
          const clampedX = Math.max(10, Math.min(window.innerWidth - 106, mascotX.get()));
          const clampedY = Math.max(10, Math.min(window.innerHeight - 114, mascotY.get()));
          mascotX.set(clampedX);
          mascotY.set(clampedY);
          idealPositionRef.current = { x: clampedX, y: clampedY };
        }}
        className="fixed top-0 left-0 z-[100] cursor-grab active:cursor-grabbing select-none"
        style={{ x: mascotX, y: mascotY, touchAction: "none" }}
      >
        {/* Holographic Speech Bubble that travels directly with Logi */}
        <AnimatePresence>
          {(studioLogi ? !!studioLogi.bubble : showSpeechBubble) && !navigationPhase && !gestures.power && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.9 }}
              className="absolute bottom-[116px] right-0 w-[260px] max-w-[85vw] bg-slate-950/95 border border-cyan-400/50 text-white text-[11px] p-3 rounded-2xl rounded-br-sm shadow-[0_10px_35px_rgba(6,182,212,0.3)] backdrop-blur-xl pointer-events-auto"
            >
              <div className="flex items-center justify-between text-[8px] font-mono text-cyan-400 uppercase font-black mb-1">
                <span className="flex items-center gap-1.5">
                  <div className="relative w-3.5 h-3.5 shrink-0">
                    <Image
                      src="/FLML-01.png"
                      alt="FLML Logo"
                      fill
                      sizes="14px"
                      className="object-contain filter brightness-0 invert"
                    />
                  </div>
                  <span>Logi</span>
                </span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    const studioBubble = studioActiveRef.current ? document.getElementById("stBub") : null;
                    if (studioBubble) studioBubble.hidden = true;
                    setShowSpeechBubble(false);
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
              <div className="leading-snug text-slate-200">
                {renderInlineFormatted(studioLogi?.bubble || speechBubbleText)}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Byte opens the existing Logi assistant. */}
        <button
          type="button"
          aria-label={isOpen ? "Close Logi assistant" : "Open Logi assistant"}
          aria-expanded={isOpen}
          ref={mascotRef}
          {...gestures.handlers}
          title="Tap Logi to chat · hold anywhere to aim a beam · double-tap anywhere to summon phone"
          data-logi-trigger="true"
          data-logi-power={gestures.power || (gestures.charging ? "charging" : "none")}
          style={studioLogi ? { width: studioLogi.width, height: studioLogi.height } : undefined}
          className="relative block w-[120px] h-[130px] rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-400 drop-shadow-[0_8px_16px_rgba(6,182,212,0.25)] cursor-pointer"
        >
          <motion.span
            className="block w-full"
            data-walk-gesture={activeWalkGesture || "none"}
            style={{ transformOrigin: "50% 60%" }}
            animate={activeWalkGesture === "backflip" ? {
              y: [0, 4, -66, -72, -14, 0],
              rotate: [0, 0, 100, 285, 360, 360],
              scaleX: [1, 1.08, 0.84, 0.84, 1.06, 1],
              scaleY: [1, 0.82, 0.9, 0.9, 0.9, 1],
            } : { y: 0, rotate: 0, scaleX: 1, scaleY: 1 }}
            transition={activeWalkGesture === "backflip"
              ? { duration: 1.1, times: [0, 0.12, 0.38, 0.65, 0.9, 1], ease: "easeInOut" }
              : { duration: 0 }}
          >
          <span className="relative block w-full" style={{ transform: gestures.power && powerFacesLeft ? "scaleX(-1)" : undefined }}>
          {gestures.power ? <LogiAimSprite {...powerArm} handPose={gestures.power === "phone" ? "open" : "pointing"} /> : <ByteSprite
            speechBeat={speechBeat}
            pose={
              navigationPhase === "moving" ? (walkDirection === -1 ? "movingLeft" : "moving")
                : navigationPhase === "pointing" || navigationPhase === "tapping" ? "pointing"
                  : navigationPhase === "celebrating" ? "happy"
                    : studioLogi ? (isSpeaking && studioLogi.pose === "idle" ? "speaking" : studioLogi.pose)
                    : isDragging || botState === "flight" ? "moving"
                      : isSpeaking ? "speaking"
                        : activeWalkGesture === "backflip" ? "backflipping"
                          : activeWalkGesture === "wave" ? "waving"
                        : isWalking || botState === "move" ? (walkDirection === -1 ? "movingLeft" : "moving")
                          : isLoading ? "thinking"
                            : isListening || botState === "listen" ? "listening"
                              : botState === "wave" ? "waving"
                                : botState === "happy" ? "happy"
                                  : botState === "tap" ? "review"
                                    : "idle"
            }
          />}
          </span>
          </motion.span>
        </button>
      </motion.div>

      <LogiPowerEffects effect={gestures.effect} origin={powerOrigin} phoneStart={phoneStart} />

      {navigationPhase === "tapping" && (
        <span
          aria-hidden="true"
          className="fixed z-[101] pointer-events-none h-7 w-7 rounded-full border-2 border-cyan-300 bg-cyan-300/20 motion-safe:animate-ping"
          style={{ left: tapPoint.x - 14, top: tapPoint.y - 14 }}
        />
      )}

      {/* ------------------------------------------------------------- */}
      {/* 2. FULL INTERACTION & AUDIO CONTROL SCREEN (OPENS ON TAP)      */}
      {/* ------------------------------------------------------------- */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={chatDrawerRef}
            initial={{ opacity: 0, scale: 0.92, y: 25 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 20 }}
            transition={{ duration: 0.22 }}
            className={`fixed inset-4 sm:inset-auto sm:bottom-10 sm:right-10 transition-all duration-300 ${isExpandedHistory
              ? "w-auto sm:w-[440px] h-auto sm:h-[600px] max-h-[88vh]"
              : "w-auto sm:w-[380px] h-auto sm:h-[310px]"
              } bg-[#080D18]/95 border border-cyan-500/40 rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.85)] backdrop-blur-2xl z-[90] flex flex-col overflow-hidden font-sans select-none`}
          >
            {/* Minimal Header with First Logic Meta Lab Logo */}
            <div className="p-3 px-4 bg-slate-900/90 border-b border-white/10 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="relative w-7 h-7 rounded-lg bg-black/60 border border-white/15 p-1 flex items-center justify-center shrink-0">
                  <Image
                    src="/FLML-01.png"
                    alt="First Logic Meta Lab Logo"
                    fill
                    sizes="28px"
                    className="object-contain filter brightness-0 invert p-0.5"
                    priority
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xs font-black text-white tracking-wide">Logi</h3>
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                </div>
              </div>

              {/* Clean Single Controls: History Expand/Shrink, Speaker, Mic, Close */}
              <div className="flex items-center gap-1.5">
                {/* Toggle Expand / Shrink Size button */}
                <button
                  onClick={() => setIsExpandedHistory(!isExpandedHistory)}
                  className={`p-1.5 rounded-lg border transition-all ${isExpandedHistory
                    ? "bg-cyan-500/20 border-cyan-400 text-cyan-300"
                    : "bg-slate-800/80 border-white/10 text-slate-400 hover:text-white"
                    }`}
                  title={isExpandedHistory ? "Shrink view" : "Expand view"}
                >
                  {isExpandedHistory ? (
                    <Minimize2 className="w-3.5 h-3.5" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5" />
                  )}
                </button>

                {/* Speaker Toggle */}
                <button
                  onClick={() => {
                    stopSpeaking();
                    setIsVoiceMuted(!isVoiceMuted);
                  }}
                  className={`p-1.5 rounded-lg border transition-all ${isVoiceMuted
                    ? "bg-red-500/20 border-red-500/40 text-red-400"
                    : "bg-cyan-500/20 border-cyan-500/40 text-cyan-300"
                    }`}
                  title={isVoiceMuted ? "Unmute Voice" : "Mute Voice"}
                >
                  {isVoiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>

                {/* Mic Toggle */}
                <button
                  onClick={toggleListening}
                  className={`p-1.5 rounded-lg border transition-all ${isListening
                    ? "bg-red-500 border-red-300 text-white animate-pulse"
                    : "bg-slate-800 border-white/15 text-slate-300 hover:text-cyan-400"
                    }`}
                  title={isListening ? "Listening... click to stop" : "Speak"}
                >
                  {isListening ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
                </button>

                {/* Close Drawer Button */}
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* High-Intent Discovery Starters */}
            <div className="px-3 py-1.5 bg-black/40 border-b border-white/5 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
              <button
                onClick={() => handleSendMessage("We have a project idea and need an architectural roadmap.")}
                className="text-[8px] font-medium bg-slate-900/90 hover:bg-cyan-950/60 border border-white/10 hover:border-cyan-500/40 text-slate-300 px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
              >
                💡 Brainstorm My Idea
              </button>
              <button
                onClick={() => handleSendMessage("What makes First Logic's software architecture superior to standard agency development?")}
                className="text-[8px] font-medium bg-slate-900/90 hover:bg-cyan-950/60 border border-white/10 hover:border-cyan-500/40 text-slate-300 px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
              >
                ⚡ Why First Logic Architecture?
              </button>
              <button
                onClick={() => handleSendMessage("Take me through your Architecture suite and live system demonstrations.")}
                className="text-[8px] font-medium bg-slate-900/90 hover:bg-cyan-950/60 border border-white/10 hover:border-cyan-500/40 text-slate-300 px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
              >
                🏛️ Explore Architecture Suite
              </button>
              <button
                onClick={() => handleSendMessage("I want to discuss technical feasibility and pricing for my project.")}
                className="text-[8px] font-medium bg-slate-900/90 hover:bg-cyan-950/60 border border-white/10 hover:border-cyan-500/40 text-slate-300 px-2.5 py-1 rounded-full whitespace-nowrap transition-colors"
              >
                💼 Scope & Estimation
              </button>
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3.5 scrollbar-thin">
              {/* Show only the latest conversation exchange in compact mode, or full history when expanded */}
              {(isExpandedHistory ? messages : messages.slice(-2)).map((m) => {
                const isUser = m.role === "user";
                return (
                  <div key={m.id} className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
                    <div
                      className={`max-w-[88%] text-[10.5px] p-3 rounded-2xl leading-relaxed ${isUser
                        ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-tr-none shadow-md"
                        : "bg-slate-900/90 border border-cyan-500/25 text-slate-200 rounded-tl-none shadow-lg"
                        }`}
                    >
                      {/* Message Content with proper bold formatting */}
                      {renderFormattedMessage(m.content)}
                    </div>
                    <span className="text-[7px] font-mono text-slate-500 mt-0.5 px-1">{m.timestamp}</span>
                  </div>
                );
              })}

              {!isExpandedHistory && messages.length > 2 && (
                <div className="text-center pt-1">
                  <button
                    onClick={() => setIsExpandedHistory(true)}
                    className="text-[9px] font-mono text-cyan-400/80 hover:text-cyan-300 underline underline-offset-4"
                  >
                    View previous {messages.length - 2} messages…
                  </button>
                </div>
              )}

              {/* Real-time Voice Speech Indicator */}
              {interimTranscript && (
                <div className="flex justify-end">
                  <div className="bg-cyan-950/80 border border-cyan-500/40 text-cyan-200 text-[10px] p-2 rounded-xl italic animate-pulse">
                    “{interimTranscript}…”
                  </div>
                </div>
              )}

              {/* AI Processing Status */}
              {isLoading && (
                <div className="flex items-center gap-1.5 text-cyan-400 text-[9px] font-mono p-2">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                  <span>Logi is architecting solution…</span>
                </div>
              )}

              {/* Lead Capture Intake Form */}
              {showLeadForm && !leadSubmitted && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-gradient-to-br from-cyan-950/90 via-slate-900 to-slate-950 border border-cyan-400/40 rounded-2xl p-3.5 space-y-2.5 shadow-2xl"
                >
                  <div className="flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
                    <h4 className="text-[10.5px] font-black text-white">Direct Engineering Discovery</h4>
                  </div>
                  <p className="text-[8px] text-slate-300">
                    Connect with our Senior Solutions Architect to receive an official system architecture blueprint and investment timeline.
                  </p>

                  <form onSubmit={handleLeadSubmit} className="space-y-2">
                    {leadError && <p role="alert" className="text-xs text-red-300">{leadError}</p>}
                    <input
                      type="text"
                      placeholder="Your Full Name *"
                      maxLength={120}
                      disabled={isSubmittingLead}
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 focus:border-cyan-400 text-white text-[9.5px] px-3 py-1.5 rounded-xl outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Email or WhatsApp / Phone *"
                      maxLength={200}
                      disabled={isSubmittingLead}
                      required
                      value={leadContact}
                      onChange={(e) => setLeadContact(e.target.value)}
                      className="w-full bg-black/60 border border-white/15 focus:border-cyan-400 text-white text-[9.5px] px-3 py-1.5 rounded-xl outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingLead}
                      className="w-full py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-black font-black text-[9px] rounded-xl flex items-center justify-center gap-1 shadow-md transition-all disabled:opacity-50"
                    >
                      {isSubmittingLead ? "Transmitting..." : "Connect with FLML Engineering Team"}
                      <ArrowRight className="w-3 h-3 text-black" />
                    </button>
                  </form>
                </motion.div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-2.5 px-3 bg-slate-950/90 border-t border-white/10 shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  placeholder={isListening ? "Listening to your voice..." : "Ask Logi anything or describe your vision..."}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  className="flex-1 bg-black/70 border border-white/15 focus:border-cyan-400 text-white text-[10px] px-3.5 py-2.5 rounded-xl outline-none transition-colors placeholder:text-slate-500"
                />

                <button
                  type="submit"
                  disabled={!inputValue.trim() || isLoading}
                  className="p-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 text-black font-bold rounded-xl disabled:opacity-40 transition-colors shadow shrink-0"
                >
                  <Send className="w-3.5 h-3.5 text-black" />
                </button>
              </form>
              {!leadSubmitted && <button type="button" onClick={() => { setLeadError(""); setShowLeadForm(true); }}
                className="mt-2 text-xs text-cyan-300 underline underline-offset-4">Contact the FLML team</button>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

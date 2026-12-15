// ===== EDIT THIS FILE TO CHANGE YOUR WEBSITE =====
// To add an app: upload its APK into the apps/ folder and screenshots into images/,
// then copy one block below and change the values. Delete a block to remove an app.
const SITE = {
  name: "Rustic Lab",
  tagline: "Handcrafted apps, tools and games. Tap any app for screenshots, details and downloads.",
  issues: "https://github.com/NotRushXD/Website/issues/new",
  contact: "rustassistant10@gmail.com"   // Report bug / Support opens an email to this address
};

// Default categories (admin can add / delete more from the Admin menu on the site)
const CATEGORIES = ["Apps", "Games", "Websites"];

const APPS = [
  {
    id: "nova",                       // unique short name (used in share links)
    name: "Nova Assistant",
    tag: "Your personal AI helper",
    category: "Apps",
    version: "1.0",
    size: "18 MB",
    icon: "🤖",                       // emoji icon
    image: "",                        // or an icon image, e.g. "images/nova.png"
    color: "#c8501e",                 // card glow colour
    description: "Calendar, alarms, chat, math and voice in one smart assistant.",
    features: ["📅 Smart calendar", "⏰ Alarms and timers", "🎙️ Voice mode", "🧮 Instant math"],
    changelog: ["1.0 - First release"],
    screenshots: [],                  // e.g. ["images/nova1.png", "images/nova2.png"]
    file: "",                         // e.g. "apps/nova.apk"  (shows the Download button)
    link: "",                         // or any external download link (GitHub Release, Drive...)
    website: "",
    source: ""
  },
  {
    id: "pixel-quest",
    name: "Pixel Quest",
    tag: "Retro adventure game",
    category: "Games",
    version: "0.8",
    size: "64 MB",
    icon: "🎮",
    image: "",
    color: "#dd2476",
    description: "Jump, dodge and collect your way through glowing worlds.",
    features: ["🕹️ 20 levels", "🏆 Leaderboards", "🎵 Chiptune music", "📴 Plays offline"],
    changelog: ["0.8 - New boss level", "0.7 - Speed fixes"],
    screenshots: [], file: "", link: "", website: "", source: ""
  },
  {
    id: "orbit-notes",
    name: "Orbit Notes",
    tag: "Notes that float with you",
    category: "Apps",
    version: "2.1",
    size: "9 MB",
    icon: "📝",
    image: "",
    color: "#e0a526",
    description: "Fast, beautiful notes with folders, tags and dark mode.",
    features: ["🏷️ Tags", "🌙 Dark mode", "🔒 Private by default", "☁️ Easy export"],
    changelog: ["2.1 - Tag search"],
    screenshots: [], file: "", link: "", website: "", source: ""
  }
];

const NEWS = [
  { title: "Welcome to Rustic Lab 🎉", date: "2026-12-15", text: "My apps now live in one place. More coming soon!" }
];

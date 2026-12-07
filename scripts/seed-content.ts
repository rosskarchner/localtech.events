// Fictional content for the demo instance. Every group, venue and person is invented;
// none of these are real organizations.

export type SeedGroup = {
  slug: string;
  tags: string[];
  name: string;
  tagline: string;
  description: string;
  website?: string;
  series: { title: string; rule: string; firstLocal: string; minutes: number; venue: string; address: string; online?: string; description: string }[];
  oneOffs: { title: string; tags?: string[]; venue: string; address: string; online?: string; description: string; minutes: number }[];
  topics: string[];
};

export const VENUES = [
  { venue: "The Foundry Loft (fictional)", address: "1200 Example Ave NW, Washington, DC" },
  { venue: "Capitol Commons Coworking (fictional)", address: "455 Sample St NE, Washington, DC" },
  { venue: "Riverside Library, Room B (fictional)", address: "88 Placeholder Rd SE, Washington, DC" },
  { venue: "Navy Yard Taproom back room (fictional)", address: "21 Demo Pl SE, Washington, DC" },
  { venue: "Dupont Makerspace (fictional)", address: "1730 Imaginary Cir NW, Washington, DC" },
  { venue: "Arlington Innovation Hall (fictional)", address: "900 Notreal Blvd, Arlington, VA" },
  { venue: "Silver Spring Civic Room (fictional)", address: "8600 Fakery Ln, Silver Spring, MD" },
];

export const GROUPS: SeedGroup[] = [
  {
    slug: "potomac-rustaceans",
    tags: ["rust", "systems", "beginner-friendly"],
    name: "Potomac Rustaceans",
    tagline: "Rust programmers along the river. Beginners very welcome.",
    description:
      "We meet monthly for one talk and a lot of pairing. Whether you're fighting the borrow checker for the first time or shipping Rust in production, bring a laptop.\n\n**Code of conduct:** be kind, assume good faith, and share the pizza.",
    series: [
      { title: "Rust Monthly: Talk + Pairing", rule: "FREQ=MONTHLY;BYDAY=2TU", firstLocal: "18:30", minutes: 150, venue: VENUES[0].venue, address: VENUES[0].address, description: "One 30-minute talk, then pair on whatever you're working on. Talk topics are posted in the forum a week ahead." },
    ],
    oneOffs: [
      { title: "Intro to Async Rust Workshop", tags: ["workshop"], venue: VENUES[4].venue, address: VENUES[4].address, minutes: 240, description: "A hands-on Saturday workshop: futures, tokio, and why your program isn't doing anything. Laptops required." },
    ],
    topics: ["Anyone using Rust for embedded at work?", "Slides from last month's talk on error handling", "Looking for a co-speaker for a WASM talk"],
  },
  {
    slug: "anacostia-data-collective",
    tags: ["data", "civic-tech", "open-data"],
    name: "Anacostia Data Collective",
    tagline: "Civic data, open datasets and the people who clean them.",
    description:
      "A community of analysts, journalists, and residents who use open data to understand the city. We run data clinics where you can bring a messy spreadsheet and leave with answers.",
    series: [
      { title: "Open Data Clinic", rule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=TH", firstLocal: "18:00", minutes: 120, venue: VENUES[2].venue, address: VENUES[2].address, description: "Drop in with a dataset or a question. Volunteers help with spreadsheets, SQL, Python and R." },
    ],
    oneOffs: [
      { title: "Datathon: Bus Reliability", tags: ["hackathon", "transit"], venue: VENUES[1].venue, address: VENUES[1].address, minutes: 480, description: "A one-day datathon digging into (fictional) bus arrival data. Teams form at 9:30." },
    ],
    topics: ["Which open datasets do you wish existed?", "Tips for geocoding addresses without paying for an API", "Data clinic recap: the great parking ticket spreadsheet"],
  },
  {
    slug: "capital-js",
    tags: ["javascript", "typescript", "web"],
    name: "Capital JS",
    tagline: "JavaScript, TypeScript and the web platform.",
    description: "Monthly talks on frontend, Node and everything in between, plus a lightning-talk night every quarter. Speakers of all experience levels welcome: we'll help you prepare.",
    series: [
      { title: "Capital JS Monthly", rule: "FREQ=MONTHLY;BYDAY=-1WE", firstLocal: "18:30", minutes: 120, venue: VENUES[1].venue, address: VENUES[1].address, description: "Two talks, food, and plenty of time to hang out." },
    ],
    oneOffs: [
      { title: "Lightning Talk Night", tags: ["lightning-talks"], venue: VENUES[3].venue, address: VENUES[3].address, minutes: 150, description: "Ten 5-minute talks. Sign up in the forum thread." },
    ],
    topics: ["Is anyone actually using the new CSS anchor positioning?", "Lightning talk signup thread", "Show us what you're building this month"],
  },
  {
    slug: "dc-civic-hack-night",
    tags: ["civic-tech", "volunteering", "open-source"],
    name: "Civic Hack Night (DC)",
    tagline: "Weekly volunteer projects for nonprofits and public-interest groups.",
    description: "Every Tuesday we work on open-source projects that help local nonprofits. New volunteers get a quick orientation at the start of each night.",
    series: [
      { title: "Civic Hack Night", rule: "FREQ=WEEKLY;BYDAY=TU", firstLocal: "18:30", minutes: 180, venue: VENUES[0].venue, address: VENUES[0].address, description: "Project pitches at 6:45, then break into teams. Not a coder? Designers, writers and researchers are needed too." },
    ],
    oneOffs: [],
    topics: ["Project pitch: volunteer shift scheduler for a food pantry", "What made you stick around after your first hack night?", "Accessibility audit checklist we use on every project"],
  },
  {
    slug: "pythonistas-of-the-district",
    tags: ["python", "data", "beginner-friendly"],
    name: "Pythonistas of the District",
    tagline: "Python for data, web, scripting and fun.",
    description: "A friendly Python user group. Monthly meetups with talks and a beginners' track, plus a study group for people just getting started.",
    series: [
      { title: "Python Monthly Meetup", rule: "FREQ=MONTHLY;BYDAY=1TH", firstLocal: "18:30", minutes: 120, venue: VENUES[5].venue, address: VENUES[5].address, description: "Talks plus a beginners' corner with mentors." },
      { title: "Beginners' Study Group (online)", rule: "FREQ=WEEKLY;BYDAY=SU", firstLocal: "16:00", minutes: 90, venue: "Online", address: "", online: "https://example.com/video-room", description: "Work through exercises together. Cameras optional." },
    ],
    oneOffs: [],
    topics: ["uv vs poetry vs pip-tools in 2026?", "Study group is starting a new book: vote here", "Favorite talks from PyCon this year"],
  },
  {
    slug: "beltway-cloud-builders",
    tags: ["cloud", "devops", "serverless"],
    name: "Beltway Cloud Builders",
    tagline: "Hands-on cloud architecture, serverless and infrastructure as code.",
    description: "Practitioners sharing what actually works in the cloud. Expect war stories, live demos, and honest cost numbers.",
    series: [
      { title: "Cloud Builders Meetup", rule: "FREQ=MONTHLY;BYDAY=3WE", firstLocal: "18:00", minutes: 120, venue: VENUES[5].venue, address: VENUES[5].address, description: "One deep-dive talk and an open Q&A on whatever's on fire at your job." },
    ],
    oneOffs: [
      { title: "Hands-on: Deploying a Full-Stack App in an Afternoon", tags: ["workshop", "aws"], venue: VENUES[1].venue, address: VENUES[1].address, minutes: 210, description: "Bring a laptop with Node installed. We'll take a web app from zero to a live URL." },
    ],
    topics: ["What does your team's cloud bill actually look like?", "Postmortem write-ups worth reading", "How do you handle secrets in CI?"],
  },
  {
    slug: "district-design-systems",
    tags: ["design", "accessibility", "web"],
    name: "District Design Systems",
    tagline: "Designers and engineers building shared UI at scale.",
    description: "For people who maintain component libraries, design tokens and style guides, or wish their organization had one.",
    series: [
      { title: "Design Systems Coffee", rule: "FREQ=MONTHLY;BYDAY=2SA", firstLocal: "10:00", minutes: 90, venue: VENUES[4].venue, address: VENUES[4].address, description: "An informal Saturday-morning chat. Bring questions and screenshots." },
    ],
    oneOffs: [
      { title: "Panel: Accessible Components in Government Sites", tags: ["govtech"], venue: VENUES[2].venue, address: VENUES[2].address, minutes: 120, description: "Three practitioners on building accessible component libraries for public-sector sites." },
    ],
    topics: ["How do you version your design tokens?", "Our component library adoption numbers after a year", "Figma-to-code handoff: what's working for you?"],
  },
  {
    slug: "women-who-ship-dc",
    tags: ["mentorship", "careers", "diversity"],
    name: "Women Who Ship DC",
    tagline: "Mentorship and project nights for women and nonbinary technologists.",
    description: "We pair people early in their careers with experienced mentors and hold monthly project nights where everyone ships something small.",
    series: [
      { title: "Ship-It Project Night", rule: "FREQ=MONTHLY;BYDAY=1MO", firstLocal: "18:30", minutes: 150, venue: VENUES[0].venue, address: VENUES[0].address, description: "Pick a small goal, work on it, and demo it at the end of the night." },
    ],
    oneOffs: [
      { title: "Resume and Portfolio Review", tags: ["careers"], venue: VENUES[6].venue, address: VENUES[6].address, minutes: 150, description: "One-on-one reviews with volunteer hiring managers." },
    ],
    topics: ["Mentor matching for the spring cohort is open", "What I learned from my first year as a tech lead", "Salary negotiation resources thread"],
  },
  {
    slug: "dmv-security-collective",
    tags: ["security", "ctf"],
    name: "DMV Security Collective",
    tagline: "Defensive security, CTF practice and responsible disclosure.",
    description: "Talks and practice sessions for defenders. Our monthly CTF practice night is beginner friendly. Everything here is legal and ethical, and we will ask you to leave if it isn't.",
    series: [
      { title: "CTF Practice Night", rule: "FREQ=MONTHLY;BYDAY=4TH", firstLocal: "19:00", minutes: 150, venue: VENUES[3].venue, address: VENUES[3].address, description: "Work through beginner and intermediate challenges in teams." },
    ],
    oneOffs: [],
    topics: ["Good intro CTF platforms for absolute beginners", "Threat modeling exercise from last meetup", "Password manager rollout at a small nonprofit: lessons"],
  },
  {
    slug: "hardware-hackers-silver-spring",
    tags: ["hardware", "maker", "iot"],
    name: "Hardware Hackers Silver Spring",
    tagline: "Microcontrollers, soldering and blinking lights.",
    description: "An open workshop for electronics tinkerers. We have soldering irons, an oscilloscope and a drawer full of sensors.",
    series: [
      { title: "Open Workshop Night", rule: "FREQ=WEEKLY;INTERVAL=2;BYDAY=WE", firstLocal: "19:00", minutes: 150, venue: VENUES[6].venue, address: VENUES[6].address, description: "Bring a project or start one. Kits available for beginners." },
    ],
    oneOffs: [
      { title: "Learn to Solder: Build a Badge", tags: ["workshop", "family-friendly"], venue: VENUES[6].venue, address: VENUES[6].address, minutes: 180, description: "Build a blinking LED badge. All materials provided; ages 12+ with a parent." },
    ],
    topics: ["Recommendations for a first oscilloscope?", "Show-and-tell: e-ink weather display", "Where do you buy components locally?"],
  },
  {
    slug: "ai-practitioners-dc",
    tags: ["ai", "llm", "data"],
    name: "AI Practitioners DC",
    tagline: "Building with language models: evaluations, retrieval, agents.",
    description: "For engineers who ship LLM features. We focus on evaluation, reliability and cost, and spend less time on hype.",
    series: [
      { title: "AI Practitioners Meetup", rule: "FREQ=MONTHLY;BYDAY=2TH", firstLocal: "18:30", minutes: 120, venue: VENUES[1].venue, address: VENUES[1].address, description: "Two practical talks plus a show-and-tell of things people built this month." },
    ],
    oneOffs: [
      { title: "Workshop: Writing Evals That Catch Real Bugs", tags: ["workshop"], venue: VENUES[4].venue, address: VENUES[4].address, minutes: 180, description: "Hands-on session building an evaluation suite for a small retrieval app." },
    ],
    topics: ["How are you evaluating agent workflows?", "Cheap ways to run small models locally", "Share your most useful system prompt patterns"],
  },
  {
    slug: "game-devs-of-the-potomac",
    tags: ["gamedev", "design", "indie"],
    name: "Game Devs of the Potomac",
    tagline: "Indie game developers, artists and composers.",
    description: "Playtest nights, game jams and a lot of talking about scope creep.",
    series: [
      { title: "Playtest Night", rule: "FREQ=MONTHLY;BYDAY=3FR", firstLocal: "19:00", minutes: 180, venue: VENUES[3].venue, address: VENUES[3].address, description: "Bring a build, get feedback, play other people's games." },
    ],
    oneOffs: [
      { title: "48-Hour Game Jam Kickoff", tags: ["hackathon"], venue: VENUES[0].venue, address: VENUES[0].address, minutes: 120, description: "Theme announced at 7pm. Teams form on the spot." },
    ],
    topics: ["Godot vs Unity for a first 2D game?", "Our jam game post-mortem", "Looking for a pixel artist for a small puzzle game"],
  },
];

export const TOWN_SQUARE: { title: string; body: string; tags?: string[] }[] = [
  { title: "Welcome! Introduce yourself here", body: "New to the area or to this site? Tell us what you work on and what kind of events you're looking for." },
  { title: "What's the best coworking spot for a remote developer?", tags: ["remote-work"], body: "Looking for somewhere with reliable Wi-Fi, good coffee, and reasonable day passes." },
  { title: "Ask: how do you find out about tech events in this city?", tags: ["organizing"], body: "Besides this site, obviously. Newsletters? Slack groups? Word of mouth?" },
  { title: "Hiring thread: who's hiring this month?", tags: ["careers", "jobs"], body: "One post per company, please. Include remote or onsite, and a salary range." },
  { title: "Venue hosts: share what you can offer meetups", tags: ["organizing"], body: "If your office or business can host a group in the evening, post the details here." },
  { title: "Has anyone organized a cross-group mega-meetup?", tags: ["organizing"], body: "Thinking about a spring event where five or six groups each host a track." },
  { title: "Transit tips for getting to evening meetups", tags: ["transit"], body: "Which venues are easy by bus or rail late at night?" },
  { title: "Feature request: what should this site do next?", body: "Tell us what would make this more useful." },
  { title: "The quiet value of a small meetup", body: "I've gotten more out of 12-person meetups than 300-person conferences. Anyone else?" },
  { title: "Looking for a mentor in data engineering", tags: ["mentorship", "data"], body: "Three years of analytics experience, trying to move into data engineering. Happy to buy coffee." },
  { title: "Childcare at meetups: has anyone tried it?", tags: ["organizing", "family-friendly"], body: "Wondering whether groups have had success offering childcare for evening events." },
  { title: "Best local podcasts about tech and the city?", body: "" },
];

export const LINKS = [
  "https://example.com/blog/scaling-a-volunteer-project",
  "https://example.org/notes/what-we-learned-running-meetups",
  "https://example.net/posts/accessible-forms-checklist",
  "https://example.com/articles/open-data-portal-review",
  "https://example.org/talks/borrow-checker-for-humans",
];

export const COMMENTS = [
  "This is great, thanks for sharing.",
  "We ran into the same thing last year. What finally worked was writing it down and making it someone's job.",
  "+1. I'd come to this.",
  "Counterpoint: it depends a lot on team size. For a group of three it's overkill.",
  "Do you have the slides somewhere?",
  "I'll bring a couple of people from my team.",
  "Small correction: the second step only applies if you're on the newer version.",
  "Honestly the best part of the last meetup was the hallway conversation afterwards.",
  "Happy to help organize if you need volunteers.",
  "Has anyone measured this, or is it vibes? Genuinely asking.",
  "This would make a good lightning talk.",
  "We tried that and it didn't stick. Curious what you did differently.",
  "Bookmarking this thread.",
  "The docs for this are rough, so a write-up would help a lot of people.",
  "Agree with the above. Start small and iterate.",
  "Is there a recording for those of us who couldn't make it?",
  "I'd love a beginner-friendly version of this.",
  "Our nonprofit has the exact problem described here. DM me if you want a real-world test case.",
  "Strong recommend. Changed how I think about it.",
  "Can we do this one on a weekend? Weeknights are tough for parents.",
  "Thanks for organizing! It was my first time and everyone was very welcoming.",
  "The venue was a bit hard to find. A sign at the entrance would help.",
  "Spicy take, but I think you're right.",
  "Following. We're evaluating the same tools now.",
];

export const TOPIC_BODIES = [
  "Curious what everyone here thinks. We've been going back and forth on it at work and I'd love some outside perspective.",
  "Posting this here because it came up at the last meetup and we ran out of time.",
  "Sharing in case it's useful. Happy to answer questions in the comments.",
  "Looking for recommendations. Budget is small, enthusiasm is high.",
  "Long-time lurker, first post. Be gentle.",
];

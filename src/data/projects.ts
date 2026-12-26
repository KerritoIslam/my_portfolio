export type ProjectCategory = 'published' | 'rnd' | 'team' | 'academic' | 'product';

export interface ProjectLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface ProjectFact {
  label: string;
  value: string;
}

export type ProjectMedia =
  | {
      kind: 'screens';
      images: { src: string; alt: string }[];
      code: string;
    }
  | {
      kind: 'wide';
      src: string;
      alt: string;
    }
  | {
      kind: 'visual';
      code: string;
      text: string;
    };

export interface Project {
  id: string;
  code: string;
  title: string;
  category: ProjectCategory;
  statusLabel: string;
  statusClass: string;
  date: string;
  role: string;
  lede: string;
  bullets: string[];
  stack: string[];
  note?: { label: string; text: string };
  links: ProjectLink[];
  media: ProjectMedia;
  facts: ProjectFact[];
}

const GITHUB = 'https://github.com/KerritoIslam';

export const projects: Project[] = [
  {
    id: 'amerli',
    code: 'AMR',
    title: 'Amerli',
    category: 'published',
    statusLabel: 'Published product',
    statusClass: 'status--live',
    date: '2024 — Present',
    role: 'Flutter Developer · Independent',
    lede: 'B2B e-commerce for Algerian supermarkets and wholesalers, built and shipped to Google Play.',
    bullets: [
      'Shipped a production Flutter e-commerce app for Algerian supermarkets and wholesalers, with dynamic interfaces that adapt to each user account.',
      'Built BLoC state boundaries and Clean Architecture across domain, data and presentation layers, keeping features isolated as the product grew.',
      'Implemented adaptive phone and tablet layouts, then owned the release pipeline: build signing, Play Store listing management and versioned rollouts.',
      'Integrated Firebase Authentication, Cloud Firestore and Cloud Messaging behind repository interfaces.',
      'Iterated through 3+ post-launch releases without forced rollbacks, folding user feedback into versioned updates.',
    ],
    stack: [
      'Flutter',
      'Dart',
      'BLoC',
      'Clean Architecture',
      'Firebase Auth',
      'Cloud Firestore',
      'Cloud Messaging',
      'Google Play',
    ],
    note: {
      label: 'Release note',
      text: 'Published on Google Play. The screens shown here are taken from the live store listing.',
    },
    links: [
      {
        label: 'View on Google Play',
        href: 'https://play.google.com/store/apps/details?id=com.islam.ammerli',
        external: true,
      },
      { label: 'Source on GitHub', href: `${GITHUB}/3amerli_app`, external: true },
    ],
    media: {
      kind: 'screens',
      code: 'AMR',
      images: [
        {
          src: './assets/projects/amerli/screen-1.webp',
          alt: 'Amerli app home screen with product categories',
        },
        {
          src: './assets/projects/amerli/screen-2.webp',
          alt: 'Amerli app product catalogue screen',
        },
        {
          src: './assets/projects/amerli/screen-5.webp',
          alt: 'Amerli app account screen',
        },
      ],
    },
    facts: [
      { label: 'Role', value: 'Flutter Developer · Independent' },
      { label: 'Timeline', value: '01/2024 — Present' },
      { label: 'Type', value: 'Published product' },
      { label: 'Platform', value: 'Google Play · Android' },
      { label: 'Focus', value: 'E-commerce · B2B' },
    ],
  },
  {
    id: 'walsey',
    code: 'W',
    title: 'Walsey',
    category: 'rnd',
    statusLabel: 'Personal R&D',
    statusClass: 'status--rnd',
    date: 'Ongoing',
    role: 'Voice + BLE · Multi-package R&D',
    lede: 'An offline voice assistant and BLE lighting prototype for Windows and Android, built as reusable Dart packages.',
    bullets: [
      'Built a multi-package Dart and Flutter prototype spanning Windows and Android apps plus pure-Dart packages for speech recognition, parsing and planning.',
      'Integrated whisper.cpp through hand-written dart:ffi inside a dedicated worker isolate; Vosk remains available as a streaming fallback.',
      'Feeds 16 kHz mono PCM16 audio through Pcm16Assembler, which carries trailing bytes between chunks so only complete little-endian samples reach the engine.',
      'Keeps recognition, interpretation and execution separate: transcripts pass through a deterministic parser and a root CommandRegistry allowlist before an action is planned.',
      'The main app executes only validated plans through typed LedControlService calls; BLE LEDDMX uses 9-byte frames sent through a serialized queue.',
      'Android BLE GATT discovery and connection are hardware-confirmed against an LEDDMX-03-6B4A controller.',
    ],
    stack: ['Flutter', 'Dart FFI', 'whisper.cpp', 'Vosk', 'BLE', 'Worker isolates'],
    note: {
      label: 'Verified status',
      text: 'Recognition, parser, planner and test suites are implemented. Android BLE GATT discovery and connection are hardware-confirmed, but no LEDDMX frame has been transmitted to hardware, Windows BLE is not hardware-validated, and no wake-word model ships. The app reports these limits instead of implying device state.',
    },
    links: [{ label: 'View repository', href: `${GITHUB}/walsey`, external: true }],
    media: {
      kind: 'visual',
      code: 'W',
      text: 'Offline speech → deterministic parser → validated LED plan. Hardware limits are reported inside the app.',
    },
    facts: [
      { label: 'Role', value: 'Design · Dart packages · App integration' },
      { label: 'Timeline', value: 'Ongoing' },
      { label: 'Type', value: 'Personal R&D prototype' },
      { label: 'Platforms', value: 'Windows · Android' },
      { label: 'Status', value: 'Recognition & parser implemented' },
    ],
  },
  {
    id: 'apexrl',
    code: 'RL',
    title: 'APEX RL',
    category: 'rnd',
    statusLabel: 'Personal R&D',
    statusClass: 'status--rnd',
    date: '2026',
    role: 'Sim · Env · Telemetry',
    lede: 'A 2D top-down racing simulator and Gymnasium environment built on one shared deterministic core.',
    bullets: [
      'Built a Python/Pygame racing simulator and Gymnasium environment that share one deterministic, rendering-free core.',
      'Designed 3 circuits with a 13-float observation vector: 7 ray sensors plus velocity and other task-relevant state.',
      'Exposed discrete 7-action and continuous control modes, with reward shaping and anti-exploit checkpoints.',
      'Kept rollouts reproducible with seeded resets and deterministic stepping; covered the core with 191 headless pytest tests.',
      'Rendered a telemetry debug view with rays, racing line and checkpoint overlays — the screenshot shown is from the real project.',
    ],
    stack: ['Python', 'Pygame', 'Gymnasium', 'NumPy', 'pytest'],
    note: {
      label: 'About the demo',
      text: 'The browser animation on this page is a lightweight illustration of the loop. The actual simulator, environment and tests live in the Python repository.',
    },
    links: [
      {
        label: 'View repository',
        href: `${GITHUB}/apex-rl-racing-simulator`,
        external: true,
      },
    ],
    media: {
      kind: 'wide',
      src: './assets/projects/apex-rl.webp',
      alt: 'APEX RL Neon Challenge circuit with sensor rays and telemetry overlay',
    },
    facts: [
      { label: 'Role', value: 'Simulation · RL environment · Tooling' },
      { label: 'Timeline', value: '2026' },
      { label: 'Type', value: 'Personal R&D' },
      { label: 'Circuits', value: '3' },
      { label: 'Tests', value: '191 headless pytest tests' },
    ],
  },
  {
    id: 'mura',
    code: 'M',
    title: 'Mura Platform',
    category: 'team',
    statusLabel: 'Team project',
    statusClass: 'status--team',
    date: '09/2023 — 06/2024',
    role: 'Flutter UI Lead · 5-person sub-team',
    lede: 'A real-time healthcare platform where patients, coaches and admins share tracking, messaging, calls and community tools.',
    bullets: [
      'Led Flutter UI across 5+ modules: real-time map tracking, in-app chat, video calling, polls, community feeds and online coaching.',
      'Designed BLoC boundaries across patient, coach and admin roles so the five-person sub-team could work in parallel without state leakage.',
      'Coordinated API contracts with the backend developer and implemented the Dart data and repository layer over REST APIs.',
      'Collaborated within a five-person delivery sub-team in a larger cross-functional team that included senior engineers, a project manager and dedicated review and delivery sub-teams, following feature-branch, pull-request and shared Clean Architecture practices.',
    ],
    stack: ['Flutter', 'Dart', 'BLoC', 'Clean Architecture', 'REST API', 'Git'],
    note: {
      label: 'Team context',
      text: 'Team project at ESI-SBA (Higher School of Computer Science), delivered between September 2023 and June 2024 within a large cross-functional team. The wider team included senior engineers, a project manager and dedicated review and delivery sub-teams; I collaborated in a five-person delivery sub-team.',
    },
    links: [],
    media: {
      kind: 'visual',
      code: 'M',
      text: 'Three role spaces — patient, coach and admin — over shared Clean Architecture boundaries.',
    },
    facts: [
      { label: 'Role', value: 'Flutter UI Lead · 5-person sub-team' },
      { label: 'Timeline', value: '09/2023 — 06/2024' },
      { label: 'Type', value: 'Team project · ESI-SBA' },
      { label: 'Team', value: 'Cross-functional · senior devs, PM & sub-teams' },
      { label: 'Modules', value: '5+ real-time modules' },
      { label: 'Roles', value: 'Patient · Coach · Admin' },
    ],
  },
  {
    id: 'donation',
    code: 'DP',
    title: 'Donation Platform',
    category: 'academic',
    statusLabel: 'Academic project',
    statusClass: 'status--academic',
    date: '01/2025 — 05/2025',
    role: 'Flutter Developer · Academic project',
    lede: 'A donation platform UI built from Figma specifications and wired to a GraphQL backend.',
    bullets: [
      'Built 10+ Flutter screens from Figma specifications using reusable widgets, shared navigation and responsive layouts.',
      'Integrated a GraphQL backend with typed queries and mutations, covering campaign listing and pagination.',
      'Added optimistic updates and explicit loading, empty and error states so the interface stayed responsive to network conditions.',
      'Kept UI components reusable across screens to stay consistent as the flow grew beyond ten views.',
    ],
    stack: ['Flutter', 'Dart', 'GraphQL', 'Figma'],
    links: [],
    media: {
      kind: 'visual',
      code: 'DP',
      text: '10+ screens · typed GraphQL queries and mutations · pagination · optimistic updates.',
    },
    facts: [
      { label: 'Role', value: 'Flutter Developer · Academic project' },
      { label: 'Timeline', value: '01/2025 — 05/2025' },
      { label: 'Type', value: 'Academic project' },
      { label: 'Backend', value: 'GraphQL · typed queries & mutations' },
    ],
  },
  {
    id: 'growpath',
    code: 'GP',
    title: 'GrowPath',
    category: 'product',
    statusLabel: 'Product build',
    statusClass: 'status--product',
    date: '06/2024 — 09/2024',
    role: 'Flutter Developer · Product build',
    lede: 'A student–recruiter platform with two role-based flows for discovering and applying to opportunities.',
    bullets: [
      'Built the Flutter interface across 8+ screens for two user roles: students and recruiters.',
      'Integrated REST endpoints for opportunity listings, applications and application approval flows.',
      'Connected the client to a Django/PostgreSQL backend documented in the project repository.',
      'Focused on clear navigation and state handling between the student and recruiter journeys.',
    ],
    stack: ['Flutter', 'REST', 'Django', 'PostgreSQL'],
    links: [{ label: 'View repository', href: `${GITHUB}/growPath`, external: true }],
    media: {
      kind: 'visual',
      code: 'GP',
      text: 'Student → recruiter flows · 8+ screens · REST integration over a Django/PostgreSQL backend.',
    },
    facts: [
      { label: 'Role', value: 'Flutter Developer · Product build' },
      { label: 'Timeline', value: '06/2024 — 09/2024' },
      { label: 'Type', value: 'Product build' },
      { label: 'Backend', value: 'Django · PostgreSQL' },
    ],
  },
  {
    id: 'bsc',
    code: 'BSC',
    title: 'BSC App',
    category: 'product',
    statusLabel: 'Product build',
    statusClass: 'status--product',
    date: '03/2024 — 06/2024',
    role: 'Flutter Developer · Design → Flutter',
    lede: 'A location-aware city services app for Boumerdes residents, designed in Figma and built in Flutter.',
    bullets: [
      'Built a location-aware service discovery flow that surfaces nearby city services for Boumerdes residents.',
      'Implemented adaptive layouts across phone and tablet form factors.',
      'Turned a 15+ widget Figma design system into reusable Flutter components.',
      'Kept the interface consistent across service listings and detail views.',
    ],
    stack: ['Flutter', 'Dart', 'Adaptive UI', 'Figma'],
    links: [{ label: 'View repository', href: `${GITHUB}/bsc_app`, external: true }],
    media: {
      kind: 'visual',
      code: 'BSC',
      text: 'Location-aware city services · adaptive layouts · 15+ reusable Figma widgets.',
    },
    facts: [
      { label: 'Role', value: 'Flutter Developer · Design → Flutter' },
      { label: 'Timeline', value: '03/2024 — 06/2024' },
      { label: 'Type', value: 'Product build' },
      { label: 'Focus', value: 'Civic services · Boumerdes' },
    ],
  },
  {
    id: 'cashier',
    code: 'POS',
    title: 'Cashier App',
    category: 'product',
    statusLabel: 'Product build',
    statusClass: 'status--product',
    date: '09/2023 — 12/2023',
    role: 'Flutter Developer · Offline POS',
    lede: 'A touch-first point-of-sale app for cashiers, built to keep selling even without a network.',
    bullets: [
      'Built a Flutter point-of-sale app with real-time inventory, cart management and receipt generation.',
      'Persisted inventory, carts and sales locally with SQLite so checkout could keep operating offline.',
      'Designed large, touch-friendly controls for fast checkout and clear cart feedback.',
      'Kept inventory counts and receipts in sync within the local database as transactions completed.',
    ],
    stack: ['Flutter', 'Dart', 'SQLite', 'Offline-first'],
    links: [],
    media: {
      kind: 'visual',
      code: 'POS',
      text: 'Offline-first checkout · local SQLite inventory · real-time cart totals and receipts.',
    },
    facts: [
      { label: 'Role', value: 'Flutter Developer · Offline POS' },
      { label: 'Timeline', value: '09/2023 — 12/2023' },
      { label: 'Type', value: 'Product build' },
      { label: 'Storage', value: 'SQLite · offline-first' },
    ],
  },
  {
    id: 'hospital',
    code: 'HRM',
    title: 'Hospital Record Manager',
    category: 'academic',
    statusLabel: 'Academic project',
    statusClass: 'status--academic',
    date: '09/2022 — 01/2023',
    role: 'Java Developer · Academic project',
    lede: 'A Java desktop application for managing hospital patients, doctors and appointments over PostgreSQL.',
    bullets: [
      'Developed a Java desktop application with CRUD workflows for patients, doctors and appointments.',
      'Implemented structured search to locate records quickly across the hospital dataset.',
      'Designed a normalized PostgreSQL schema for patients, doctors and appointments.',
      'Connected the desktop UI to PostgreSQL for persistent record management.',
    ],
    stack: ['Java', 'PostgreSQL', 'Desktop', 'SQL'],
    links: [],
    media: {
      kind: 'visual',
      code: 'HRM',
      text: 'patients ↔ doctors ↔ appointments · CRUD · structured search · normalized PostgreSQL schema.',
    },
    facts: [
      { label: 'Role', value: 'Java Developer · Academic project' },
      { label: 'Timeline', value: '09/2022 — 01/2023' },
      { label: 'Type', value: 'Academic project' },
      { label: 'Data', value: 'PostgreSQL · normalized schema' },
    ],
  },
];

export function getProject(id: string): Project | undefined {
  return projects.find((project) => project.id === id);
}

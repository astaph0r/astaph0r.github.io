/**
 * Single source of truth for site-wide content.
 * Items still marked PLACEHOLDER need real details before launch.
 */

export const site = {
  name: 'Ankit',
  handle: 'astaph0r',
  role: 'Full Stack AI Engineer',
  /** Hero headline. <em> renders in serif italic. */
  headline: 'Building <em>useful</em> AI, end to end.',
  /** One or two sentences under the headline. */
  intro:
    'Full stack AI engineer in Delhi. I build the whole path: retrieval pipelines and LLM services, the APIs behind them, and the interfaces people actually use.',
  /** About statement, revealed word by word as you scroll. */
  manifesto:
    'I like the unglamorous middle of AI products: turning messy documents into clean, searchable data, keeping APIs fast under load, and making sure the message actually gets delivered. Good AI feels simple to the person using it. Most of my work is the plumbing that makes that true.',
  description:
    'Ankit (astaph0r) is a full stack AI engineer in Delhi building RAG pipelines, LLM services, serverless APIs and the interfaces on top.',
  url: 'https://astaph0r.github.io', // PLACEHOLDER: confirm production URL
  email: 'hello@example.com', // PLACEHOLDER: public contact email
  location: 'Delhi',
  timezone: 'Asia/Kolkata',
  availability: 'Open to new work', // PLACEHOLDER: confirm
} as const;

export const nav = [
  { label: 'Work', href: '/#work' },
  { label: 'About', href: '/#about' },
  { label: 'Photos', href: '/#photos' },
  { label: 'Contact', href: '/#contact' },
] as const;

export const socials = [
  { label: 'GitHub', href: 'https://github.com/astaph0r' },
  { label: 'LinkedIn', href: 'https://linkedin.com' }, // PLACEHOLDER: profile URL
] as const;

export interface Role {
  title: string;
  company: string;
  start: string;
  end: string | null; // null = present
  summary: string;
  highlights?: string[];
}

// From the resume bullets. PLACEHOLDER: company names and dates.
export const experience: Role[] = [
  {
    title: 'Full Stack AI Engineer',
    company: 'Company', // PLACEHOLDER
    start: 'Year', // PLACEHOLDER
    end: null,
    summary: 'AI services, event-driven backends on AWS, and the React front ends on top.',
    highlights: [
      'Built a FastAPI service with LangChain, embeddings and pgvector for structured extraction and RAG search over unstructured documents.',
      'Reached 99.9% notification delivery and cut end-to-end latency by 40% with an SQS / SNS / SES pipeline, idempotent processing and DLQ recovery.',
      'Kept API latency in the tens of milliseconds at peak with serverless workflow services on Lambda, API Gateway and Spring Boot.',
      'Secured high-traffic data flows with envelope encryption (AWS KMS) at under 50ms overhead.',
      'Cut cold-start and hot-reload times by over 90% by moving the front end from Webpack to Vite; shipped a Recharts metrics dashboard.',
    ],
  },
];

export interface Capability {
  area: string;
  items: string[];
}

export const capabilities: Capability[] = [
  { area: 'AI', items: ['LangChain', 'RAG', 'Embeddings', 'pgvector'] },
  { area: 'Backend', items: ['Python / FastAPI', 'Java / Spring Boot', 'Node.js'] },
  { area: 'Cloud', items: ['AWS Lambda', 'API Gateway', 'SQS / SNS / SES', 'KMS'] },
  { area: 'Frontend', items: ['React', 'TypeScript', 'Vite', 'Recharts'] },
];

/** Words for the scroll-driven type band. */
export const bands = [
  ['RAG pipelines', 'LLM services', 'Serverless APIs', 'Event-driven systems'],
  ['Interfaces', 'Observability', 'Encryption', 'Film photography'],
];

/** The "Now" strip. Update every month or so; `updated` is shown on the page. */
export const now = {
  updated: '2026-11', // YYYY-MM
  building: 'This portfolio, in public',
  reading: 'Book title — Author', // PLACEHOLDER
  listening: 'Album — Artist', // PLACEHOLDER
  roll: {
    camera: 'Camera body', // PLACEHOLDER, e.g. "Olympus OM-1"
    film: 'Film stock', // PLACEHOLDER, e.g. "Portra 400"
    shot: 18, // PLACEHOLDER
    of: 36,
  },
};

/** Handwritten margin notes, in red pen. Casual voice lives here. */
export const notes = {
  hero: 'online I’m astaph0r.\nthe 0 is a zero.',
  about: 'AI by day,\nfilm camera by weekend',
  work: 'the pictures move.\ncouldn’t help it.',
  photos: 'stand-ins for now.\nreal scans coming soon.',
  terminal: 'psst: press ` ',
};

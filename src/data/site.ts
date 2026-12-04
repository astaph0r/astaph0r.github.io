/**
 * Single source of truth for site-wide content.
 * Items still marked PLACEHOLDER need real details before launch.
 */

export const site = {
  name: 'Ankit',
  fullName: 'Ankit Bhanja',
  handle: 'astaph0r',
  role: 'Full Stack AI Engineer',
  /** Hero headline. <em> renders in serif italic. */
  headline: 'Building <em>useful</em> AI, end to end.',
  /** One or two sentences under the headline. */
  intro:
    'AI engineer in Delhi. I build LLM products at a behavioural-science startup: retrieval, agent workflows, and the product around them. Before that, a little over two years of backend and cloud work at Incedo.',
  /** About statement, revealed word by word as you scroll. */
  manifesto:
    'I came to software from electrical engineering, spent two years on backend systems, and now work mostly with language models. The approach hasn’t changed much: get it working, measure it, then make it dependable. The demo is the easy part. Most of my time goes into what comes after it: evals, edge cases, latency, and output a person can actually trust.',
  description:
    'Ankit Bhanja (astaph0r) is an AI engineer in Delhi building LLM products: RAG, LangGraph agents and the full-stack work around them. Previously a software engineer at Incedo.',
  url: 'https://astaph0r.github.io', // PLACEHOLDER: confirm production URL
  email: 'ankit.bhanja.2501@gmail.com',
  location: 'Delhi',
  timezone: 'Asia/Kolkata',
  availability: 'Happy to talk shop',
} as const;

export const nav = [
  { label: 'Work', href: '/#work' },
  { label: 'About', href: '/#about' },
  { label: 'Photos', href: '/#photos' },
  { label: 'Contact', href: '/#contact' },
] as const;

export const socials = [
  { label: 'GitHub', href: 'https://github.com/astaph0r' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/ankitbhanja99' },
] as const;

export interface Role {
  title: string;
  company: string;
  start: string;
  end: string | null; // null = present
  summary: string;
  highlights?: string[];
}

export const experience: Role[] = [
  {
    title: 'AI Engineer',
    company: 'Behavioural-science startup', // add the company name if you want it public
    start: 'May 2026',
    end: null,
    summary: 'Small team, early product. I own much of the LLM side of a behavioural-science product, from rough prototype to production.',
    highlights: [
      'Build RAG pipelines that ground model answers in the product’s domain content, and keep reworking chunking, retrieval and prompts as we learn what people actually ask.',
      'Design multi-step agent workflows in LangGraph: explicit state, tool calls, branching and retries, so behaviour stays predictable instead of living in one long prompt.',
      'Turn behavioural-science ideas into product features alongside the people who know the domain, including deciding what the model should not do.',
      'Work across the stack as the product needs it: Python services and APIs, evaluation scripts, and the interfaces on top.',
    ],
  },
  {
    title: 'Software Engineer',
    company: 'Incedo Inc., Pune',
    start: 'Jan 2024',
    end: 'Apr 2026',
    summary: 'Backend and cloud work on serverless AWS systems, with front-end work along the way.',
    highlights: [
      'Built serverless workflow APIs on Lambda, API Gateway and SQS that stayed in the tens of milliseconds under peak load.',
      'Designed a notification service on SQS, SNS and SES: 99.9% delivery success and 40% lower end-to-end latency.',
      'Implemented KMS-backed envelope encryption for high-traffic data flows, keeping cryptographic overhead under 50ms at peak.',
      'Wrote a Python / FastAPI service that parses resumes into structured, searchable data using entity extraction.',
      'Moved the front end from Webpack to Vite (startup and reloads over 90% faster) and built a Recharts metrics dashboard in React.',
    ],
  },
];

/** Shown under the roles as a single "before that" line. */
export const background = {
  education: 'B.Tech, Electrical & Electronics Engineering, VIT Vellore, 2019–2023',
  extras: ['AWS Certified Cloud Practitioner', 'Design Head, IEEE-PCS student chapter (2021)'],
};

export interface Capability {
  area: string;
  items: string[];
}

export const capabilities: Capability[] = [
  { area: 'AI', items: ['LLM products', 'RAG', 'LangGraph', 'LangChain', 'Prompts & evals'] },
  { area: 'Backend', items: ['Python / FastAPI', 'Node.js / TypeScript', 'Java', 'C# / ASP.NET', 'PostgreSQL', 'MongoDB'] },
  { area: 'Cloud', items: ['AWS Lambda', 'API Gateway', 'SQS / SNS / SES', 'KMS / IAM', 'Docker'] },
  { area: 'Frontend', items: ['React', 'Redux', 'Vite', 'Recharts'] },
];

/** Words for the scroll-driven type band. */
export const bands = [
  ['RAG pipelines', 'Agent workflows', 'LLM products', 'Serverless APIs'],
  ['Behavioural science', 'Event-driven systems', 'Interfaces', 'Film photography'],
];

/** The "Now" strip. Update every month or so; `updated` is shown on the page. */
export const now = {
  updated: '2026-11', // YYYY-MM
  building: 'LangGraph agents for a behavioural-science product, and this site on weekends',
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

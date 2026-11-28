// Shape of src/content/content.json. Rich fields hold a small, sanitised subset of HTML.

export type Media = {
  src: string;
  alt: string;
  caption?: string;
  kind?: "image" | "video";
  /** Break out wider than the text column. */
  wide?: boolean;
};

export type Block = { id: string } & (
  | { type: "h"; text: string }
  | { type: "p"; html: string }
  | { type: "list"; html: string }
  | { type: "media"; media: Media }
  | { type: "pair"; items: [Media, Media]; caption?: string }
  | { type: "live"; url: string; caption?: string }
  | { type: "todo"; text: string }
);

export type Project = {
  slug: string;
  name: string;
  oneLiner: string;
  year: string;
  client: string;
  role: string;
  link?: { label: string; href: string };
  status: string;
  cover: Media;
  /** false = listed greyed out, no page yet. */
  ready: boolean;
  body: Block[];
};

export type Shot = { title: string; line: string; year: string; media: Media; href?: string };
export type Row = { title: string; line: string; year: string; href?: string };
export type Step = { title: string; body: string };
export type Sticker = { label: string; x: number; y: number; r: number };

export type Content = {
  site: {
    name: string;
    role: string;
    email: string;
    cal: string;
    x: string;
    linkedin: string;
    availability: string;
  };
  home: {
    intro: string[];
    ctaPrimary: string;
    ctaSecondary: string;
    labels: { work: string; shots: string; explorations: string; process: string; also: string };
    steps: Step[];
    processLink: string;
  };
  process: { title: string; subtitle: string; steps: Step[]; note: string };
  about: {
    body: string;
    note: string;
    stickers: Sticker[];
    pileCaption: string;
    pileNote: string;
    outro: string;
  };
  projects: Project[];
  shots: Shot[];
  explorations: Row[];
  mentions: Row[];
};

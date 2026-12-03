export type Project = {
  id: string
  slug: string
  repo: string
  owner: string
  number: string
  name: string
  type: string
  summary: string
  url: string
  tags: string[]
  details: string[]
  source: string
  image?: string
}

export const projects: Project[] = [
  {
    id: "subscription", slug: "subscription-template", owner: "PasarGuard", repo: "PasarGuard/subscription-template",
    number: "01", name: "PasarGuard Template", type: "INTERFACE / SUBSCRIPTION EXPERIENCE",
    summary: "A clearer connection. A responsive, multilingual subscription experience for the PasarGuard ecosystem.",
    url: "https://github.com/PasarGuard/subscription-template", tags: ["TypeScript", "React", "shadcn/ui"],
    image: "/assets/subscription.png", source: "https://github.com/PasarGuard/subscription-template/blob/main/README.md",
    details: [
      "Language switching across English, Persian, Chinese, and Russian.",
      "Responsive layout with dark mode.",
      "QR codes and one-click copying for connection links.",
      "WireGuard configurations can be copied or downloaded as .conf files.",
    ],
  },
  {
    id: "panel", slug: "panel", owner: "PasarGuard", repo: "PasarGuard/panel",
    number: "02", name: "PasarGuard Panel", type: "INFRASTRUCTURE / PROXY MANAGEMENT",
    summary: "An open-source management interface for censorship-resistant infrastructure. Complex networks, brought into focus.",
    url: "https://github.com/PasarGuard/panel", tags: ["React", "Python", "REST API"],
    source: "https://github.com/PasarGuard/panel/blob/main/README.md",
    details: [
      "Web dashboard and REST API for proxy account management.",
      "Multi-node infrastructure support and traffic statistics.",
      "Xray-core and WireGuard support.",
      "Multi-language interfaces and role-based administrator access.",
    ],
  },
  {
    id: "marzban", slug: "marzban-sub", owner: "x0sina", repo: "x0sina/marzban-sub",
    number: "03", name: "Marzban Sub", type: "INTERFACE / CONNECTION SHARING",
    summary: "Subscription details, made approachable. A customizable page that helps people find and use their connection links.",
    url: "https://github.com/x0sina/marzban-sub", tags: ["HTML", "Tailwind CSS", "PHP"],
    source: "https://github.com/x0sina/marzban-sub/blob/main/README.md",
    details: [
      "Subscription page template for the Marzban panel.",
      "English, Persian, and Russian language support.",
      "Quick addition of subscription links to client applications.",
      "Copyable configurations and an optional PHP-hosted version.",
    ],
  },
]

export const links = {
  github: "https://github.com/x0sina",
  repos: "https://github.com/x0sina?tab=repositories",
  telegram: "https://t.me/x0sina",
  website: "https://x0sina.com",
}

export const toolkit = ["TypeScript", "React", "Next.js", "Tailwind CSS", "shadcn/ui", "Vite", "Node.js", "Docker"]

export type Hunk = { n: string; title: string; removed: string[]; added: string; body: string }
export const principles: Hunk[] = [
  {
    n: "01", title: "Clarity over clutter",
    removed: [`<Screen modals={12} tooltips="everywhere" />`, `<Banner>Did you know you can configure…</Banner>`],
    added: `<Screen>{oneClearAction}</Screen>`,
    body: "A clear hierarchy. A useful interaction. One less thing to figure out. Every detail should earn its place.",
  },
  {
    n: "02", title: "Open is a starting point",
    removed: [`source: "closed"`, `process: "behind the curtain"`],
    added: `source: open // explore · adapt · improve`,
    body: "Tools that can be explored, adapted, and improved. Sharing the process is part of building something useful.",
  },
  {
    n: "03", title: "Freedom through good tools",
    removed: [`privacy: "we'll add it later"`, `access: "depends where you are"`],
    added: `privacy && access && control // line 1`,
    body: "Privacy, access, and control belong in the conversation from the first line of code.",
  },
]

export const sections = [
  { id: "top", name: "~", label: "boot" },
  { id: "work", name: "work", label: "work" },
  { id: "approach", name: "approach", label: "approach" },
  { id: "about", name: "about", label: "about" },
  { id: "contact", name: "contact", label: "contact" },
] as const
export type SectionId = (typeof sections)[number]["id"]

import React from "react";

type P = React.SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...rest }: P) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2.2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...rest,
  };
}

export const IconRobot = (p: P) => (
  <svg {...base(p)}>
    <rect x="5" y="8" width="14" height="10" rx="2.5" />
    <path d="M12 8V4.5M12 4.5h.01M8.5 18v2M15.5 18v2" />
    <circle cx="9.3" cy="12.5" r="1" fill="currentColor" stroke="none" />
    <circle cx="14.7" cy="12.5" r="1" fill="currentColor" stroke="none" />
    <path d="M9.5 15.5h5" />
  </svg>
);
export const IconPencil = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" />
    <path d="M14.5 6.5l3 3" />
  </svg>
);
export const IconUsers = (p: P) => (
  <svg {...base(p)}>
    <circle cx="9" cy="8.5" r="3.2" />
    <path d="M3.5 19.5c.6-3.4 2.8-5 5.5-5s4.9 1.6 5.5 5" />
    <path d="M15.5 5.8a3.2 3.2 0 0 1 0 5.4M17.8 14.9c1.5.8 2.4 2.3 2.7 4.6" />
  </svg>
);
export const IconTimer = (p: P) => (
  <svg {...base(p)}>
    <circle cx="12" cy="13.5" r="7" />
    <path d="M12 10v3.5l2.5 2M9.5 3.5h5M12 3.5v3" />
  </svg>
);
export const IconCrown = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 8l3.5 3.5L12 5.5l4.5 6L20 8l-1.2 9H5.2L4 8z" />
  </svg>
);
export const IconCheck = (p: P) => (
  <svg {...base(p)}>
    <path d="M4.5 12.5l5 5L19.5 7" />
  </svg>
);
export const IconX = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);
export const IconPlus = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);
export const IconTrash = (p: P) => (
  <svg {...base(p)}>
    <path d="M5 7h14M9.5 7V4.5h5V7M7 7l1 13h8l1-13M10 11v5M14 11v5" />
  </svg>
);
export const IconArrowRight = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 12h16M13 5l7 7-7 7" />
  </svg>
);
export const IconArrowLeft = (p: P) => (
  <svg {...base(p)}>
    <path d="M20 12H4M11 5l-7 7 7 7" />
  </svg>
);
export const IconSpeaker = ({ off, ...p }: P & { off?: boolean }) => (
  <svg {...base(p)}>
    <path d="M4 9.5v5h3.5L12 19V5L7.5 9.5H4z" />
    {off ? <path d="M16 9.5l5 5M21 9.5l-5 5" /> : <path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />}
  </svg>
);
export const IconFlag = (p: P) => (
  <svg {...base(p)}>
    <path d="M6 21V4M6 4h11l-2.5 3.5L17 11H6" />
  </svg>
);
export const IconHand = (p: P) => (
  <svg {...base(p)}>
    <path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11m0-5.5v-1a1.5 1.5 0 0 1 3 0V11m0-4.5a1.5 1.5 0 0 1 3 0V13m-9-1l-1.8-2a1.4 1.4 0 0 0-2.3 1.6L6 16c1.2 3 3.2 4.5 6.2 4.5 3.6 0 5.8-2.3 5.8-6V11" />
  </svg>
);
export const IconDice = (p: P) => (
  <svg {...base(p)}>
    <rect x="4" y="4" width="16" height="16" rx="3.5" />
    <circle cx="9" cy="9" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="15" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="15" cy="9" r="1.1" fill="currentColor" stroke="none" />
    <circle cx="9" cy="15" r="1.1" fill="currentColor" stroke="none" />
  </svg>
);
export const IconBook = (p: P) => (
  <svg {...base(p)}>
    <path d="M12 6.5C10 5 7.5 4.8 4.5 5v13.5c3-.2 5.5 0 7.5 1.5 2-1.5 4.5-1.7 7.5-1.5V5c-3-.2-5.5 0-7.5 1.5z" />
    <path d="M12 6.5V20" />
  </svg>
);
export const IconBolt = (p: P) => (
  <svg {...base(p)}>
    <path d="M13 3L5 13.5h5.5L10.5 21 19 10.5h-5.5L13 3z" />
  </svg>
);
export const IconSwap = (p: P) => (
  <svg {...base(p)}>
    <path d="M4 8h13M14 4.5L17.5 8 14 11.5M20 16H7M10 12.5L6.5 16l3.5 3.5" />
  </svg>
);

/* ---- ícones de categoria ---- */

const Person = () => (
  <>
    <circle cx="12" cy="8" r="3.4" />
    <path d="M5 20c.8-3.8 3.4-5.6 7-5.6s6.2 1.8 7 5.6" />
  </>
);
const Paw = () => (
  <>
    <circle cx="7.5" cy="9" r="1.6" />
    <circle cx="12" cy="6.8" r="1.6" />
    <circle cx="16.5" cy="9" r="1.6" />
    <path d="M12 11.5c2.8 0 5 2.4 5 4.8 0 1.6-1.2 2.7-2.6 2.7-1 0-1.7-.5-2.4-.5s-1.4.5-2.4.5C8.2 19 7 17.9 7 16.3c0-2.4 2.2-4.8 5-4.8z" />
  </>
);
const Apple = () => (
  <>
    <path d="M12 8c-4 0-6.5 2.8-6.5 6.2 0 3.6 2.7 6.3 5 6.3 1 0 1-.4 1.5-.4s.5.4 1.5.4c2.3 0 5-2.7 5-6.3C18.5 10.8 16 8 12 8z" />
    <path d="M12 8c0-2 1-3.5 3-4M12 8c-1.5-.6-3-.4-4 .5" />
  </>
);
const Pin = () => (
  <>
    <path d="M12 21s-6.5-5.6-6.5-10.4a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21z" />
    <circle cx="12" cy="10.5" r="2.3" />
  </>
);
const Box = () => (
  <>
    <path d="M4 8l8-4 8 4v8l-8 4-8-4V8z" />
    <path d="M4 8l8 4 8-4M12 12v8" />
  </>
);
const Pan = () => (
  <>
    <circle cx="10" cy="13" r="6" />
    <path d="M15.5 10.5L21 5M10 10.5c-1 1.6-1 3.4 0 5" />
  </>
);
const Drop = () => (
  <>
    <path d="M12 4s5.5 6.2 5.5 10a5.5 5.5 0 0 1-11 0C6.5 10.2 12 4 12 4z" />
  </>
);
const Clapper = () => (
  <>
    <rect x="4" y="9" width="16" height="10" rx="2" />
    <path d="M4 9l2-4h14l-2 4M9.5 5.5L11 9M14.5 5.5L16 9" />
  </>
);
const Note = () => (
  <>
    <path d="M9 18.5V6l10-2v12.5" />
    <circle cx="6.5" cy="18.5" r="2.5" />
    <circle cx="16.5" cy="16.5" r="2.5" />
  </>
);
const Shield = () => (
  <>
    <path d="M12 3l7 2.5v6c0 4.5-3 7.7-7 9.5-4-1.8-7-5-7-9.5v-6L12 3z" />
    <path d="M12 8v5M9.5 10.5h5" />
  </>
);
const Briefcase = () => (
  <>
    <rect x="4" y="8" width="16" height="11" rx="2" />
    <path d="M9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 13h16" />
  </>
);
const Speech = () => (
  <>
    <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-7l-5 4v-4H6a2 2 0 0 1-2-2V6z" />
    <path d="M8.5 8.5v3M8.5 8.5c1.8 0 2.5 1 2.5 1.5s-.7 1.5-2.5 1.5" />
  </>
);

const CAT_ICONS: Record<string, () => React.ReactElement> = {
  nome: Person,
  animal: Paw,
  fruta: Apple,
  lugar: Pin,
  coisa: Box,
  comida: Pan,
  cor: Drop,
  filme: Clapper,
  banda: Note,
  time: Shield,
  profissao: Briefcase,
  verbo: Speech,
};

export function CategoryIcon({
  id,
  size = 20,
  ...rest
}: P & { id: string }) {
  const Cmp = CAT_ICONS[id] ?? Box;
  return (
    <svg {...base({ size, ...rest })}>
      <Cmp />
    </svg>
  );
}

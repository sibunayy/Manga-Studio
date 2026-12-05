const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const;

export const PencilIcon = () => (
  <svg {...base}><path d="M4 20l1-4L16.5 4.5a2.1 2.1 0 013 3L8 19l-4 1z" /><path d="M14.5 6.5l3 3" /></svg>
);
export const EraserIcon = () => (
  <svg {...base}><path d="M8 20h11" /><path d="M5.5 15.5L14 7a2 2 0 012.8 0l2.2 2.2a2 2 0 010 2.8L11.5 19.5H8.4a2 2 0 01-1.4-.6l-1.5-1.5a2 2 0 010-2.8z" /><path d="M9 11.5l5.5 5.5" /></svg>
);
export const UndoIcon = () => (
  <svg {...base}><path d="M9 7L4 12l5 5" /><path d="M4 12h10a6 6 0 010 12" transform="translate(0 -5)" /></svg>
);
export const RedoIcon = () => (
  <svg {...base}><path d="M15 7l5 5-5 5" /><path d="M20 12H10a6 6 0 000 12" transform="translate(0 -5)" /></svg>
);
export const ChevronLeftIcon = () => (
  <svg {...base}><path d="M15 5l-7 7 7 7" /></svg>
);
export const MapIcon = () => (
  <svg {...base}><path d="M9 4L3 6.5v13L9 17l6 3 6-2.5v-13L15 7 9 4z" /><path d="M9 4v13M15 7v13" /></svg>
);
export const SheetsIcon = () => (
  <svg {...base}><path d="M8 7V5.5A1.5 1.5 0 019.5 4h9A1.5 1.5 0 0120 5.5v9a1.5 1.5 0 01-1.5 1.5H17" /><rect x="4" y="8" width="13" height="12" rx="1.5" /><path d="M7.5 15.5l2.5-3 2 2 2-2.5" /></svg>
);
export const CheckIcon = () => (
  <svg {...base}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
);
export const SunriseIcon = () => (
  <svg {...base}><path d="M3.5 18.5h17" /><path d="M7.5 18.5a4.5 4.5 0 019 0" /><path d="M12 5v2.5M5.2 9.2l1.7 1.7M18.8 9.2l-1.7 1.7" /></svg>
);
export const ToneIcon = () => (
  <svg {...base} fill="currentColor" strokeWidth={0}>
    <circle cx="6" cy="6" r="2" /><circle cx="14" cy="6" r="2" /><circle cx="10" cy="11" r="2" /><circle cx="18" cy="11" r="2" />
    <circle cx="6" cy="16" r="2" /><circle cx="14" cy="16" r="2" /><circle cx="10" cy="21" r="1.4" /><circle cx="18" cy="21" r="1.4" />
  </svg>
);
export const FillIcon = () => (
  <svg {...base}>
    <path d="M5 11l6.5-6.5a2 2 0 012.8 0l4.2 4.2a2 2 0 010 2.8L13 18.5a2 2 0 01-2.8 0L5 13.8a2 2 0 010-2.8z" />
    <path d="M5 11h13.5" />
    <path d="M20.5 15.5c0 1.4-1 2.5-1 2.5s-1-1.1-1-2.5a1 1 0 012 0z" fill="currentColor" />
  </svg>
);

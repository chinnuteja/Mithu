import { memo } from "react";

export const DuskScene = memo(function DuskScene() {
  return (
    <div className="dusk-scene" aria-hidden="true">
      <svg viewBox="0 0 320 620" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        <g fill="#F8D99A">
          <path d="M48 87l2.6 5.7 5.7 2.4-5.7 2.5-2.6 5.6-2.3-5.6-5.7-2.5 5.7-2.4ZM268 139l1.8 4.8 4.8 1.8-4.8 1.8-1.8 4.8-1.8-4.8-4.8-1.8 4.8-1.8ZM246 69l1.5 4.2 4.2 1.5-4.2 1.5-1.5 4.2-1.5-4.2-4.2-1.5 4.2-1.5ZM72 171l1.4 3.8 3.8 1.4-3.8 1.4-1.4 3.8-1.4-3.8-3.8-1.4 3.8-1.4Z" />
          <path d="M279 91c-11 6-10 20 1 25 5 2 12 1 16-4-10 2-20-8-17-21Z" />
          <circle cx="29" cy="133" r="1.5" /><circle cx="83" cy="113" r="1.3" /><circle cx="223" cy="104" r="1.4" /><circle cx="299" cy="165" r="1.5" /><circle cx="258" cy="204" r="1.3" /><circle cx="38" cy="221" r="1.5" />
        </g>
        <path d="M0 443c50-23 85-23 119-5 35 18 68 8 102-13 29-19 67-17 99-3v198H0Z" fill="#A14D53" opacity=".2" />
        <path d="M0 482c45-33 78-18 113-12 35 6 44-13 71-8 55 11 76 11 136-23v181H0Z" fill="#8D5050" opacity=".18" />
        <path d="M0 507c52-16 58-16 109-5 87 18 114-26 211-23v141H0Z" fill="#573456" opacity=".24" />
        <g transform="translate(276 420) scale(.74)" fill="none" stroke="#562E46" strokeWidth="1.9" strokeLinejoin="round">
          <path d="M-6 17 17 1 40 18M0 15v26h34V15M-8 42h51M27 9V3h5v10" />
          <path d="M9 19h16v15H9z" fill="#F8C867" /><path d="M17 19v15M9 26h16" />
        </g>
        <path d="M10 530c10-14 20-20 30-22m-18 18c-10 0-12-10-12-10m16 4c2-9 7-12 12-12M312 518c-12-17-18-18-29-23m15 10c5-6 10-5 14-3m-22-1c0-6-4-10-9-13" fill="none" stroke="#5A374E" strokeWidth="1.4" opacity=".6" />
      </svg>
    </div>
  );
});

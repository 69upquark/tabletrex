import { connects, battle } from "./road.mjs";

// Flat illustrated terrain. The projection, paths and landmarks share a 1080 × 540 grid.
const palettes = [
  ["#cce394", "#8bbf6c", "#53965b", "#295d53", "#75cdbd", "#fff5cf"],
  ["#ecfbff", "#a8d6df", "#6ca6b8", "#395b82", "#59b6df", "#fff"],
  ["#ffd092", "#e7975c", "#b55741", "#764555", "#ffb241", "#ffebbd"],
  ["#a8d872", "#64a264", "#23785e", "#184d49", "#48c1a6", "#f4e898"],
  ["#b3c9e5", "#8598be", "#606b9c", "#3d436e", "#54b4d2", "#fff1ce"],
];
function Pine({ x, y, s }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="12" ry="4" fill="#122f3c" opacity=".22" />
      <path d="M-2 0v-16h4V0" fill="#664732" />
      <path d="M0-41-12-9-7-10-14-6Q0-1 14-6L7-10 12-9Z" fill="var(--fir)" />
      <path d="M0-41-12-9-7-10-14-6-1-5Z" fill="var(--leaf)" />
      <path d="M0-41-7-23 0-26 6-23Z" fill="var(--glint)" opacity=".6" />
    </g>
  );
}
function Peaks({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path fill="var(--leaf)" d="M-110 0-53-64-28-44 2-93 47-40 72-65 122 0Z" />
      <path
        fill="var(--fir)"
        d="M-53-64-69-14-28-44ZM2-93 12-41-9-19 32-33 60-2 47-40ZM72-65 86-16 122 0Z"
      />
      <path
        fill="var(--glint)"
        d="M2-93-23-52-7-59 6-49 16-58 29-61ZM-53-64-76-39-57-44-48-39-40-48ZM72-65 57-50 71-53 87-45Z"
      />
    </g>
  );
}
function City({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {[35, 60, 48, 88, 57, 72, 43, 26].map((h, i) => (
        <g key={i} transform={`translate(${i * 23 - 90} ${-h})`}>
          <rect width="24" height={h} fill="var(--leaf)" />
          <path fill="var(--fir)" d={`M16 0h8v${h}h-8Z`} />
          <path d="M0 0h24M3 7h10m-10 6h10m-10 6h10" stroke="var(--glint)" strokeWidth="3" />
        </g>
      ))}
    </g>
  );
}
const rivers = [
  "M408-30 C344 88 590 105 531 218 S375 287 432 410 S674 496 568 610",
  "M746-35Q514 197 752 251T686 592",
  "M261-22Q181 71 336 146T324 336Q230 423 348 573",
  "M770-40C686 80 411 11 521 160S441 307 323 379T138 595",
  "M-50 215 Q84 79 264 164T545 170Q664 96 820 232T1140 225",
];
function Volcano() {
  return (
    <g transform="translate(950 102)">
      <path d="M-130 0-52-46-22-84H20L54-40 142 0Z" fill="#88443d" />
      <path d="M-130 0-52-46-22-84-11-69-18-24Z" fill="#af5944" />
      <path d="M-22-84H20L40-50 21-60 36-26 9-49 0-69-31-26-14-73-49-50Z" fill="#ff7126" />
      <path d="M-24-83 16-84 6-75-14-76Z" fill="#ffe868" />
      <path d="M-6-96q12-12 0-25m16 27 17-26" stroke="#ffdc99" strokeWidth="6" fill="none" />
    </g>
  );
}
function Floodlights({ x }) {
  return (
    <g transform={`translate(${x} 96)`}>
      <path d="M0 0V-65" stroke="#243854" strokeWidth="6" />
      <rect x="-26" y="-74" width="52" height="25" rx="4" fill="#283858" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
        <circle key={i} cx={(i % 5) * 10 - 20} cy={i < 5 ? -66 : -57} r="3.7" fill="#ffecaf" />
      ))}
      <path d="M-24-50-62 32H62L24-50Z" fill="#ffefae" opacity=".21" />
    </g>
  );
}
function Grove({ x, y, s }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse rx="17" ry="5" fill="#133b36" opacity=".3" />
      <path stroke="#51472f" strokeWidth="6" d="M0 0v-28" />
      <circle cy="-27" r="20" fill="#14534a" />
      <circle cx="6" cy="-32" r="15" fill="#298759" />
      <circle cx="-9" cy="-40" r="15" fill="#64ab46" />
      <circle cx="7" cy="-46" r="8" fill="#aad858" />
    </g>
  );
}
function Terrain({ area }) {
  const [grass, land, leaf, fir, water, glint] = palettes[area];
  const urban = area === 0 || area === 4,
    river = rivers[area];
  const Tree = area === 3 ? Grove : Pine;
  return (
    <g style={{ "--glint": glint, "--leaf": leaf, "--fir": fir }}>
      <defs>
        <linearGradient id="rt-field" x2=".36" y2="1">
          <stop stopColor={land} />
          <stop offset=".48" stopColor={grass} />
          <stop offset="1" stopColor={land} />
        </linearGradient>
        <pattern id="rt-tuft" width="61" height="47" patternUnits="userSpaceOnUse">
          <path
            stroke={fir}
            opacity=".21"
            d="M8 8l3 3 2-5m28 28 2-4 3 4"
            fill="none"
            strokeWidth="1.7"
          />
          <path stroke={glint} opacity=".6" d="M29 17h4m-12 24h2" strokeWidth="2.5" />
        </pattern>
      </defs>
      <rect width="1080" height="540" fill="url(#rt-field)" />
      <path
        d="M0 0H1080V172L922 115 755 164 486 75 300 180 122 176 0 205ZM0 372 190 414 428 377 711 448 955 336 1080 348V540H0Z"
        fill={leaf}
        opacity=".23"
      />
      <path d="M0 385Q260 460 498 330T1080 372V540H0Z" fill={land} opacity=".6" />
      <rect width="1080" height="540" fill="url(#rt-tuft)" />
      <g strokeLinecap="round" fill="none">
        <path d={river} stroke={fir} strokeWidth="49" opacity=".35" />
        <path d={river} stroke={glint} strokeWidth="42" />
        <path d={river} stroke={water} strokeWidth="34" />
        <path d={river} stroke="#fff" opacity=".58" strokeWidth="3" strokeDasharray="24 38 9 82" />
      </g>
      <path
        d="M-10 504Q221 548 353 520T748 505T1090 449V556H-10Z"
        fill={water}
        stroke={glint}
        strokeWidth="7"
      />
      <path
        d="M854 525h29m26-11h19m65-32h27m-10 30h45M79 532h42"
        stroke={glint}
        strokeWidth="4"
        strokeLinecap="round"
      />
      {urban ? (
        <>
          <City x={80} y={78} />
          <City x={990} y={94} />
          <Peaks x={651} y={45} />
        </>
      ) : (
        <>
          <Peaks x={75} y={102} />
          <Peaks x={641} y={52} />
          {area === 2 ? <Volcano /> : <Peaks x={1008} y={87} />}
        </>
      )}
      {area === 4 && [55, 147, 926, 1031].map((x) => <Floodlights x={x} key={x} />)}
      {area === 1 && (
        <path
          d="M0 420 46 449 125 439 186 504 304 530 0 540ZM910 468 1011 417 1080 420V464L997 489Z"
          fill="#ecfbff"
          opacity=".8"
        />
      )}
      {area === 3 &&
        Array.from({ length: 32 }, (_, i) => (
          <Grove key={i} x={i * 36} y={35 + 18 * Math.sin(i)} s={1.1} />
        ))}
      {Array.from({ length: 116 }, (_, i) => {
        const x = (i * 457 + 19) % 1080,
          y = (i * 97 + Math.floor(i / 6) * 41) % 540;
        return y < 68 ||
          (y > 470 && y < 505 && x < 780) ||
          (x < 120 && Math.abs(y - 264) > 69 && y < 494) ||
          (x > 952 && Math.abs(y - 264) > 89 && y < 445) ||
          (((y > 161 && y < 187) || (y > 321 && y < 342)) && Math.abs(x - 475) > 100) ? (
          <Tree key={i} x={x} y={y} s={0.5 + (i % 6) * 0.15} />
        ) : null;
      })}
      <g transform="translate(66 406)" fill={glint} stroke={fir} strokeWidth="2">
        <circle r="27" opacity=".68" />
        <path d="M0-35 7-7 29 0 7 7 0 30-7 7-29 0-7-7Z" />
        <path d="M0-35V0L7-7ZM0 0H-29L-7 7ZM0 0V30L7 7ZM0 0H29L7-7Z" fill={fir} />
      </g>
    </g>
  );
}
export function Landscape({ area, list, path, available, selected }) {
  const edges = list
    .flatMap((a) =>
      list
        .filter((b) => connects(a, b))
        .map((b) => {
          const cleared = path.includes(a.id) && path.includes(b.id);
          const open = path.at(-1) === a.id && available.includes(b.id);
          return {
            id: a.id + b.id,
            from: a,
            to: b,
            rank: cleared ? 3 : open ? (selected === b.id ? 2 : 1) : 0,
          };
        }),
    )
    .sort((a, b) => a.rank - b.rank);
  return (
    <svg aria-hidden="true" viewBox="0 0 1080 540" className="rt-land">
      <Terrain area={area} />
      {edges.map(({ id, from: a, to: b, rank }) => {
        const d = `M${a.x} ${a.y} C${a.x + 58} ${a.y} ${b.x - 58} ${b.y} ${b.x} ${b.y}`;
        return (
          <g key={id} fill="none" strokeLinecap="round">
            <path
              d={d}
              stroke={rank ? "#583622" : "#34423e"}
              opacity={rank ? 0.85 : 0.32}
              strokeWidth={rank ? 13 : 9}
            />
            <path
              d={d}
              stroke={rank > 1 ? "#ff812d" : "#fff7ce"}
              opacity={rank ? 1 : 0.82}
              strokeWidth={rank ? 8 : 5}
              strokeDasharray={rank === 1 ? "9 7" : undefined}
            />
          </g>
        );
      })}
    </svg>
  );
}

const buildings = {
  shop: ["#f47942", "M-10-27H9l-2 8H-6l-4-12m6 16h1m7 0h1"],
  office: ["#569cc8", "M-9-27H9v11H-9ZM-4-27v-4h8v4m-13 5H9"],
  haunted: ["#9558b0", "M-8-14V-25a8 8 0 0 1 16 0v11l-4-3-4 3-4-3Zm5-11v2m6-2v2"],
  forge: ["#f17c37", "M-10-29-4-23-10-17M10-29 4-23 10-17M-3-23H3"],
  lab: ["#38a4bc", "M-4-32h8m-6 1v7l-7 10H9L2-24v-7m-6 12h8"],
  research: ["#7982da", "M0-33 9-22 0-12-9-22ZM-7-22H7"],
  garage: ["#79899a", "M-9-14 1-24a6 6 0 0 1 7-8l-4 5 2 2 5-4a6 6 0 0 1-8 8l-9 10Z"],
  hall: ["#c3985c", "M-10-27 0-33 10-27ZM-7-24v8m7-8v8m7-8v8m-17 3h20"],
  rest: ["#3aaf8d", "M-3-31H3v6h6v6H3v6H-3v-6h-6v-6h6Z"],
  spin: ["#339b9c", "M-9-22a9 9 0 1 0 3-7l-2 4m-1-7 1 7 7-1"],
  coach: ["#5386ce", "M-10-25 0-31 10-25 0-20ZM-6-20v4q6 4 12 0v-4"],
  market: ["#83579f", "M0-33 3-26 10-25 5-20 6-13 0-17-6-13-5-20-10-25-3-26Z"],
  vault: ["#da9f31", "M-8-23h16v10H-8ZM-5-23v-4a5 5 0 1 1 10 0v4m-5 4v2"],
};
export function Landmark({ node }) {
  const k = node.kind,
    arena = battle(node),
    boss = k === "boss",
    tower = k === "office" || k === "hall";
  const [paint, symbol] = buildings[k] || [
    {
      boss: "#f69a32",
      elite: "#e65c39",
      rival: "#bb5a86",
      secret: "#8445a2",
      trial: "#3479bd",
      street: "#d59537",
    }[k] || "#19878d",
  ];
  return (
    <svg viewBox="-49 -72 98 96" aria-hidden="true" className="rt-building">
      <ellipse cy="7" rx="42" ry="13" fill="#192f36" opacity=".28" />
      <g stroke="#213743" strokeWidth="2.5" strokeLinejoin="round" fill={paint}>
        {boss &&
          [-32, 32].map((x) => (
            <g key={x} transform={`translate(${x} -33) scale(${x > 0 ? -1 : 1} 1)`}>
              <path d="M0 12V-35L22-29 0-20" fill="#ff942d" />
            </g>
          ))}
        <path d="M-36-21V1L0 18 36 1V-21Z" />
        <path d="M0-7V18L36 1V-21Z" fill="#001630" opacity=".32" stroke="none" />
        <path d="M-36-6 0 11 36-6" stroke="#ffe6ac" strokeWidth="3" fill="none" />
        <path d="M-23 6v-14l12 6v14" fill="#293d4a" />
        <g transform={tower ? "translate(0 -10)" : undefined}>
          {tower && <path d="M-35-21v16L0 12 35-5v-16" />}
          {arena ? (
            <>
              <path d="M-41-23 0-44 41-23 0-2Z" fill="#ffe7af" />
              <path
                d="M-32-23 0-39 32-23 0-7Z"
                fill={boss ? "#c74622" : "#176086"}
                stroke="#fff"
                strokeWidth="2"
              />
              <path d="M-15-15 15-31" stroke="#f7f5d6" strokeWidth="1.5" />
              <path d="M-17-32 17-15v-6l-34-17Z" fill="#233841" strokeWidth="1" />
              <path d="M-17-38 17-21" stroke="white" strokeWidth="2" />
            </>
          ) : (
            <>
              <path d="M-40-20-18-39 16-44 40-20 0-2Z" />
              <path d="M-40-20-18-39 16-44 0-20 0-2Z" fill="#142637" opacity=".2" stroke="none" />
              {k === "haunted" && <path d="M-34-27-28-58-18-31M10-35 22-60 31-28" fill="#593971" />}
              {["market", "shop"].includes(k) && (
                <path d="M-34-18 0-3 34-18" strokeDasharray="6 7" stroke="#ffefcc" strokeWidth="8" />
              )}
              <circle cy="-23" r="16" fill="#20384b" stroke="#fff1c6" />
              <path d={symbol} fill="none" stroke="#fff1c6" strokeLinecap="round" strokeWidth="2.6" />
            </>
          )}
        </g>
      </g>
    </svg>
  );
}

import type { AnatomyCase } from "../types";
import { fitProjection, iso, slabOf, cylinder } from "./iso-kit";
const P = fitProjection(
  [
    [-155, -58, 52],
    [155, 100, -12],
    [-155, 100, 0],
    [155, -58, 0],
  ],
  700,
  345,
  { azimuth: 69, elevation: 37, pad: 17 },
);
function solid(s: ReturnType<typeof slabOf>, color: string) {
  return (
    <g stroke="#173d4366" strokeWidth=".7" fill={color}>
      <path d={s.fill} />
      {s.shades.map((d, i) =>
        d ? (
          <path
            key={i}
            d={d}
            stroke="none"
            fill="#09283e"
            opacity={0.42 - i * 0.085}
          />
        ) : null,
      )}
      <path d={s.top} />
      <path d={s.outline} fill="none" />
    </g>
  );
}
const box = (
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  h: number,
  color = "#e8ede6",
  r = 2,
) => solid(slabOf({ x, y, w, d, r }, z, h, P, 4, 0.5), color);
const round = (
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
  color: string,
) => solid(cylinder(x, y, r, z, h, P, 24), color);
const ink = "#245058",
  gold = "#f8b745",
  jade = "#66c3a1";
const ticks = Array.from({ length: 31 }, (_, i) => i);
function base() {
  return (
    <g>
      {[-135, 135].flatMap((x) =>
        [-40, 80].map((y) => (
          <g key={x + ":" + y}>{round(x, y, -13, 8, 6, ink)}</g>
        )),
      )}
      {box(-153, -57, -7, 306, 154, 7, "#bed4ce", 9)}
      {box(-150, -54, 0, 300, 148, 2, "#e8f1eb", 8)}
      {[-141, 141].flatMap((x) =>
        [-44, 84].map((y) => (
          <g key={x + ":" + y}>
            {round(x, y, 2, 3, 1, ink)}
            {box(x - 2, y - 0.4, 3, 4, 0.8, 0.3, "#dfede6", 0)}
          </g>
        )),
      )}
      {box(-127, 79, 2, 254, 10, 1, ink)}
      {ticks.map((i) => (
        <g key={i}>
          {box(
            -120 + i * 8,
            80,
            3,
            1,
            i % 5 ? 3 : 7,
            0.2,
            i % 5 ? "#aacac6" : gold,
            0,
          )}
        </g>
      ))}
    </g>
  );
}
const bench = base();
function Apples({ count, shown }: { count: number; shown: boolean }) {
  return (
    <>
      {[-122, -29, 64].map((x, i) => (
        <g key={x}>
          {box(x, -29, 2, 73, 83, 6, "#ba8353")}
          {box(x, -29, 8, 73, 4, 19, "#e4af70")}
          {box(x, -25, 8, 4, 74, 19, "#e4af70")}
          {Array.from(
            { length: [1, count, shown ? count + 1 : 0][i] },
            (_, j) => {
              const cx = x + 18 + (j % 3) * 19,
                cy = -8 + Math.floor(j / 3) * 22;
              const [a, b] = iso([cx, cy, 17], P);
              return (
                <g key={j} transform={"translate(" + a + " " + b + ")"}>
                  <ellipse
                    rx="16"
                    ry="15"
                    fill={
                      i === 0 || (i === 2 && j === 0) ? "#ce4c37" : "#f39b32"
                    }
                    stroke="#a4532f"
                  />
                  <ellipse cx="-6" cy="-6" rx="4" ry="3" fill="#fff7" />
                  <path d="M0 -12l2 -9" stroke="#704626" strokeWidth="3" />
                  <ellipse cx="7" cy="-18" rx="7" ry="3.5" fill="#368059" />
                </g>
              );
            },
          )}
          {box(x, 49, 8, 73, 5, 13, "#e4af70")}
          {[0, 1, 2].map((j) => (
            <g key={j}>{round(x + 7 + j * 29, 51, 21, 1.2, 1, ink)}</g>
          ))}
        </g>
      ))}
    </>
  );
}
function Portions({
  kind,
  parts,
  shown,
}: {
  kind: string;
  parts: string[];
  shown: boolean;
}) {
  const width = 260 / parts.length;
  if (kind === "grid") {
    const n = parts.length,
      size = 112 / n;
    return (
      <>
        {parts.map((_, i) =>
          parts.map((_, j) => (
            <g key={i + ":" + j}>
              {box(
                -56 + j * size,
                -38 + i * size,
                2,
                size - 2,
                size - 2,
                shown ? 10 : 3,
                shown ? (i % 2 ? jade : gold) : "#cbdad6",
              )}
            </g>
          )),
        )}
      </>
    );
  }
  return (
    <>
      {parts.map((v, i) => {
        const x = -130 + i * width + width / 2;
        const h = shown ? Number(v) : 0;
        if (kind === "water")
          return (
            <g key={i}>
              {round(x, 12, 2, 27, 4, ink)}
              {h > 0 && round(x, 12, 6, 24, h * 22, "#48bada")}
              <g opacity=".28">{round(x, 12, 6, 26, 61, "#9dd4eb")}</g>
              {round(x, 12, 67, 26, 1, "#c5e8f4")}
              {Array.from({ length: 6 }, (_, j) => (
                <g key={j}>{box(x - 4, 37, 6 + j * 11, 8, 1, 1, ink)}</g>
              ))}
            </g>
          );
        const loose = i === parts.length - 1;
        return (
          <g key={i}>
            {box(x - 26, -22, 2, 52, 65, 5, loose ? "#bdd9cc" : "#d99552")}
            {!loose && box(x - 26, -22, 7, 52, 4, 22, "#ffc777")}
            {Array.from({ length: h }, (_, j) => (
              <g key={j}>
                {round(
                  x + (j % 2 ? 10 : -10),
                  -6 + 16 * Math.floor(j / 2),
                  7,
                  7,
                  8,
                  j % 2 ? gold : "#ef6d66",
                )}
              </g>
            ))}
            {!loose && box(x - 26, 40, 7, 52, 4, 11, "#ffc777")}
          </g>
        );
      })}
    </>
  );
}

type StationProps = {
  kind: string;
  part: string;
  active: boolean;
  shown: boolean;
  x: number;
  w: number;
  index: number;
};
function Station({ kind, part, active, shown, x, w, index }: StationProps) {
  const paper = "#fffdf2",
    muted = "#b8cbc7",
    mid = x + w / 2;
  const shade = active ? gold : jade;
  function label(y: number, z: number, color = ink) {
    const [a, b] = iso([mid, y, z], P);
    const value = shown ? part.replace(/  /g, "··") : "?";
    const size = Math.min(
      24,
      ((w - 10) * 1.65) / Math.max(1, Array.from(value).length),
    );
    return (
      <text
        x={a}
        y={b}
        fill={color}
        textAnchor="middle"
        dominantBaseline="middle"
        fontSize={Math.max(11, size)}
        fontWeight="700"
      >
        {size < 11 ? value.slice(0, 4) + "…" : value || "''"}
      </text>
    );
  }
  const bolts = [x + 5, x + w - 5].map((cx) => (
    <g key={cx}>{round(cx, 54, 8, 2, 1, ink)}</g>
  ));
  const bed = (
    <>
      {box(x, -36, 2, w, 96, 6, muted)}
      {bolts}
    </>
  );
  if (kind === "printer")
    return (
      <g>
        {bed}
        {box(x + 1, -32, 8, w - 2, 38, 26, ink)}
        {box(x + 4, -29, 34, w - 8, 30, 3, muted)}
        {box(x + 9, -15, 37, w - 18, 4, 1, ink)}
        {round(mid, -23, 37, 3, 1, shade)}
        {box(x + 4, 6, 15, w - 8, 2, 9, "#10292e")}
        <g className={shown ? "pf-print" : ""}>
          {box(x + 6, 8, 15, w - 12, 42, 1, paper)}
          {label(27, 17)}
          {box(x + 9, 43, 16, w - 18, 2, 1, shade)}
        </g>
      </g>
    );
  if (kind === "folder" || kind === "ledger" || kind === "stack")
    return (
      <g>
        {bed}
        {box(x + 1, -30, 8, w - 2, 72, 4, kind === "folder" ? gold : ink)}
        {box(x + 3, -32, 12, w * 0.4, 8, 4, shade)}
        {[0, 1, 2].map((layer) => (
          <g key={layer}>
            {box(
              x + 5 + layer,
              -25 + layer,
              12 + layer * 3,
              w - 12,
              60,
              3,
              layer === 2 ? paper : muted,
            )}
          </g>
        ))}
        <g className={active ? "pf-card" : ""}>
          {box(x + 7, -23, 21, w - 12, 60, 2, paper)}
          {box(x + 8, -22, 23, w - 14, 8, 1, shade)}
          {label(6, 24)}
          {[0, 1, 2].map((i) => (
            <g key={i}>
              {box(
                x + 10,
                20 + i * 4,
                23,
                w * (i === 2 ? 0.45 : 0.66),
                1,
                0.3,
                muted,
                0.3,
              )}
            </g>
          ))}
        </g>
      </g>
    );
  if (
    kind === "belt" ||
    kind === "gate" ||
    kind === "function" ||
    kind === "counter"
  )
    return (
      <g>
        {bed}
        {box(x, -20, 8, w, 55, 8, ink)}
        {Array.from({ length: 6 }, (_, i) => (
          <g key={i}>
            {box(x + (i * w) / 6, -19, 16, w / 6 - 1, 53, 3, muted, 1)}
          </g>
        ))}
        {kind === "gate" && (
          <>
            {box(x + 1, -32, 8, 7, 12, 48, ink)}
            <g
              style={{
                transformOrigin: iso([x + 4, -25, 54], P)
                  .map((n) => n + "px")
                  .join(" "),
              }}
              className={active ? "pf-open" : ""}
            >
              {box(x, -30, 52, w, 8, 5, active ? jade : "#e8835c")}
            </g>
          </>
        )}
        {kind === "function" && (
          <>
            {box(x, -34, 8, w, 14, 36, ink)}
            {box(x + 3, -31, 44, w - 6, 8, 3, shade)}
          </>
        )}
        <g className={shown ? "pf-slide" : ""}>
          {box(x + 5, -13, 19, w - 10, 41, 12, shade)}
          {label(6, 32)}
        </g>
        {round(mid, 47, 8, 5, 3, active ? gold : ink)}
      </g>
    );
  const [a, b] = iso([mid, 36, 21], P);
  return (
    <g>
      {[4, w - 9].map((offset) => (
        <g key={offset}>{box(x + offset, -40, 2, 5, 109, 3, ink)}</g>
      ))}
      <g className={active ? "pf-moving" : ""}>
        {box(x, -34, 5, w, 70, 6)}
        {box(x, -34, 11, w, 5, 19)}
        {box(x, -29, 11, 4, 59, 18)}
        {box(x + 6, -20, 11, w - 12, 42, 17, shown ? (new Map([["빨강","#ff9783"],["초록",jade],["파랑","#92c9ff"]]).get(part) ?? shade) : muted)}
        {label(2, 30)}
        {box(x, 30, 11, w, 5, 17)}
        {box(x + w * 0.32, 35, 15, w * 0.36, 5, 6, active ? "#794308" : ink)}
        <text x={a} y={b} textAnchor="middle" fontSize="13" fill="white">
          {index}
        </text>
      </g>
    </g>
  );
}

export default function Machine({
  kind,
  item,
  shown,
}: {
  kind: string;
  item: AnatomyCase;
  shown: boolean;
}) {
  const parts = item.parts;
  const width = 270 / parts.length;
  const apples =
    kind === "counter" &&
    parts[1] === "+" &&
    parts[0] === "1" &&
    Number(parts[2]) <= 5;
  return (
    <figure className="pf-machine">
      <svg
        viewBox="0 0 700 345"
        role="img"
        aria-label={shown ? parts.join(" · ") : item.label}
      >
        {bench}
        {apples ? (
          <Apples count={Number(parts[2])} shown={shown} />
        ) : ["water", "bags", "grid"].includes(kind) ? (
          <Portions kind={kind} parts={parts} shown={shown} />
        ) : (
          parts.map((part, i) => (
            <Station
              key={i}
              kind={kind}
              part={part}
              index={i}
              x={-135 + i * width}
              w={width - 6}
              active={
                shown &&
                !item.output.includes("Error:") &&
                item.active === i &&
                part !== "False"
              }
              shown={shown}
            />
          ))
        )}
      </svg>
      <figcaption>{shown ? parts.join("  ·  ") : item.label}</figcaption>
    </figure>
  );
}

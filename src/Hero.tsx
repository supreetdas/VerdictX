export function Forge() {
  const shield =
    "M0 -148 Q58 -112 125 -103 L125 -8 Q122 89 0 151 Q-122 89 -125 -8 L-125 -103 Q-58 -112 0 -148Z";
  const random = (n: number) => Math.abs(Math.sin(n * 1324) * 9384) % 1;
  return (
    <svg className="forge" viewBox="0 0 720 570" aria-hidden>
      <defs>
        {[
          ["rim", "#faf8ff", "#a584ff", "#5125ff", "#e7dfff"],
          ["face", "#7654ff", "#3921aa", "#170e54", "#703df3"],
          ["glass", "#120d43", "#5e30ee", "#391bb2", "#100a35"],
          ["depth", "#6332ff", "#150745", "#8757ff", "#200c67"],
        ].map(([id, ...colors]) => (
          <linearGradient
            key={id}
            id={id}
            x2={id === "depth" ? "1" : ".65"}
            y2={id === "depth" ? "0" : "1"}
          >
            {colors.map((x, i) => (
              <stop key={i} offset={i / 3} stopColor={x} />
            ))}
          </linearGradient>
        ))}
        <radialGradient id="aura">
          <stop stopColor="#a277ff" />
          <stop offset=".45" stopColor="#6425ff" stopOpacity=".54" />
          <stop offset="1" stopColor="#4121bd" stopOpacity="0" />
        </radialGradient>
        <pattern id="grid" width="64" height="32" patternUnits="userSpaceOnUse">
          <path d="M0 0 64 32 M0 32 64 0" stroke="#996aff" opacity=".22" />
        </pattern>
        <filter id="blur" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <path
          id="plate"
          d="M-205 -6 -14 -96 Q0 -102 14 -96 L205 -6 Q217 0 205 6 L14 96 Q0 102 -14 96 L-205 6 Q-217 0 -205 -6"
        />
      </defs>
      <ellipse cx="360" cy="275" rx="346" ry="276" fill="url(#aura)" />
      <rect y="270" width="720" height="300" fill="url(#grid)" opacity=".52" />
      {[1, -1].map((k) => (
        <g key={k} transform={"translate(360 360) scale(" + k + " 1)"}>
          {Array.from({ length: 11 }, (_, i) => {
            const y = -130 + i * 32,
              x = 220 + random(i + 6) * 120;
            return (
              <g key={i}>
                <path
                  d={"M80 0 L" + (x - 85) + " " + (y + 42) + " l85 -42 h94"}
                  stroke={i % 4 ? "#8462ff" : "#54dfff"}
                  strokeOpacity={0.22 + random(i) * 0.55}
                  fill="none"
                />
                <circle
                  cx={x}
                  cy={y}
                  r={i % 3 ? 2 : 3}
                  fill={i % 3 ? "#a893ff" : "#55eaff"}
                />
              </g>
            );
          })}
        </g>
      ))}
      {[435, 397, 359].map((y, i) => (
        <g transform={"translate(360 " + y + ")"} key={y}>
          <use
            href="#plate"
            stroke="#6b44ff"
            strokeWidth="10"
            filter="url(#blur)"
          />
          <use href="#plate" y="14" fill="url(#depth)" stroke="#754eff" />
          <path d="M-211 0v14l197 92q14 6 28 0l197-92V0Z" fill="url(#depth)" />
          <use
            href="#plate"
            fill="url(#glass)"
            stroke="url(#rim)"
            strokeWidth="2"
          />
          <use
            href="#plate"
            transform="scale(.91)"
            fill="url(#grid)"
            stroke="#b393ff"
          />
          <use
            href="#plate"
            transform="scale(.75)"
            fill="url(#aura)"
            stroke="#c6aaff"
          />
        </g>
      ))}
      <ellipse
        cx="360"
        cy="361"
        rx="105"
        ry="25"
        fill="#9754ff"
        filter="url(#blur)"
      />
      {Array.from({ length: 114 }, (_, i) => (
        <circle
          key={i}
          cx={90 + random(i) * 540}
          cy={34 + random(i + 114) * 384}
          r={random(i + 21) * 1.9}
          fill={i % 4 ? "#cfc4ff" : "#55deff"}
          opacity={random(i + 12)}
        />
      ))}
      <g className="float">
        <g transform="translate(360 207) skewY(-5)">
          <path
            d={shield}
            fill="#6735ff"
            stroke="#8046ff"
            strokeWidth="22"
            filter="url(#blur)"
          />
          {[15, 10, 5, 0].map((dx) => (
            <path
              key={dx}
              transform={"translate(" + dx + " 0)"}
              d={shield}
              fill={dx ? "url(#depth)" : "url(#face)"}
              stroke="url(#rim)"
              strokeWidth={dx ? 1 : 4}
            />
          ))}
          <path
            d={shield}
            transform="scale(.92)"
            fill="url(#grid)"
            stroke="#c3a4ff"
            strokeWidth="2"
          />
          <path
            d={shield}
            transform="scale(.87)"
            fill="url(#aura)"
            stroke="#925dff"
          />
          <path
            d="M0 -135V137Q110 76 112 -10V-92Z"
            fill="#140547"
            opacity=".28"
          />
          {[true, false].map((x) => (
            <path
              key={String(x)}
              d="M-42 -41 -80 -7 -42 27 M42 -41 80 -7 42 27 M15 -62 -15 48"
              fill="none"
              stroke={x ? "#b692ff" : "#fff"}
              strokeWidth={x ? 24 : 14}
              filter={x ? "url(#blur)" : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      </g>
    </svg>
  );
}

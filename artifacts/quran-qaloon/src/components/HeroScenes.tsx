import type { HeroSceneId } from "@/lib/heroDaily";

/**
 * مشاهد ودجت الآية (1.0.131): ستة عشر مشهدًا دينيًا مرسومًا بـ SVG
 * داخل الكود — لا صور خارجية ولا ذكاء اصطناعي، تعمل دون إنترنت.
 * كل يوم تُختار ستة منها (heroDaily) فتتجدد الخلفيات يوميًا، ولا
 * يقتصر الودجت على مشهد المسجد وحده. منطقة الآية (أعلى الوسط)
 * تبقى سماءً هادئة في كل مشهد حتى يبقى النص مقروءًا، و`dark`
 * يحدد لون نص الآية وخلفته.
 */
export interface HeroSceneRender {
  dark: boolean;
  node: (uid: string) => React.ReactNode;
}

const STARS: Array<[number, number, number]> = [
  [30, 26, 1.6], [72, 14, 1.2], [118, 34, 1.8], [160, 18, 1.1], [205, 40, 1.5],
  [248, 22, 1.2], [292, 52, 1.4], [352, 20, 1.7], [382, 64, 1.2], [96, 58, 1.1],
  [226, 66, 1.0], [140, 70, 1.0], [44, 84, 1.1], [366, 96, 1.0],
];

function Stars({ color = "#FFF6D8" }: { color?: string }) {
  return (
    <g fill={color}>
      {STARS.map(([x, y, r], i) => (
        <circle key={i} cx={x} cy={y} r={r} opacity={0.55 + (i % 4) * 0.12} />
      ))}
    </g>
  );
}

function Crescent({ cx, cy, r = 17, uid }: { cx: number; cy: number; r?: number; uid: string }) {
  return (
    <g>
      <defs>
        <mask id={`${uid}moon`}>
          <rect width="400" height="200" fill="black" />
          <circle cx={cx} cy={cy} r={r} fill="white" />
          <circle cx={cx + r * 0.53} cy={cy - r * 0.3} r={r * 0.85} fill="black" />
        </mask>
      </defs>
      <circle cx={cx} cy={cy} r={r * 1.8} fill="#F2CE6B" opacity="0.14" />
      <circle cx={cx} cy={cy} r={r} fill="#F7E7B4" mask={`url(#${uid}moon)`} />
    </g>
  );
}

function Sun({ cx, cy, r, core, glow, uid }: { cx: number; cy: number; r: number; core: string; glow: string; uid: string }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${uid}sun`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={core} />
          <stop offset="55%" stopColor={glow} stopOpacity="0.9" />
          <stop offset="100%" stopColor={glow} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={cx} cy={cy} r={r * 2.8} fill={`url(#${uid}sun)`} />
      <circle cx={cx} cy={cy} r={r} fill={core} opacity="0.95" />
    </g>
  );
}

function Sky({ uid, stops }: { uid: string; stops: [string, string, string, string] }) {
  return (
    <>
      <defs>
        <linearGradient id={`${uid}sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stops[0]} />
          <stop offset="42%" stopColor={stops[1]} />
          <stop offset="72%" stopColor={stops[2]} />
          <stop offset="100%" stopColor={stops[3]} />
        </linearGradient>
      </defs>
      <rect width="400" height="200" fill={`url(#${uid}sky)`} />
    </>
  );
}

function Clouds({ color, opacity }: { color: string; opacity: number }) {
  return (
    <g fill={color} opacity={opacity}>
      <ellipse cx="70" cy="42" rx="42" ry="9" />
      <ellipse cx="104" cy="34" rx="28" ry="7" />
      <ellipse cx="300" cy="30" rx="46" ry="8" />
      <ellipse cx="196" cy="52" rx="34" ry="6" opacity="0.7" />
    </g>
  );
}

function Birds({ color }: { color: string }) {
  return (
    <g stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round" opacity="0.75">
      <path d="M52 66q5-5 10 0q5-5 10 0" />
      <path d="M84 78q4-4 8 0q4-4 8 0" />
      <path d="M330 58q4-4 8 0q4-4 8 0" />
    </g>
  );
}

/** مسجد بقبتين ومئذنتين (المشهد الأصلي) بألوان قابلة للتبديل. */
function Mosque({ mosque, trees, horizon }: { mosque: string; trees: string; horizon: string }) {
  return (
    <>
      <path
        d="M0 168 L0 150 L26 150 L26 138 L40 138 L40 150 L64 150 L64 142 L96 142 L96 152 L128 152 L128 144 L160 144 L160 154 L240 154 L240 144 L272 144 L272 152 L304 152 L304 142 L336 142 L336 150 L362 150 L362 140 L378 140 L378 150 L400 150 L400 168 Z"
        fill={horizon}
        opacity="0.45"
      />
      <g fill={mosque}>
        <rect x="330" y="86" width="9" height="86" />
        <rect x="325" y="104" width="19" height="5" rx="2" />
        <rect x="326" y="126" width="17" height="5" rx="2" />
        <path d="M334.5 62 L342 86 L327 86 Z" />
        <rect x="333.6" y="52" width="1.8" height="12" />
        <rect x="61" y="86" width="9" height="86" />
        <rect x="56" y="104" width="19" height="5" rx="2" />
        <rect x="57" y="126" width="17" height="5" rx="2" />
        <path d="M65.5 62 L73 86 L58 86 Z" />
        <rect x="64.6" y="52" width="1.8" height="12" />
        <path d="M96 172 v-22 a24 24 0 0 1 48 0 v22 Z" />
        <path d="M256 172 v-22 a24 24 0 0 1 48 0 v22 Z" />
        <rect x="118.8" y="118" width="2.4" height="10" />
        <rect x="278.8" y="118" width="2.4" height="10" />
        <path d="M148 172 v-26 a52 46 0 0 1 104 0 v26 Z" />
        <path d="M200 96 c3 6 3 10 0 14 c-3-4-3-8 0-14Z" />
        <rect x="198.8" y="80" width="2.4" height="18" />
        <rect x="84" y="158" width="232" height="20" />
        <rect x="40" y="168" width="320" height="14" />
      </g>
      <g fill="#F2CE6B">
        <path d="M203.5 72a6 6 0 1 0 4.4 9.8 7.2 7.2 0 0 1-4.4-9.8Z" />
        <path d="M68.6 44a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" />
        <path d="M337.6 44a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" />
      </g>
      <g fill="#F2CE6B" opacity="0.95">
        <path d="M192 178 v-9 a8 8 0 0 1 16 0 v9 Z" />
        <path d="M158 178 v-7 a6 6 0 0 1 12 0 v7 Z" />
        <path d="M230 178 v-7 a6 6 0 0 1 12 0 v7 Z" />
        <path d="M112 178 v-6 a5 5 0 0 1 10 0 v6 Z" />
        <path d="M278 178 v-6 a5 5 0 0 1 10 0 v6 Z" />
        <circle cx="65.5" cy="118" r="2.4" />
        <circle cx="334.5" cy="118" r="2.4" />
      </g>
      <g fill={trees}>
        <path d="M0 200 v-16 q30-12 62-4 q40-10 84 0 q54-10 108 0 q54-10 84 0 q34-8 62 2 v18 Z" />
        <circle cx="26" cy="178" r="13" />
        <circle cx="374" cy="176" r="15" />
        <circle cx="348" cy="184" r="10" />
        <circle cx="52" cy="186" r="9" />
      </g>
    </>
  );
}

function Palm({ x, y, s, color }: { x: number; y: number; s: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={color} stroke={color}>
      <path d="M0 0 C2 -18 3 -34 1 -50 L5 -50 C6 -34 5 -18 6 0 Z" stroke="none" />
      <g fill="none" strokeWidth="3.4" strokeLinecap="round">
        <path d="M3 -50 Q-16 -62 -30 -54" />
        <path d="M3 -50 Q-12 -68 -26 -66" />
        <path d="M3 -50 Q2 -70 -6 -76" />
        <path d="M3 -50 Q14 -68 28 -66" />
        <path d="M3 -50 Q20 -60 32 -50" />
      </g>
      <circle cx="-2" cy="-47" r="3.4" stroke="none" />
      <circle cx="7" cy="-46" r="3" stroke="none" />
    </g>
  );
}

export const HERO_SCENE_RENDER: Record<HeroSceneId, HeroSceneRender> = {
  "mosque-sunset": {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#BFE3F2", "#FDE9C8", "#F7B267", "#E8835A"]} />
        <Sun uid={uid} cx={322} cy={118} r={21} core="#FFF3C4" glow="#FFE9A8" />
        <Clouds color="#FFFFFF" opacity={0.55} />
        <Birds color="#5B4636" />
        <Mosque mosque="#063F35" trees="#052E27" horizon="#8A5A44" />
      </>
    ),
  },
  "mosque-night": {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#0B1D3A", "#14294F", "#1D3A5F", "#274B73"]} />
        <Stars />
        <Crescent uid={uid} cx={322} cy={44} />
        <Clouds color="#9DB8D9" opacity={0.16} />
        <Mosque mosque="#04141F" trees="#020D14" horizon="#12283F" />
      </>
    ),
  },
  kaaba: {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#101E3C", "#1B2F57", "#2A4170", "#3D5A8A"]} />
        <Stars />
        <Crescent uid={uid} cx={52} cy={40} r={14} />
        {/* مئذنتا الحرم على الطرفين */}
        <g fill="#0A1526">
          <rect x="24" y="78" width="8" height="94" />
          <rect x="19" y="96" width="18" height="5" rx="2" />
          <path d="M28 56 L35 78 L21 78 Z" />
          <rect x="368" y="78" width="8" height="94" />
          <rect x="363" y="96" width="18" height="5" rx="2" />
          <path d="M372 56 L379 78 L365 78 Z" />
        </g>
        <g fill="#F2CE6B">
          <circle cx="28" cy="110" r="2.2" />
          <circle cx="372" cy="110" r="2.2" />
        </g>
        {/* الكعبة */}
        <g>
          <polygon points="200,104 262,122 262,178 200,192" fill="#151515" />
          <polygon points="200,104 138,122 138,178 200,192" fill="#232323" />
          <polygon points="200,104 262,122 200,136 138,122" fill="#2E2E2E" />
          <polygon points="200,118 262,134 262,146 200,160" fill="#C9A227" />
          <polygon points="200,118 138,134 138,146 200,160" fill="#D9A92C" />
          <polygon points="238,150 252,154 252,178 238,174" fill="#8A6D1F" />
        </g>
        {/* صحن المطاف */}
        <ellipse cx="200" cy="190" rx="196" ry="16" fill="#0D1B31" />
        <ellipse cx="200" cy="188" rx="150" ry="11" fill="none" stroke="#F2CE6B" strokeWidth="1" opacity="0.35" />
        <ellipse cx="200" cy="188" rx="104" ry="7.5" fill="none" stroke="#F2CE6B" strokeWidth="1" opacity="0.25" />
      </>
    ),
  },
  "green-dome": {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#8FD0F2", "#C4E9F7", "#EAF7EF", "#FDF3D8"]} />
        <Sun uid={uid} cx={338} cy={36} r={16} core="#FFFBEA" glow="#FFF3B0" />
        <Clouds color="#FFFFFF" opacity={0.85} />
        <Birds color="#2E5A74" />
        {/* مئذنة المسجد النبوي */}
        <g fill="#E9E2D0">
          <rect x="316" y="92" width="10" height="84" />
          <rect x="310" y="112" width="22" height="6" rx="2" />
          <rect x="311" y="136" width="20" height="6" rx="2" />
        </g>
        <path d="M321 66 L329 92 L313 92 Z" fill="#0A7D5C" />
        <rect x="320.2" y="54" width="1.6" height="12" fill="#0A7D5C" />
        <path d="M324 46a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" fill="#D9A92C" />
        {/* المبنى والمظلات */}
        <rect x="30" y="150" width="340" height="34" fill="#F3ECDB" />
        <g fill="#E4D9BE">
          {[52, 92, 132, 252, 292, 332].map((x) => (
            <path key={x} d={`M${x} 184 v-16 a9 12 0 0 1 18 0 v16 Z`} />
          ))}
        </g>
        <g fill="#FFFFFF" stroke="#D9CFB4" strokeWidth="1">
          <path d="M44 150 L84 132 L124 150 Z" />
          <path d="M276 150 L316 132 L356 150 Z" />
        </g>
        {/* القبة الخضراء */}
        <rect x="158" y="146" width="84" height="14" fill="#EFE6D2" />
        <path d="M156 148 C156 116 176 104 200 96 C224 104 244 116 244 148 Z" fill="#0E7A4F" />
        <path d="M200 96 C224 104 244 116 244 148 L200 148 Z" fill="#0A6541" opacity="0.55" />
        <rect x="198.8" y="78" width="2.4" height="20" fill="#0A6541" />
        <path d="M203.5 68a6 6 0 1 0 4.4 9.8 7.2 7.2 0 0 1-4.4-9.8Z" fill="#D9A92C" />
        <g fill="#FFF7E0">
          {[170, 188, 206, 224].map((x) => (
            <path key={x} d={`M${x} 160 v-8 a5 7 0 0 1 10 0 v8 Z`} />
          ))}
        </g>
        <path d="M0 200 v-14 h400 v14 Z" fill="#D8CBA8" />
      </>
    ),
  },
  mushaf: {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#04231E", "#06382F", "#0A4A3E", "#0E5C4C"]} />
        <Stars />
        <Crescent uid={uid} cx={344} cy={38} r={13} />
        {/* أشعة نور خلف المصحف */}
        <g fill="#F2CE6B" opacity="0.10">
          <polygon points="200,196 60,60 110,44" />
          <polygon points="200,196 290,44 340,60" />
          <polygon points="200,196 176,36 224,36" />
        </g>
        {/* كرسي المصحف */}
        <g fill="#5A3A22">
          <polygon points="150,196 196,150 204,150 168,196" />
          <polygon points="250,196 204,150 196,150 232,196" />
        </g>
        {/* المصحف المفتوح */}
        <path d="M200 128 C176 112 140 106 108 112 L108 168 C140 162 176 168 200 182 Z" fill="#F7EFDA" />
        <path d="M200 128 C224 112 260 106 292 112 L292 168 C260 162 224 168 200 182 Z" fill="#FFF8E6" />
        <path d="M200 128 L200 182" stroke="#D9A92C" strokeWidth="2" />
        <path d="M104 108 C138 102 176 108 200 124 C224 108 262 102 296 108 L296 172 C262 166 224 172 200 186 C176 172 138 166 104 172 Z" fill="none" stroke="#D9A92C" strokeWidth="3" />
        <g stroke="#0A7D5C" strokeWidth="2.4" strokeLinecap="round" opacity="0.75">
          <path d="M122 124 C146 120 170 123 188 132" fill="none" />
          <path d="M122 138 C146 134 170 137 188 146" fill="none" />
          <path d="M122 152 C146 148 170 151 188 160" fill="none" />
          <path d="M278 124 C254 120 230 123 212 132" fill="none" />
          <path d="M278 138 C254 134 230 137 212 146" fill="none" />
          <path d="M278 152 C254 148 230 151 212 160" fill="none" />
        </g>
        <path d="M0 200 v-8 q100-10 200 0 q100-10 200 0 v8 Z" fill="#02150F" />
      </>
    ),
  },
  lantern: {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#1B1040", "#2C1A5E", "#43287E", "#5B3796"]} />
        <Stars />
        <Crescent uid={uid} cx={56} cy={42} r={15} />
        {/* سلسلة */}
        <g stroke="#D9A92C" strokeWidth="1.6" strokeDasharray="3 4">
          <line x1="200" y1="0" x2="200" y2="86" />
          <line x1="96" y1="0" x2="96" y2="118" />
          <line x1="304" y1="0" x2="304" y2="118" />
        </g>
        {/* الفانوس الكبير */}
        <g>
          <circle cx="200" cy="146" r="46" fill="#F2CE6B" opacity="0.18" />
          <path d="M200 84 l14 12 h-28 Z" fill="#D9A92C" />
          <rect x="178" y="96" width="44" height="8" rx="3" fill="#B8860B" />
          <path d="M182 104 h36 l6 44 a8 8 0 0 1-8 10 h-32 a8 8 0 0 1-8-10 Z" fill="#FFE9A8" />
          <path d="M182 104 h36 l6 44 a8 8 0 0 1-8 10 h-32 a8 8 0 0 1-8-10 Z" fill="none" stroke="#D9A92C" strokeWidth="3" />
          <g stroke="#D9A92C" strokeWidth="2">
            <line x1="200" y1="104" x2="200" y2="158" />
            <line x1="188" y1="104" x2="186" y2="156" />
            <line x1="212" y1="104" x2="214" y2="156" />
          </g>
          <path d="M200 116 c6 8 6 16 0 24 c-6-8-6-16 0-24Z" fill="#F59E0B" />
          <path d="M200 126 c3 4 3 8 0 12 c-3-4-3-8 0-12Z" fill="#FDE68A" />
          <rect x="186" y="158" width="28" height="7" rx="3" fill="#B8860B" />
          <path d="M200 165 l7 12 h-14 Z" fill="#D9A92C" />
          <circle cx="200" cy="182" r="3.4" fill="#F2CE6B" />
        </g>
        {/* فانوسان صغيران */}
        {[96, 304].map((x) => (
          <g key={x}>
            <circle cx={x} cy={148} r={26} fill="#F2CE6B" opacity="0.14" />
            <path d={`M${x} 116 l9 8 h-18 Z`} fill="#D9A92C" />
            <path d={`M${x - 12} 126 h24 l4 28 a6 6 0 0 1-6 7 h-20 a6 6 0 0 1-6-7 Z`} fill="#FFE9A8" stroke="#D9A92C" strokeWidth="2.4" />
            <path d={`M${x} 134 c4 5 4 10 0 15 c-4-5-4-10 0-15Z`} fill="#F59E0B" />
            <rect x={x - 8} y={161} width={16} height={5} rx={2.5} fill="#B8860B" />
          </g>
        ))}
        <path d="M0 200 v-10 q60-14 120-4 q80-12 160 0 q60-10 120 2 v12 Z" fill="#120A2E" />
      </>
    ),
  },
  "crescent-stars": {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#060D24", "#0D1B42", "#16295C", "#1F3A73"]} />
        <Stars />
        <g fill="#FFF6D8">
          {[[60, 110], [120, 92], [280, 96], [340, 116], [200, 84]].map(([x, y], i) => (
            <path key={i} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2} Z`} opacity="0.9" />
          ))}
        </g>
        <Crescent uid={uid} cx={200} cy={138} r={34} />
        <path d="M0 200 v-18 q50-16 110-6 q90-14 180 0 q60-10 110 4 v20 Z" fill="#04081A" />
        <g fill="#F2CE6B">
          <circle cx="70" cy="182" r="1.8" />
          <circle cx="330" cy="180" r="1.8" />
          <circle cx="140" cy="188" r="1.4" />
          <circle cx="262" cy="188" r="1.4" />
        </g>
      </>
    ),
  },
  geometric: {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#06382F", "#07463A", "#0A5546", "#0D6652"]} />
        {/* نجمة ثمانية كبيرة خلف الآية */}
        <g transform="translate(200 104)" fill="none" stroke="#D9A92C" opacity="0.5">
          <path d="M0 -88 L22 -34 L76 -54 L44 -6 L88 16 L34 26 L44 80 L4 44 L-40 78 L-30 24 L-86 12 L-40 -12 L-72 -58 L-20 -36 Z" strokeWidth="1.6" />
          <circle r="58" strokeWidth="1.2" />
          <circle r="40" strokeWidth="1" opacity="0.7" />
        </g>
        <g fill="#F2CE6B" opacity="0.65">
          {[[36, 36], [364, 36], [36, 164], [364, 164], [200, 22]].map(([x, y], i) => (
            <path key={i} transform={`translate(${x} ${y})`} d="M0 -13 L4 -4 L13 -8 L8 0 L13 8 L4 4 L0 13 L-4 4 L-13 8 L-8 0 L-13 -8 L-4 -4 Z" />
          ))}
        </g>
        <g stroke="#F2CE6B" strokeWidth="1.2" opacity="0.4">
          <path d="M0 176 h400 M0 186 h400" />
          {[40, 100, 160, 220, 280, 340].map((x) => (
            <path key={x} d={`M${x} 176 l10 5 l-10 5 l-10 -5 Z`} fill="#F2CE6B" stroke="none" />
          ))}
        </g>
        <path d="M0 200 v-8 h400 v8 Z" fill="#04231E" />
      </>
    ),
  },
  "desert-palm": {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#FDE9C8", "#FBD9A0", "#F7B267", "#EE8F52"]} />
        <Sun uid={uid} cx={200} cy={128} r={26} core="#FFF3C4" glow="#FFE9A8" />
        <Birds color="#8A5A44" />
        <path d="M0 158 Q110 128 230 150 T400 142 V200 H0 Z" fill="#E8A45C" />
        <path d="M0 178 Q140 150 280 170 T400 166 V200 H0 Z" fill="#D98A3D" />
        <path d="M0 196 Q160 176 400 190 V200 H0 Z" fill="#B96F2A" />
        <Palm x={52} y={196} s={1.15} color="#5A3A22" />
        <Palm x={338} y={198} s={1.3} color="#4A2E1B" />
        <Palm x={96} y={190} s={0.7} color="#6B4527" />
      </>
    ),
  },
  "sea-horizon": {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#A8DCF7", "#FDE9C8", "#F7C98B", "#F2A65A"]} />
        <Sun uid={uid} cx={200} cy={116} r={22} core="#FFF6D8" glow="#FFE9A8" />
        <Clouds color="#FFFFFF" opacity={0.6} />
        <Birds color="#5B4636" />
        <rect y="128" width="400" height="72" fill="#1D6E8C" />
        <rect y="128" width="400" height="10" fill="#2A86A8" />
        {/* انعكاس الشمس */}
        <g fill="#FDE9A8" opacity="0.85">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={186 - i * 4} y={134 + i * 10} width={28 + i * 8} height={3.4} rx={1.7} opacity={0.9 - i * 0.13} />
          ))}
        </g>
        <g stroke="#BFE8F7" strokeWidth="2" strokeLinecap="round" opacity="0.7">
          <path d="M30 146 q14-6 28 0" fill="none" />
          <path d="M322 152 q14-6 28 0" fill="none" />
          <path d="M56 172 q14-6 28 0" fill="none" />
          <path d="M300 180 q14-6 28 0" fill="none" />
        </g>
        {/* قارب شراعي */}
        <g>
          <path d="M86 138 L86 112 L104 138 Z" fill="#FFF8E6" />
          <path d="M82 138 L82 118 L70 138 Z" fill="#F2CE6B" />
          <path d="M64 140 h46 l-7 9 h-32 Z" fill="#5A3A22" />
        </g>
      </>
    ),
  },
  "mountain-dawn": {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#A99BE0", "#F0A6C0", "#F78FA7", "#F9C784"]} />
        <Sun uid={uid} cx={200} cy={124} r={24} core="#FFF0E6" glow="#FFD9C4" />
        <Clouds color="#FFF2F5" opacity={0.55} />
        <path d="M0 200 L70 108 L128 156 L196 92 L268 158 L330 112 L400 168 V200 Z" fill="#6B4A7E" opacity="0.75" />
        <g fill="#FFF2F5" opacity="0.9">
          <path d="M196 92 L212 108 L204 104 L196 110 L188 103 L181 108 Z" />
          <path d="M70 108 L82 120 L74 117 L68 121 L61 116 Z" />
          <path d="M330 112 L342 124 L334 121 L328 125 L321 120 Z" />
        </g>
        <path d="M0 200 L96 142 L176 182 L262 138 L400 188 V200 Z" fill="#3E2A52" />
        <g fill="#241636">
          {[36, 58, 322, 346, 368].map((x) => (
            <path key={x} d={`M${x} 200 l7-26 l7 26 Z M${x + 2} 186 l5-16 l5 16 Z`} />
          ))}
        </g>
      </>
    ),
  },
  olive: {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#EAF6E3", "#F7F3D8", "#FDEBC0", "#F9DFA8"]} />
        <Sun uid={uid} cx={56} cy={40} r={17} core="#FFFBEA" glow="#FFF3B0" />
        <Clouds color="#FFFFFF" opacity={0.7} />
        <path d="M0 200 v-26 Q200 156 400 178 V200 Z" fill="#7FA653" />
        <path d="M0 200 v-12 Q200 172 400 190 V200 Z" fill="#5E8440" />
        {/* شجرة زيتون */}
        <g>
          <path d="M196 196 C194 176 192 162 186 148 L196 144 C200 158 202 176 204 196 Z" fill="#6B4A2E" />
          <path d="M192 156 C176 146 164 138 156 126 M200 150 C214 140 226 132 234 120" stroke="#6B4A2E" strokeWidth="5" fill="none" strokeLinecap="round" />
          <g fill="#5E8440">
            <ellipse cx="200" cy="112" rx="62" ry="34" />
            <ellipse cx="152" cy="128" rx="38" ry="24" />
            <ellipse cx="250" cy="126" rx="40" ry="25" />
          </g>
          <g fill="#7FA653">
            <ellipse cx="182" cy="100" rx="40" ry="22" />
            <ellipse cx="232" cy="106" rx="34" ry="20" />
          </g>
          <g fill="#3E5C2A">
            {[[164, 118], [196, 96], [228, 114], [248, 132], [148, 138], [210, 130], [178, 134]].map(([x, y], i) => (
              <circle key={i} cx={x} cy={y} r={3.6} />
            ))}
          </g>
        </g>
        {/* غصن زيتون في الزاوية */}
        <g transform="translate(352 150) rotate(24)" stroke="#5E8440" fill="#7FA653">
          <path d="M0 44 C2 26 4 10 10 -8" fill="none" strokeWidth="2.6" />
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <ellipse cx={-8} cy={34 - i * 12} rx={10} ry={4.4} transform={`rotate(-38 -8 ${34 - i * 12})`} stroke="none" />
              <ellipse cx={12} cy={28 - i * 12} rx={10} ry={4.4} transform={`rotate(38 12 ${28 - i * 12})`} stroke="none" />
            </g>
          ))}
          <circle cx="2" cy="18" r="4" fill="#3E5C2A" stroke="none" />
          <circle cx="8" cy="2" r="4" fill="#3E5C2A" stroke="none" />
        </g>
      </>
    ),
  },
  beads: {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#2A1408", "#3E2010", "#54301A", "#6B4226"]} />
        <Stars color="#F2CE6B" />
        {/* خيط المسبحة */}
        <path d="M70 30 C70 130 130 176 200 176 C270 176 330 130 330 30" fill="none" stroke="#D9A92C" strokeWidth="2" opacity="0.6" />
        {Array.from({ length: 17 }, (_, i) => {
          const t = i / 16;
          const angle = Math.PI * (1 - t);
          const x = 200 + Math.cos(angle) * 130;
          const y = 30 + Math.sin(angle) * 146;
          const colors = ["#0A7D5C", "#D9A92C", "#8A3324", "#1D4E6E"];
          return (
            <g key={i}>
              <circle cx={x} cy={y} r={11} fill={colors[i % 4]} />
              <circle cx={x - 3.4} cy={y - 3.8} r={3.2} fill="#FFFFFF" opacity="0.5" />
            </g>
          );
        })}
        {/* الشاهد والشرّابة */}
        <g>
          <rect x="192" y="172" width="16" height="14" rx="4" fill="#D9A92C" />
          <g stroke="#F2CE6B" strokeWidth="2.2" strokeLinecap="round">
            <path d="M194 186 l-4 12 M200 186 v13 M206 186 l4 12" />
          </g>
        </g>
        <path d="M0 200 v-6 h400 v6 Z" fill="#1A0D04" />
      </>
    ),
  },
  minaret: {
    dark: false,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#F7B267", "#F9C784", "#FDE9C8", "#FFF3D8"]} />
        <Sun uid={uid} cx={84} cy={52} r={20} core="#FFF6D8" glow="#FFE9A8" />
        <Clouds color="#FFFFFF" opacity={0.5} />
        <Birds color="#7A4A2E" />
        {/* مئذنة كبيرة يمينًا */}
        <g fill="#7A4A2E">
          <rect x="300" y="96" width="26" height="104" />
          <rect x="290" y="120" width="46" height="9" rx="3" />
          <rect x="292" y="152" width="42" height="9" rx="3" />
          <path d="M313 52 L330 96 L296 96 Z" fill="#0A7D5C" />
          <rect x="311.6" y="38" width="2.8" height="16" fill="#0A7D5C" />
        </g>
        <path d="M317.5 28a6.4 6.4 0 1 0 4.7 10.5 7.7 7.7 0 0 1-4.7-10.5Z" fill="#D9A92C" />
        <g fill="#FFE9A8">
          <path d="M306 200 v-20 a7 10 0 0 1 14 0 v20 Z" />
          <circle cx="313" cy="140" r="3.4" />
        </g>
        {/* قباب صغيرة يسارًا */}
        <g fill="#8A5A3A">
          <path d="M20 200 v-24 a34 30 0 0 1 68 0 v24 Z" />
          <path d="M104 200 v-18 a26 22 0 0 1 52 0 v18 Z" />
          <rect x="52.8" y="132" width="2.4" height="14" />
          <rect x="128.8" y="150" width="2.4" height="12" />
        </g>
        <g fill="#F2CE6B">
          <path d="M57.5 124a5 5 0 1 0 3.7 8.2 6 6 0 0 1-3.7-8.2Z" />
          <path d="M133.5 142a4.4 4.4 0 1 0 3.2 7.2 5.3 5.3 0 0 1-3.2-7.2Z" />
        </g>
        <path d="M0 200 v-8 h400 v8 Z" fill="#5A3A22" />
      </>
    ),
  },
  "arch-window": {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#0D2137", "#14304D", "#1B4066", "#24537E"]} />
        <Stars />
        {/* جدار بنوافذ مقوّسة مضيئة */}
        <rect y="104" width="400" height="96" fill="#08182A" />
        <g>
          {[36, 116, 196, 276].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 196 v-52 a26 34 0 0 1 52 0 v52 Z`} fill={i === 1 ? "#FFE9A8" : "#F7C948"} opacity={i === 1 ? 0.95 : 0.8} />
              <path d={`M${x} 196 v-52 a26 34 0 0 1 52 0 v52 Z`} fill="none" stroke="#D9A92C" strokeWidth="2.4" />
              <line x1={x + 26} y1={112} x2={x + 26} y2={196} stroke="#8A6D1F" strokeWidth="2" />
              <line x1={x + 2} y1={158} x2={x + 50} y2={158} stroke="#8A6D1F" strokeWidth="2" />
            </g>
          ))}
        </g>
        {/* هلال فوق الجدار */}
        <Crescent uid={uid} cx={352} cy={44} r={14} />
        <path d="M0 104 h400" stroke="#D9A92C" strokeWidth="2" opacity="0.6" />
      </>
    ),
  },
  "dunes-moon": {
    dark: true,
    node: (uid) => (
      <>
        <Sky uid={uid} stops={["#101E3C", "#1B2F57", "#2A4170", "#3D5A8A"]} />
        <Stars />
        <Crescent uid={uid} cx={318} cy={46} r={18} />
        <path d="M0 150 Q120 118 250 140 T400 132 V200 H0 Z" fill="#2E4470" />
        <path d="M0 174 Q150 146 290 164 T400 160 V200 H0 Z" fill="#1E3054" />
        <path d="M0 194 Q180 176 400 188 V200 H0 Z" fill="#12233F" />
        <Palm x={56} y={196} s={1.05} color="#081426" />
        <Palm x={104} y={192} s={0.65} color="#0A1A30" />
        {/* أثر أقدام على الكثيب */}
        <g fill="#F7E7B4" opacity="0.35">
          {[[210, 182], [228, 186], [246, 183], [264, 187], [282, 184]].map(([x, y], i) => (
            <ellipse key={i} cx={x} cy={y} rx={3.4} ry={1.8} transform={`rotate(-18 ${x} ${y})`} />
          ))}
        </g>
      </>
    ),
  },
};

export function HeroSceneArt({ id, uid }: { id: HeroSceneId; uid: string }) {
  return (
    <svg
      viewBox="0 0 400 200"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 w-full h-full"
      aria-hidden="true"
      data-hero-scene={id}
    >
      {HERO_SCENE_RENDER[id].node(uid)}
    </svg>
  );
}

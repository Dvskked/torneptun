const GROUP_ORDER = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K"];

const GROUP_COLORS = {
  A: "#c9f26d",
  B: "#ffbf9a",
  C: "#9fd4ff",
  D: "#ffe08a",
  E: "#c9b8ff",
  F: "#ffb1c8",
  G: "#8fe3c4",
  H: "#ffc48a",
  I: "#b6e8a6",
  J: "#ff9e9e",
  K: "#aab8ff"
};

const GROUPS = {
  A: [
    { name: "Londres", country: "Mónaco", code: "mc" },
    { name: "Paulo1kun #fw1", country: "Costa Rica", code: "cr" },
    { name: "Angela", country: "Estados Unidos", code: "us" },
    { name: "Mx", country: "Uruguay", code: "uy" }
  ],
  B: [
    { name: "Dross Juega Juegos", country: "Australia", code: "au" },
    { name: "𝑹ushed", country: "Ecuador", code: "ec" },
    { name: "°₊·➳❥𝙰𝚕𝚎𝚡𝚒𝚜𝙾𝙿<3", country: "Portugal", code: "pt" },
    { name: "Junior h", country: "Nigeria", code: "ng" }
  ],
  C: [
    { name: "nizy", country: "Sri Lanka", code: "lk" },
    { name: "Rice", country: "Colombia", code: "co" },
    { name: "lakk", country: "Venezuela", code: "ve" },
    { name: "noctz<", country: "Cuba", code: "cu" }
  ],
  D: [
    { name: "Piedrahita.", country: "Países Bajos", code: "nl" },
    { name: "azel1551", country: "México", code: "mx" },
    { name: "Kibble", country: "Cabo Verde", code: "cv" },
    { name: "Nick", country: "Eslovaquia", code: "sk" }
  ],
  E: [
    { name: "cold", country: "Croacia", code: "hr" },
    { name: "C | Dsknator", country: "El Salvador", code: "sv" },
    { name: "Juanen 寂", country: "Brasil", code: "br" },
    { name: "mattttt", country: "Bulgaria", code: "bg" }
  ],
  F: [
    { name: "kata", country: "India", code: "in" },
    { name: "dzq,n'}.", country: "Andorra", code: "ad" },
    { name: "Six:(", country: "Kazajistán", code: "kz" },
    { name: "Caesal", country: "Bután", code: "bt" }
  ],
  G: [
    { name: "Anaskaaaa", country: "Haití", code: "ht" },
    { name: "Polo", country: "Perú", code: "pe" },
    { name: "minichip", country: "Rusia", code: "ru" },
    { name: "fr", country: "Corea del Sur", code: "kr" }
  ],
  H: [
    { name: "signal", country: "Japón", code: "jp" },
    { name: "47cash4pain", country: "Afganistán", code: "af" },
    { name: "DILAN,KR", country: "Paraguay", code: "py" },
    { name: "Acabada", country: "Serbia", code: "rs" }
  ],
  I: [
    { name: "mxti.", country: "Francia", code: "fr" },
    { name: "Napdose", country: "Costa Rica", code: "cr" },
    { name: "login", country: "Macedonia del Norte", code: "mk" },
    { name: "raz.", country: "Turquía", code: "tr" }
  ],
  J: [
    { name: "satan", country: "Chile", code: "cl" },
    { name: "v", country: "Alemania", code: "de" },
    { name: "烤 Pato Macuin", country: "Luxemburgo", code: "lu" },
    { name: "charles", country: "Inglaterra", code: "gb-eng" }
  ],
  K: [
    { name: "vape", country: "República Dominicana", code: "do" },
    { name: "Disrupted łł -", country: "Argentina", code: "ar" },
    { name: ".d1ck", country: "Bolivia", code: "bo" },
    { name: "setember", country: "China", code: "cn" },
    { name: "2hollis", country: "Italia", code: "it" }
  ]
};

// Resultados oficiales de la fase de grupos cargados hasta la fecha.
// Alias usado en los reportes: feee = Napdose.
// `wo`: victoria por walkover, el marcador se registra 3-0.
// `doubleWo`: doble walkover, nadie suma puntos ni goles.
const RESULTS = {
  "A-1-1": { home: 8, away: 1 },
  "A-1-2": { home: 0, away: 0, doubleWo: true },
  "A-2-1": { home: 0, away: 3, wo: true },
  "A-2-2": { home: 0, away: 3, wo: true },
  "A-3-1": { home: 3, away: 0, wo: true },
  "A-3-2": { home: 0, away: 3, wo: true },
  "B-1-1": { home: 6, away: 4 },
  "B-1-2": { home: 3, away: 0, wo: true },
  "B-2-1": { home: 0, away: 3, wo: true },
  "B-2-2": { home: 0, away: 0, doubleWo: true },
  "B-3-2": { home: 0, away: 3, wo: true },
  "C-1-1": { home: 3, away: 5 },
  "C-1-2": { home: 3, away: 0, wo: true },
  "C-2-1": { home: 3, away: 8 },
  "C-2-2": { home: 0, away: 0, doubleWo: true },
  "D-1-1": { home: 7, away: 5 },
  "D-1-2": { home: 3, away: 0, wo: true },
  "D-2-1": { home: 0, away: 3, wo: true },
  "D-2-2": { home: 0, away: 3, wo: true },
  "D-3-2": { home: 0, away: 3, wo: true },
  "E-1-1": { home: 4, away: 2 },
  "E-1-2": { home: 0, away: 3 },
  "E-2-1": { home: 3, away: 0, wo: true },
  "E-2-2": { home: 3, away: 9 },
  "F-1-1": { home: 1, away: 13 },
  "F-1-2": { home: 3, away: 0, wo: true },
  "F-2-2": { home: 4, away: 9 },
  "G-1-1": { home: 2, away: 9 },
  "G-1-2": { home: 5, away: 3 },
  "H-1-1": { home: 0, away: 3, wo: true },
  "H-1-2": { home: 0, away: 0, doubleWo: true },
  "I-1-1": { home: 4, away: 3 },
  "I-1-2": { home: 2, away: 17 },
  "J-1-1": { home: 0, away: 3, wo: true },
  "J-1-2": { home: 3, away: 0, wo: true },
  "K-1-1": { home: 4, away: 7 },
  "K-1-2": { home: 6, away: 8 },
  "K-2-1": { home: 7, away: 4 }
};

const KO_ROUNDS = [
  {
    key: "dieciseisavos",
    label: "16vos de final",
    meta: "16 partidos",
    matches: [
      { id: "D01", slots: [{ type: "group", group: "A", pos: 1 }, { type: "third", pos: 1 }] },
      { id: "D02", slots: [{ type: "group", group: "B", pos: 1 }, { type: "third", pos: 2 }] },
      { id: "D03", slots: [{ type: "group", group: "C", pos: 1 }, { type: "third", pos: 3 }] },
      { id: "D04", slots: [{ type: "group", group: "D", pos: 1 }, { type: "third", pos: 4 }] },
      { id: "D05", slots: [{ type: "group", group: "E", pos: 1 }, { type: "third", pos: 5 }] },
      { id: "D06", slots: [{ type: "group", group: "F", pos: 1 }, { type: "third", pos: 6 }] },
      { id: "D07", slots: [{ type: "group", group: "G", pos: 1 }, { type: "third", pos: 7 }] },
      { id: "D08", slots: [{ type: "group", group: "H", pos: 1 }, { type: "third", pos: 8 }] },
      { id: "D09", slots: [{ type: "group", group: "I", pos: 1 }, { type: "third", pos: 9 }] },
      { id: "D10", slots: [{ type: "group", group: "J", pos: 1 }, { type: "third", pos: 10 }] },
      { id: "D11", slots: [{ type: "group", group: "K", pos: 1 }, { type: "group", group: "A", pos: 2 }] },
      { id: "D12", slots: [{ type: "group", group: "B", pos: 2 }, { type: "group", group: "C", pos: 2 }] },
      { id: "D13", slots: [{ type: "group", group: "D", pos: 2 }, { type: "group", group: "E", pos: 2 }] },
      { id: "D14", slots: [{ type: "group", group: "F", pos: 2 }, { type: "group", group: "G", pos: 2 }] },
      { id: "D15", slots: [{ type: "group", group: "H", pos: 2 }, { type: "group", group: "I", pos: 2 }] },
      { id: "D16", slots: [{ type: "group", group: "J", pos: 2 }, { type: "group", group: "K", pos: 2 }] }
    ]
  },
  {
    key: "octavos",
    label: "Octavos",
    meta: "8 partidos",
    matches: [
      { id: "O1", from: ["D01", "D02"] },
      { id: "O2", from: ["D03", "D04"] },
      { id: "O3", from: ["D05", "D06"] },
      { id: "O4", from: ["D07", "D08"] },
      { id: "O5", from: ["D09", "D10"] },
      { id: "O6", from: ["D11", "D12"] },
      { id: "O7", from: ["D13", "D14"] },
      { id: "O8", from: ["D15", "D16"] }
    ]
  },
  {
    key: "cuartos",
    label: "Cuartos",
    meta: "4 partidos",
    matches: [
      { id: "Q1", from: ["O1", "O2"] },
      { id: "Q2", from: ["O3", "O4"] },
      { id: "Q3", from: ["O5", "O6"] },
      { id: "Q4", from: ["O7", "O8"] }
    ]
  },
  {
    key: "semis",
    label: "Semifinales",
    meta: "2 partidos",
    matches: [
      { id: "S1", from: ["Q1", "Q2"] },
      { id: "S2", from: ["Q3", "Q4"] }
    ]
  },
  {
    key: "final",
    label: "Final",
    meta: "1 partido",
    matches: [{ id: "F1", from: ["S1", "S2"] }]
  }
];

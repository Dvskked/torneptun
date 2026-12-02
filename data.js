const GROUP_ORDER = ["A", "B", "C", "D", "E", "F", "G", "H"];

const GROUP_COLORS = {
  A: "#d5ef9e",
  B: "#f6c6a4",
  C: "#b9d9f3",
  D: "#f1dc96",
  E: "#d4cbed",
  F: "#f3bdcb",
  G: "#bce5d1",
  H: "#eed0ab"
};

const GROUPS = {
  A: [
    { name: "Paulo1kun #fw1", country: "Costa Rica", code: "cr" },
    { name: "satan", country: "Chile", code: "cl" },
    { name: "DILAN,KR", country: "Paraguay", code: "py" },
    { name: "Mx", country: "Uruguay", code: "uy" }
  ],
  B: [
    { name: "Junior h", country: "Nigeria", code: "ng" },
    { name: "Hidan", country: "Afganistán", code: "af" },
    { name: "mxti.", country: "Francia", code: "fr" },
    { name: "W'lly", country: "Perú", code: "pe" }
  ],
  C: [
    { name: "𝑹ushed", country: "Ecuador", code: "ec" },
    { name: "Kibble", country: "Cabo Verde", code: "cv" },
    { name: "Londres", country: "Mónaco", code: "mc" },
    { name: "Juanen 寂", country: "Brasil", code: "br" }
  ],
  D: [
    { name: "Emm", country: "España", code: "es" },
    { name: "Six:(", country: "Kazajistán", code: "kz" },
    { name: "烤 Pato Macuin", country: "Luxemburgo", code: "lu" },
    { name: "Nick.,", country: "Eslovaquia", code: "sk" }
  ],
  E: [
    { name: "Napdose", country: "Costa Rica", code: "cr" },
    { name: "login", country: "Macedonia del Norte", code: "mk" },
    { name: "Prinxeskyskyskysky.", country: "Colombia", code: "co" },
    { name: ".d1ck", country: "Bolivia", code: "bo" }
  ],
  F: [
    { name: "minichip", country: "Rusia", code: "ru" },
    { name: "azel1551", country: "México", code: "mx" },
    { name: "ʟᴀʟᴋᴋ.", country: "Venezuela", code: "ve" },
    { name: "°₊·➳❥AlexisOP<3", country: "Portugal", code: "pt" }
  ],
  G: [
    { name: "mattttt", country: "Bulgaria", code: "bg" },
    { name: "Angela", country: "Estados Unidos", code: "us" },
    { name: "Anaskaaaa", country: "Haití", code: "ht" },
    { name: "noctz<", country: "Cuba", code: "cu" }
  ],
  H: [
    { name: "v", country: "Alemania", code: "de" },
    { name: "- Disrupted ႐႐ -", country: "Argentina", code: "ar" },
    { name: "C | Dsknator", country: "El Salvador", code: "sv" },
    { name: "dzq,n'}.", country: "Rumania", code: "ro" }
  ]
};

const ROUND_ROBIN = [
  [[0, 3], [1, 2]],
  [[0, 2], [3, 1]],
  [[0, 1], [2, 3]]
];

const KO_ROUNDS = [
  {
    key: "octavos",
    label: "Octavos",
    meta: "8 partidos",
    matches: [
      { id: "O1", slots: [{ type: "group", group: "A", pos: 1 }, { type: "group", group: "B", pos: 2 }] },
      { id: "O2", slots: [{ type: "group", group: "C", pos: 1 }, { type: "group", group: "D", pos: 2 }] },
      { id: "O3", slots: [{ type: "group", group: "E", pos: 1 }, { type: "group", group: "F", pos: 2 }] },
      { id: "O4", slots: [{ type: "group", group: "G", pos: 1 }, { type: "group", group: "H", pos: 2 }] },
      { id: "O5", slots: [{ type: "group", group: "B", pos: 1 }, { type: "group", group: "A", pos: 2 }] },
      { id: "O6", slots: [{ type: "group", group: "D", pos: 1 }, { type: "group", group: "C", pos: 2 }] },
      { id: "O7", slots: [{ type: "group", group: "F", pos: 1 }, { type: "group", group: "E", pos: 2 }] },
      { id: "O8", slots: [{ type: "group", group: "H", pos: 1 }, { type: "group", group: "G", pos: 2 }] }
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

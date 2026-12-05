const STORAGE_KEY = "cb1v1cup-predictions-v2";
const KNOCKOUT_STORAGE_KEY = "cb1v1cup-knockout-v2";
const VIEWS = ["inicio", "grupos", "finales", "calculadora", "enfrentamientos", "equipos"];
const PAGE_TITLES = {
  inicio: "Inicio",
  grupos: "Grupos",
  finales: "Fases finales",
  calculadora: "Calculadora",
  enfrentamientos: "Enfrentamientos",
  equipos: "Equipos"
};

const SMALL_CAPS = {
  "ᴀ": "A", "ʙ": "B", "ᴄ": "C", "ᴅ": "D", "ᴇ": "E", "ꜰ": "F", "ɢ": "G",
  "ʜ": "H", "ɪ": "I", "ᴊ": "J", "ᴋ": "K", "ʟ": "L", "ᴍ": "M", "ɴ": "N",
  "ᴏ": "O", "ᴘ": "P", "ǫ": "Q", "ʀ": "R", "ꜱ": "S", "ᴛ": "T", "ᴜ": "U",
  "ᴠ": "V", "ᴡ": "W", "x": "X", "ʏ": "Y", "ᴢ": "Z"
};

const ALL_PLAYERS = [];
const PLAYER_BY_GROUP = {};
const PLAYER_BY_ID = {};
const FIXTURES = [];
const FIXTURES_BY_GROUP = {};
const FIXTURE_IDS = new Set();
const KO_MATCH_BY_ID = {};

function roundRobinRounds(size) {
  const slots = Array.from({ length: size }, (_, index) => index);
  if (slots.length % 2 === 1) slots.push(-1);
  const totalRounds = slots.length - 1;
  const rounds = [];

  for (let round = 0; round < totalRounds; round += 1) {
    const pairs = [];
    for (let index = 0; index < slots.length / 2; index += 1) {
      const first = slots[index];
      const second = slots[slots.length - 1 - index];
      if (first === -1 || second === -1) continue;
      pairs.push(round % 2 === 0 ? [first, second] : [second, first]);
    }
    rounds.push(pairs);
    slots.splice(1, 0, slots.pop());
  }

  return rounds;
}

GROUP_ORDER.forEach((group) => {
  PLAYER_BY_GROUP[group] = GROUPS[group].map((player, index) => {
    const enriched = { ...player, group, seed: index + 1, id: `${group}${index + 1}` };
    ALL_PLAYERS.push(enriched);
    PLAYER_BY_ID[enriched.id] = enriched;
    return enriched;
  });
  FIXTURES_BY_GROUP[group] = [];
  roundRobinRounds(GROUPS[group].length).forEach((round, roundIndex) => {
    round.forEach((pair, matchIndex) => {
      const fixture = {
        id: `${group}-${roundIndex + 1}-${matchIndex + 1}`,
        group,
        round: roundIndex + 1,
        home: PLAYER_BY_GROUP[group][pair[0]],
        away: PLAYER_BY_GROUP[group][pair[1]]
      };
      FIXTURES.push(fixture);
      FIXTURES_BY_GROUP[group].push(fixture);
      FIXTURE_IDS.add(fixture.id);
    });
  });
});

const GROUP_MATCH_TOTAL = FIXTURES.length;
const THIRD_QUALIFIERS = 10;

KO_ROUNDS.forEach((round) => {
  round.matches.forEach((match) => {
    KO_MATCH_BY_ID[match.id] = match;
  });
});

let predictions = loadPredictions();
let knockoutPicks = loadKnockoutPicks();
let activeGroup = "A";
let activeFixtureFilter = "all";
let activeTeamFilter = "all";
let pendingGroup = null;
let activeTooltipTarget = null;

function officialResult(fixture) {
  return RESULTS[fixture.id] || null;
}

function resultFor(fixture, includePredictions = true) {
  if (RESULTS[fixture.id]) return RESULTS[fixture.id];
  return includePredictions ? predictions[fixture.id] || null : null;
}

function officialMatches(group) {
  return FIXTURES_BY_GROUP[group].filter((fixture) => officialResult(fixture)).length;
}

function totalOfficialMatches() {
  return FIXTURES.filter((fixture) => officialResult(fixture)).length;
}

function completedMatches(group) {
  return FIXTURES_BY_GROUP[group].filter((fixture) => resultFor(fixture)).length;
}

function totalCompletedMatches() {
  return FIXTURES.filter((fixture) => resultFor(fixture)).length;
}

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

function esc(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));
}

function flag(code, country, extraClass = "") {
  return `<img class="flag ${extraClass}" src="assets/flags/${code}.png" alt="${esc(country)}" width="20" height="14" loading="lazy">`;
}

function initials(name) {
  const normalized = name.normalize("NFKC");
  const chars = Array.from(normalized).filter((character) => /[\p{L}\p{N}]/u.test(character));
  const letters = chars.filter((character) => /\p{L}/u.test(character));
  const source = letters.length >= 2 ? letters : chars;
  return source.slice(0, 2).map((character) => SMALL_CAPS[character] || character).join("").toUpperCase();
}

function formatDiff(value) {
  if (value > 0) return `+${value}`;
  return String(value);
}

function loadPredictions() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    const clean = {};
    if (raw && typeof raw === "object") {
      Object.entries(raw).forEach(([id, score]) => {
        if (!FIXTURE_IDS.has(id) || !score) return;
        const home = Number(score.home);
        const away = Number(score.away);
        if (Number.isInteger(home) && Number.isInteger(away) && home >= 0 && away >= 0 && home <= 99 && away <= 99) {
          clean[id] = { home, away };
        }
      });
    }
    return clean;
  } catch (error) {
    return {};
  }
}

function savePredictions() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(predictions));
  } catch (error) {
    /* el simulador sigue funcionando sin guardado */
  }
}

function loadKnockoutPicks() {
  try {
    const raw = JSON.parse(localStorage.getItem(KNOCKOUT_STORAGE_KEY) || "{}");
    const clean = {};
    if (raw && typeof raw === "object") {
      Object.entries(raw).forEach(([matchId, playerId]) => {
        if (KO_MATCH_BY_ID[matchId] && PLAYER_BY_ID[playerId]) {
          clean[matchId] = playerId;
        }
      });
    }
    return clean;
  } catch (error) {
    return {};
  }
}

function saveKnockoutPicks() {
  try {
    localStorage.setItem(KNOCKOUT_STORAGE_KEY, JSON.stringify(knockoutPicks));
  } catch (error) {
    /* la llave sigue funcionando sin guardado */
  }
}

function buildStandings(group, usePredictions = true) {
  const rows = PLAYER_BY_GROUP[group].map((player) => ({
    ...player,
    pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, dg: 0, pts: 0
  }));

  FIXTURES_BY_GROUP[group].forEach((fixture) => {
    const score = resultFor(fixture, usePredictions);
    if (!score) return;
    const home = rows.find((row) => row.id === fixture.home.id);
    const away = rows.find((row) => row.id === fixture.away.id);
    if (!home || !away) return;

    home.pj += 1;
    away.pj += 1;

    if (score.doubleWo) {
      // Doble walkover: ambos pierden, nadie suma puntos ni goles.
      home.pp += 1;
      away.pp += 1;
      return;
    }

    home.gf += score.home;
    home.gc += score.away;
    away.gf += score.away;
    away.gc += score.home;

    if (score.home > score.away) {
      home.pg += 1;
      away.pp += 1;
      home.pts += 3;
    } else if (score.home < score.away) {
      away.pg += 1;
      home.pp += 1;
      away.pts += 3;
    } else {
      home.pe += 1;
      away.pe += 1;
      home.pts += 1;
      away.pts += 1;
    }
  });

  rows.forEach((row) => { row.dg = row.gf - row.gc; });
  rows.sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.seed - b.seed);
  return rows;
}

function pointsPerGame(row) {
  return row.pj ? row.pts / row.pj : 0;
}

function getThirdRanking(getStandings) {
  const rows = GROUP_ORDER
    .map((group) => {
      const third = getStandings(group)[2];
      return third ? { ...third, group } : null;
    })
    .filter(Boolean);

  rows.sort((a, b) =>
    pointsPerGame(b) - pointsPerGame(a) ||
    b.dg - a.dg ||
    b.gf - a.gf ||
    a.group.localeCompare(b.group)
  );

  return rows;
}

function resolveThirdAssignments(getStandings) {
  const qualified = getThirdRanking(getStandings).slice(0, THIRD_QUALIFIERS);
  const slotGroups = GROUP_ORDER.slice(0, THIRD_QUALIFIERS);
  const assigned = new Array(THIRD_QUALIFIERS).fill(null);
  const used = new Set();

  function assign(index) {
    if (index === slotGroups.length) return true;
    for (let candidate = 0; candidate < qualified.length; candidate += 1) {
      if (used.has(candidate)) continue;
      if (qualified[candidate].group === slotGroups[index]) continue;
      used.add(candidate);
      assigned[index] = qualified[candidate];
      if (assign(index + 1)) return true;
      used.delete(candidate);
      assigned[index] = null;
    }
    return false;
  }

  if (!assign(0)) {
    qualified.forEach((player, index) => { assigned[index] = player; });
  }

  return assigned;
}

function tableMarkup(rows, group, compact = false) {
  return `
    <table class="group-table ${compact ? "calc-table" : ""}" aria-label="Tabla del Grupo ${group}">
      <thead>
        <tr>
          <th>#</th>
          <th class="player-head">Jugador</th>
          <th>PJ</th>
          <th>PG</th>
          <th>PE</th>
          <th>PP</th>
          <th>GF</th>
          <th>GC</th>
          <th>DG</th>
          <th class="pts-head">PTS</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map((player, index) => `
          <tr class="${index < 2 ? "is-qualified" : index === 2 ? "is-third-place" : ""}">
            <td class="pos"><span>${index + 1}</span></td>
            <td class="player-cell" title="${esc(player.name)} · ${esc(player.country)}">
              <div class="player-line">
                ${flag(player.code, player.country)}
                <span class="name">${esc(player.name)}</span>
              </div>
              ${compact ? "" : `<span class="country-sub">${esc(player.country)}</span>`}
            </td>
            <td>${player.pj}</td>
            <td>${player.pg}</td>
            <td>${player.pe}</td>
            <td>${player.pp}</td>
            <td>${player.gf}</td>
            <td>${player.gc}</td>
            <td class="dg">${formatDiff(player.dg)}</td>
            <td class="pts">${player.pts}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
  `;
}

function renderHomeGroups() {
  const container = $("#homeGroups");
  if (!container) return;
  container.innerHTML = GROUP_ORDER.map((group) => `
    <a class="group-teaser" href="#grupos" data-target-group="${group}" style="--accent:${GROUP_COLORS[group]}">
      <div class="teaser-head">
        <span class="teaser-label">Grupo</span>
        <span class="teaser-letter">${group}</span>
        <span class="teaser-count">${String(GROUPS[group].length).padStart(2, "0")} jugadores</span>
      </div>
      <ul class="teaser-list">
        ${GROUPS[group].map((player) => `<li>${flag(player.code, player.country)}<span>${esc(player.name)}</span></li>`).join("")}
      </ul>
      <span class="teaser-link">Ver tabla <span>→</span></span>
    </a>
  `).join("");
}

function renderGroups() {
  const container = $("#groupsGrid");
  if (!container) return;
  container.innerHTML = GROUP_ORDER.map((group) => {
    const rows = buildStandings(group, false);
    const played = officialMatches(group);
    return `
      <article class="group-card" id="group-${group}" style="--accent:${GROUP_COLORS[group]}">
        <header class="group-card-head">
          <span class="group-letter" style="--accent:${GROUP_COLORS[group]}">${group}</span>
          <div>
            <h3>Grupo ${group}</h3>
            <p>${GROUPS[group].length} jugadores · ${played}/${FIXTURES_BY_GROUP[group].length} jugados</p>
          </div>
          <span class="top-two">Top 2 + 3.º</span>
        </header>
        <div class="table-scroll">${tableMarkup(rows, group, false)}</div>
      </article>
    `;
  }).join("");
}

function koMatchSlots(match) {
  return match.slots || [
    { type: "winner", ref: match.from[0] },
    { type: "winner", ref: match.from[1] }
  ];
}

function resolveKoSlot(slot, getStandings, thirdAssignments = []) {
  if (slot.type === "group") {
    return getStandings(slot.group)[slot.pos - 1] || null;
  }
  if (slot.type === "third") {
    return thirdAssignments[slot.pos - 1] || null;
  }
  const playerId = knockoutPicks[slot.ref];
  return playerId ? PLAYER_BY_ID[playerId] || null : null;
}

function pruneKnockoutPicks(getStandings, thirdAssignments) {
  let changed = false;
  KO_ROUNDS.forEach((round) => {
    round.matches.forEach((match) => {
      const pickId = knockoutPicks[match.id];
      if (!pickId) return;
      const participants = koMatchSlots(match)
        .map((slot) => resolveKoSlot(slot, getStandings, thirdAssignments))
        .filter(Boolean);
      if (!participants.some((player) => player.id === pickId)) {
        delete knockoutPicks[match.id];
        changed = true;
      }
    });
  });
  return changed;
}

function renderBracket(container, { resolveGroups = false, compact = false, interactive = false } = {}) {
  if (!container) return;
  const standingsCache = {};
  const getStandings = (group) => {
    if (!standingsCache[group]) standingsCache[group] = buildStandings(group, true);
    return standingsCache[group];
  };
  const thirdAssignments = resolveThirdAssignments(getStandings);

  if (interactive && pruneKnockoutPicks(getStandings, thirdAssignments)) saveKnockoutPicks();

  const roundMarkup = KO_ROUNDS.map((round, roundIndex) => `
    <section class="bracket-round" data-round="${round.key}">
      <header class="round-head">
        <span class="round-num">${String(roundIndex + 1).padStart(2, "0")}</span>
        <h3>${round.label}</h3>
        <span class="round-meta">${round.meta}</span>
      </header>
      <div class="round-matches">
        ${round.matches.map((match) => {
          const slots = koMatchSlots(match);
          const participants = interactive
            ? slots.map((slot) => resolveKoSlot(slot, getStandings, thirdAssignments))
            : [];
          const canPick = interactive && participants.every(Boolean);
          const pickId = canPick ? knockoutPicks[match.id] || null : null;
          const status = !interactive
            ? "Partido único"
            : pickId
              ? "Ganador elegido"
              : canPick
                ? "Elige ganador"
                : "Esperando rival";
          return `
            <article class="bracket-match ${canPick ? "is-interactive" : ""} ${pickId ? "has-winner" : ""}" data-match-id="${match.id}">
              <div class="match-strip"><span>${match.id}</span><span>${status}</span></div>
              ${slots.map((slot) => bracketSlotMarkup(slot, resolveGroups, getStandings, { interactive: canPick, pickId, resolveWinners: interactive, thirdAssignments })).join("")}
            </article>
          `;
        }).join("")}
      </div>
    </section>
  `).join("");

  container.innerHTML = roundMarkup;
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", "bracket-lines");
  svg.setAttribute("aria-hidden", "true");
  container.prepend(svg);

  requestAnimationFrame(() => drawBracketLines(container));
}

function bracketTeamMarkup(player, { rank = null, group = null, interactive = false, pickId = null } = {}) {
  if (!player) {
    return `
      <div class="match-team is-empty">
        <span class="slot-label">Por definir</span>
      </div>
    `;
  }

  const accent = GROUP_COLORS[player.group];
  const badge = group || player.group;
  const isWinner = Boolean(pickId && pickId === player.id);
  const isOut = Boolean(pickId && !isWinner);

  const content = `
    ${rank != null ? `<span class="slot-rank">${rank}.º</span>` : ""}
    ${flag(player.code, player.country)}
    <span class="slot-name" title="${esc(player.name)}">${esc(player.name)}</span>
    <span class="slot-group" style="--accent:${accent}" title="Grupo ${player.group}">${badge}</span>
  `;

  if (!interactive) {
    return `<div class="match-team">${content}</div>`;
  }

  return `
    <div class="match-team is-selectable ${isWinner ? "is-winner" : ""} ${isOut ? "is-out" : ""}" role="button" tabindex="0" data-player-id="${player.id}" aria-pressed="${isWinner}" aria-label="Elegir a ${esc(player.name)} como ganador del partido">
      ${content}
      <span class="slot-pick" aria-hidden="true">${isWinner ? "✓" : ""}</span>
    </div>
  `;
}

function bracketSlotMarkup(slot, resolveGroups, getStandings, { interactive = false, pickId = null, resolveWinners = false, thirdAssignments = [] } = {}) {
  if (slot.type === "group") {
    const accent = GROUP_COLORS[slot.group];
    if (resolveGroups) {
      const player = getStandings(slot.group)[slot.pos - 1];
      return bracketTeamMarkup(player, { rank: slot.pos, group: slot.group, interactive, pickId });
    }
    return `
      <div class="match-team has-tooltip" data-group-tooltip="${slot.group}" tabindex="0" role="button" aria-label="Ver datos del Grupo ${slot.group}">
        <span class="slot-rank">${slot.pos}.º</span>
        <span class="slot-group" style="--accent:${accent}">${slot.group}</span>
        <span class="slot-label">Grupo ${slot.group}</span>
        <span class="slot-hint">?</span>
      </div>
    `;
  }

  if (slot.type === "third") {
    if (resolveGroups) {
      const player = thirdAssignments[slot.pos - 1] || null;
      return bracketTeamMarkup(player, { rank: 3, group: player ? player.group : null, interactive, pickId });
    }
    return `
      <div class="match-team has-tooltip" data-third-tooltip="${slot.pos}" tabindex="0" role="button" aria-label="Ver la tabla de mejores terceros">
        <span class="slot-rank">3.º</span>
        <span class="slot-label">Mejor tercero</span>
        <span class="slot-hint">?</span>
      </div>
    `;
  }

  if (resolveWinners) {
    const player = resolveKoSlot(slot, getStandings, thirdAssignments);
    if (player) return bracketTeamMarkup(player, { interactive, pickId });
  }

  return `
    <div class="match-team is-empty">
      <span class="slot-label">Ganador ${slot.ref}</span>
    </div>
  `;
}

function drawBracketLines(container) {
  if (!container || !container.isConnected) return;
  const view = container.closest(".view");
  if (view && !view.classList.contains("is-active")) return;

  const svg = container.querySelector(".bracket-lines");
  if (!svg) return;
  svg.innerHTML = "";

  const containerRect = container.getBoundingClientRect();
  if (!containerRect.width || !containerRect.height) return;

  KO_ROUNDS.forEach((round, roundIndex) => {
    if (roundIndex === 0) return;
    round.matches.forEach((match) => {
      const target = container.querySelector(`[data-match-id="${match.id}"]`);
      if (!target) return;
      const targetRect = target.getBoundingClientRect();
      if (!targetRect.width) return;
      const targetX = targetRect.left - containerRect.left;
      const targetY = targetRect.top + targetRect.height / 2 - containerRect.top;

      match.from.forEach((sourceId) => {
        const source = container.querySelector(`[data-match-id="${sourceId}"]`);
        if (!source) return;
        const sourceRect = source.getBoundingClientRect();
        const sourceX = sourceRect.right - containerRect.left;
        const sourceY = sourceRect.top + sourceRect.height / 2 - containerRect.top;
        const midX = sourceX + (targetX - sourceX) / 2;
        const radius = Math.min(6, Math.abs(targetY - sourceY) / 2, Math.abs(targetX - sourceX) / 2);
        const direction = targetY >= sourceY ? 1 : -1;
        let pathData;

        if (Math.abs(targetY - sourceY) < 1) {
          pathData = `M ${sourceX} ${sourceY} H ${targetX}`;
        } else {
          pathData = [
            `M ${sourceX} ${sourceY}`,
            `H ${midX - radius}`,
            `Q ${midX} ${sourceY} ${midX} ${sourceY + direction * radius}`,
            `V ${targetY - direction * radius}`,
            `Q ${midX} ${targetY} ${midX + radius} ${targetY}`,
            `H ${targetX}`
          ].join(" ");
        }

        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", pathData);
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "#c3c9bc");
        path.setAttribute("stroke-width", "1.15");
        path.setAttribute("stroke-linecap", "round");
        path.setAttribute("stroke-linejoin", "round");
        svg.appendChild(path);
      });
    });
  });
}

function renderFixtureFilters() {
  const container = $("#fixtureFilters");
  if (!container) return;
  container.innerHTML = ["all", ...GROUP_ORDER].map((group) => `
    <button class="filter-tab ${group === "all" ? "is-active" : ""}" type="button" role="tab" aria-selected="${group === "all"}" data-filter="${group}">
      ${group === "all" ? "Todos" : group}
    </button>
  `).join("");
}

function fixtureRowMarkup(fixture) {
  const result = officialResult(fixture);
  const homeWin = Boolean(result && !result.doubleWo && result.home > result.away);
  const awayWin = Boolean(result && !result.doubleWo && result.away > result.home);
  const tag = result ? (result.doubleWo ? "Doble WO" : result.wo ? "WO" : "") : "";
  const title = result
    ? result.doubleWo
      ? "Doble walkover: ningún jugador suma puntos"
      : result.wo
        ? "Victoria por walkover"
        : "Resultado final"
    : "";

  return `
    <div class="fixture-row ${result ? "is-played" : ""}">
      <span class="fixture-meta"><span>J${fixture.round}</span><strong>${result ? "Final" : "Ida"}</strong></span>
      <div class="fixture-team home ${homeWin ? "is-winner" : ""}">
        <span class="name" title="${esc(fixture.home.name)}">${esc(fixture.home.name)}</span>
        ${flag(fixture.home.code, fixture.home.country)}
      </div>
      ${result
        ? `<span class="fixture-score ${result.doubleWo ? "is-double" : ""}" title="${title}">
             <span class="score-line"><b class="${homeWin ? "is-winner" : ""}">${result.home}</b><i>–</i><b class="${awayWin ? "is-winner" : ""}">${result.away}</b></span>
             ${tag ? `<em>${tag}</em>` : ""}
           </span>`
        : `<span class="fixture-vs">VS</span>`}
      <div class="fixture-team away ${awayWin ? "is-winner" : ""}">
        ${flag(fixture.away.code, fixture.away.country)}
        <span class="name" title="${esc(fixture.away.name)}">${esc(fixture.away.name)}</span>
      </div>
    </div>
  `;
}

function renderFixtures() {
  const container = $("#fixtureGroups");
  if (!container) return;
  container.innerHTML = GROUP_ORDER.map((group) => {
    const played = officialMatches(group);
    return `
      <section class="fixture-group" data-group="${group}" style="--accent:${GROUP_COLORS[group]}">
        <header class="fixture-group-head">
          <span class="group-letter" style="--accent:${GROUP_COLORS[group]}">${group}</span>
          <div><h3>Grupo ${group}</h3><p>${played} de ${FIXTURES_BY_GROUP[group].length} resultados</p></div>
          <span class="fixture-mode">BO1</span>
        </header>
        <div class="fixture-list">
          ${FIXTURES_BY_GROUP[group].map(fixtureRowMarkup).join("")}
        </div>
      </section>
    `;
  }).join("");

  const note = $("#fixtureNote");
  if (note) note.textContent = `${totalOfficialMatches()} de ${GROUP_MATCH_TOTAL} resultados · selecciona un grupo`;
}

function renderTeamFilters() {
  const container = $("#teamFilters");
  if (!container) return;
  container.innerHTML = ["all", ...GROUP_ORDER].map((group) => `
    <button class="filter-tab ${group === "all" ? "is-active" : ""}" type="button" role="tab" aria-selected="${group === "all"}" data-filter="${group}">
      ${group === "all" ? "Todos" : group}
    </button>
  `).join("");
}

function renderTeams() {
  const container = $("#teamsGrid");
  if (!container) return;
  container.innerHTML = ALL_PLAYERS.map((player) => `
    <article class="team-card" data-group="${player.group}" style="--accent:${GROUP_COLORS[player.group]}; --ball:${GROUP_COLORS[player.group]}">
      <div class="team-top">
        <span class="team-group">Grupo <b>${player.group}</b></span>
        <span class="team-seed">#0${player.seed}</span>
      </div>
      <div class="ball-wrap"><div class="ball" aria-hidden="true">${initials(player.name)}</div></div>
      <div class="team-info">
        <h3 class="team-name">${esc(player.name)}</h3>
        <span class="team-country">${flag(player.code, player.country)} ${esc(player.country)}</span>
      </div>
    </article>
  `).join("");
}

function renderCalcTabs() {
  const container = $("#calcTabs");
  if (!container) return;
  container.innerHTML = GROUP_ORDER.map((group) => {
    const total = FIXTURES_BY_GROUP[group].length;
    const complete = completedMatches(group);
    return `
      <button class="calc-tab ${group === activeGroup ? "is-active" : ""} ${complete === total ? "is-complete" : ""}" type="button" role="tab" aria-selected="${group === activeGroup}" data-group="${group}" aria-label="Grupo ${group}, ${complete} de ${total} partidos con marcador">
        <strong>${group}</strong><span>${complete}/${total}</span>
      </button>
    `;
  }).join("");
}

function updateCalcTabProgress() {
  $$(".calc-tab", $("#calcTabs")).forEach((button) => {
    const group = button.dataset.group;
    const total = FIXTURES_BY_GROUP[group].length;
    const complete = completedMatches(group);
    button.classList.toggle("is-complete", complete === total);
    button.querySelector("span").textContent = `${complete}/${total}`;
    button.setAttribute("aria-label", `Grupo ${group}, ${complete} de ${total} partidos con marcador`);
  });
}

function renderCalcPanel() {
  const badge = $("#calcGroupBadge");
  const title = $("#calcGroupTitle");
  const matches = $("#calcMatches");
  const progress = $("#calcProgress");
  if (!badge || !title || !matches || !progress) return;

  const lockedCount = FIXTURES_BY_GROUP[activeGroup].filter((fixture) => officialResult(fixture)).length;
  badge.textContent = activeGroup;
  badge.style.setProperty("--accent", GROUP_COLORS[activeGroup]);
  title.textContent = `Grupo ${activeGroup}`;
  progress.textContent = `${completedMatches(activeGroup)} / ${FIXTURES_BY_GROUP[activeGroup].length}`;

  matches.innerHTML = `
    <div class="score-list">
      ${FIXTURES_BY_GROUP[activeGroup].map((fixture) => {
        const result = officialResult(fixture);
        const score = result || predictions[fixture.id];
        const locked = Boolean(result);
        const tag = result ? (result.doubleWo ? "D.WO" : result.wo ? "WO" : "Final") : "";
        const resultTitle = result
          ? result.doubleWo
            ? "Doble walkover: ningún jugador suma puntos"
            : result.wo
              ? "Victoria por walkover"
              : "Resultado oficial"
          : "";
        return `
          <div class="score-row ${locked ? "is-locked" : ""}" data-fixture-id="${fixture.id}">
            <span class="score-meta"><span>J${fixture.round}</span>${tag ? `<em title="${resultTitle}">${tag}</em>` : ""}</span>
            <div class="score-team home">
              <span class="name" title="${esc(fixture.home.name)}">${esc(fixture.home.name)}</span>
              ${flag(fixture.home.code, fixture.home.country)}
            </div>
            <div class="score-inputs">
              <input class="score-input" type="number" inputmode="numeric" min="0" max="99" placeholder="–" value="${score ? score.home : ""}" data-side="home" aria-label="Goles de ${esc(fixture.home.name)}" ${locked ? "disabled" : ""}>
              <span class="colon">:</span>
              <input class="score-input" type="number" inputmode="numeric" min="0" max="99" placeholder="–" value="${score ? score.away : ""}" data-side="away" aria-label="Goles de ${esc(fixture.away.name)}" ${locked ? "disabled" : ""}>
            </div>
            <div class="score-team away">
              ${flag(fixture.away.code, fixture.away.country)}
              <span class="name" title="${esc(fixture.away.name)}">${esc(fixture.away.name)}</span>
            </div>
          </div>
        `;
      }).join("")}
      <p class="score-help">${lockedCount ? `${lockedCount} ${lockedCount === 1 ? "resultado oficial cargado" : "resultados oficiales cargados"}. ` : ""}Escribe los goles de los partidos que faltan. La tabla y la llave se recalculan automáticamente.</p>
    </div>
  `;

  renderCalcStandings();
  renderThirdRanking();
}

function renderCalcStandings() {
  const container = $("#calcStandings");
  if (!container) return;
  container.innerHTML = tableMarkup(buildStandings(activeGroup, true), activeGroup, true);
}

function renderThirdRanking() {
  const container = $("#calcThirds");
  if (!container) return;

  const standingsCache = {};
  const getStandings = (group) => {
    if (!standingsCache[group]) standingsCache[group] = buildStandings(group, true);
    return standingsCache[group];
  };
  const ranking = getThirdRanking(getStandings);

  container.innerHTML = `
    <header class="third-panel-head">
      <div>
        <h2>Mejores terceros</h2>
        <p>Los 10 primeros avanzan a 16vos · orden por promedio de puntos (PTS/PJ)</p>
      </div>
      <span class="third-count">${Math.min(THIRD_QUALIFIERS, ranking.length)} / ${ranking.length}</span>
    </header>
    <div class="table-scroll">
      <table class="group-table third-table" aria-label="Tabla de mejores terceros">
        <thead>
          <tr>
            <th>#</th>
            <th class="player-head">Jugador</th>
            <th>Grupo</th>
            <th>PJ</th>
            <th>DG</th>
            <th>PTS</th>
            <th>PPJ</th>
            <th class="pts-head">Estado</th>
          </tr>
        </thead>
        <tbody>
          ${ranking.map((player, index) => `
            <tr class="${index < THIRD_QUALIFIERS ? "is-qualified" : "is-eliminated"}">
              <td class="pos"><span>${index + 1}</span></td>
              <td class="player-cell" title="${esc(player.name)} · ${esc(player.country)}">
                <div class="player-line">
                  ${flag(player.code, player.country)}
                  <span class="name">${esc(player.name)}</span>
                </div>
              </td>
              <td><span class="third-group-badge" style="--accent:${GROUP_COLORS[player.group]}">${player.group}</span></td>
              <td>${player.pj}</td>
              <td class="dg">${formatDiff(player.dg)}</td>
              <td class="pts">${player.pts}</td>
              <td>${pointsPerGame(player).toFixed(2)}</td>
              <td class="third-status">${index < THIRD_QUALIFIERS ? "Clasifica" : "Fuera"}</td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    </div>
  `;
}

function renderCalcChampion() {
  const container = $("#calcChampion");
  if (!container) return;
  const championId = knockoutPicks.F1;
  const champion = championId ? PLAYER_BY_ID[championId] : null;

  if (!champion) {
    container.hidden = true;
    container.innerHTML = "";
    return;
  }

  container.hidden = false;
  container.style.setProperty("--accent", GROUP_COLORS[champion.group]);
  container.innerHTML = `
    <span class="champ-mark">1º</span>
    <div class="champ-info">
      <span class="champ-kicker">Campeón proyectado</span>
      <strong>${esc(champion.name)}</strong>
      <span class="champ-country">${flag(champion.code, champion.country)} ${esc(champion.country)} · Grupo ${champion.group}</span>
    </div>
    <span class="champ-badge">Campeón</span>
  `;
}

function renderProjectedBracket() {
  const container = $("#calcBracket");
  const note = $("#projNote");
  if (!container) return;
  renderBracket(container, { resolveGroups: true, compact: true, interactive: true });
  renderCalcChampion();

  if (note) {
    const done = totalCompletedMatches();
    const champion = knockoutPicks.F1 ? PLAYER_BY_ID[knockoutPicks.F1] : null;
    if (champion) {
      note.textContent = `${done} de ${GROUP_MATCH_TOTAL} marcadores · campeón: ${champion.name}.`;
    } else if (done) {
      note.textContent = `${done} de ${GROUP_MATCH_TOTAL} marcadores · haz clic en un jugador para avanzarlo de ronda.`;
    } else {
      note.textContent = "Completa los grupos y haz clic en cada cruce para elegir al ganador.";
    }
  }
}

function selectCalcGroup(group) {
  if (!GROUP_ORDER.includes(group)) return;
  activeGroup = group;
  $$(".calc-tab", $("#calcTabs")).forEach((button) => {
    const selected = button.dataset.group === activeGroup;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-selected", String(selected));
  });
  renderCalcPanel();
  updateCalcTabProgress();
}

function setupFilter(containerSelector, itemSelector) {
  const container = $(containerSelector);
  if (!container) return;
  container.addEventListener("click", (event) => {
    const button = event.target.closest("[data-filter]");
    if (!button) return;
    const filter = button.dataset.filter;
    $$("[data-filter]", container).forEach((tab) => {
      const selected = tab === button;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    $$(itemSelector).forEach((item) => {
      item.classList.toggle("is-hidden", filter !== "all" && item.dataset.group !== filter);
    });
    if (containerSelector === "#fixtureFilters") activeFixtureFilter = filter;
    if (containerSelector === "#teamFilters") activeTeamFilter = filter;
  });
}

function setupRouting() {
  const route = () => {
    const raw = location.hash.replace(/^#/, "");
    const viewName = VIEWS.includes(raw) ? raw : "inicio";

    $$(".view").forEach((view) => view.classList.toggle("is-active", view.dataset.view === viewName));
    $$(".nav-link").forEach((link) => {
      const selected = link.dataset.nav === viewName;
      link.classList.toggle("is-active", selected);
      if (selected) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });

    const crumb = $("#pageCrumb");
    if (crumb) crumb.textContent = PAGE_TITLES[viewName];
    document.title = `${PAGE_TITLES[viewName]} · Chicago Bulls 1v1 Cup`;

    if (raw !== viewName) history.replaceState(null, "", `#${viewName}`);

    if (viewName === "finales") {
      window.setTimeout(() => drawBracketLines($("#finalBracket")), 60);
    }
    if (viewName === "calculadora") {
      window.setTimeout(() => {
        drawBracketLines($("#calcBracket"));
        renderCalcPanel();
      }, 60);
    }

    window.scrollTo({ top: 0, behavior: "auto" });

    if (viewName === "grupos" && pendingGroup) {
      const group = pendingGroup;
      pendingGroup = null;
      window.setTimeout(() => {
        const target = document.getElementById(`group-${group}`);
        if (!target) return;
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        target.classList.add("is-targeted");
        window.setTimeout(() => target.classList.remove("is-targeted"), 1700);
      }, 90);
    }
  };

  window.addEventListener("hashchange", route);

  document.querySelectorAll(".nav-link").forEach((link) => {
    link.addEventListener("click", () => {
      const sidebar = $("#sidebar");
      const menuToggle = $("#menuToggle");
      if (sidebar) sidebar.classList.remove("is-open");
      if (menuToggle) {
        menuToggle.setAttribute("aria-expanded", "false");
        menuToggle.setAttribute("aria-label", "Abrir menú");
      }
      if (location.hash === link.getAttribute("href")) {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  });

  document.addEventListener("click", (event) => {
    const teaser = event.target.closest("[data-target-group]");
    if (teaser) pendingGroup = teaser.dataset.targetGroup;
  });

  route();
}

function setupMenu() {
  const sidebar = $("#sidebar");
  const toggle = $("#menuToggle");
  if (!sidebar || !toggle) return;
  toggle.addEventListener("click", () => {
    const open = sidebar.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded", String(open));
    toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
  });

  const desktop = window.matchMedia("(min-width: 1081px)");
  const closeOnDesktop = (event) => {
    if (!event.matches) return;
    sidebar.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Abrir menú");
  };
  if (desktop.addEventListener) desktop.addEventListener("change", closeOnDesktop);
  else desktop.addListener(closeOnDesktop);
}

function tooltipMarkup(group) {
  const rows = buildStandings(group, false);
  return `
    <div class="tt-head">
      <span class="tt-badge" style="--accent:${GROUP_COLORS[group]}">${group}</span>
      <div><strong>Grupo ${group}</strong><small>${GROUPS[group].length} jugadores · una ida</small></div>
      <span class="tt-status">Top 2 + 3.º</span>
    </div>
    <table class="tt-table">
      <thead><tr><th>#</th><th>Jugador</th><th>PJ</th><th>DG</th><th>PTS</th></tr></thead>
      <tbody>
        ${rows.map((player, index) => `
          <tr class="${index < 2 ? "is-qualified" : index === 2 ? "is-third-place" : ""}">
            <td>${index + 1}</td>
            <td>${flag(player.code, player.country)}<span>${esc(player.name)}</span></td>
            <td>${player.pj}</td>
            <td>${formatDiff(player.dg)}</td>
            <td>${player.pts}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    <div class="tt-foot"><span>Top 2 + mejores terceros</span><span>Toca fuera para cerrar</span></div>
  `;
}

function thirdTooltipMarkup() {
  const standingsCache = {};
  const getStandings = (group) => {
    if (!standingsCache[group]) standingsCache[group] = buildStandings(group, false);
    return standingsCache[group];
  };
  const ranking = getThirdRanking(getStandings);
  return `
    <div class="tt-head">
      <span class="tt-badge tt-badge--third" style="--accent:${GROUP_COLORS.A}">3.º</span>
      <div><strong>Mejores terceros</strong><small>10 de 11 avanzan · PTS/PJ</small></div>
      <span class="tt-status">16vos</span>
    </div>
    <table class="tt-table">
      <thead><tr><th>#</th><th>Jugador</th><th>Grupo</th><th>PJ</th><th>PTS</th></tr></thead>
      <tbody>
        ${ranking.map((player, index) => `
          <tr class="${index < THIRD_QUALIFIERS ? "is-qualified" : ""}">
            <td>${index + 1}</td>
            <td>${flag(player.code, player.country)}<span>${esc(player.name)}</span></td>
            <td>${player.group}</td>
            <td>${player.pj}</td>
            <td>${player.pts}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    <div class="tt-foot"><span>Top 10 clasifican</span><span>Toca fuera para cerrar</span></div>
  `;
}

function positionTooltip(target) {
  const tooltip = $("#groupTooltip");
  if (!tooltip || !target) return;
  const rect = target.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const margin = 12;
  let left = rect.left + rect.width / 2 - tooltipRect.width / 2;
  left = Math.max(margin, Math.min(left, window.innerWidth - tooltipRect.width - margin));
  let top = rect.bottom + 9;
  if (top + tooltipRect.height > window.innerHeight - margin) {
    top = rect.top - tooltipRect.height - 9;
  }
  if (top < margin) top = margin;
  tooltip.style.transform = `translate(${left}px, ${top}px)`;
}

function showTooltip(target) {
  const tooltip = $("#groupTooltip");
  if (!tooltip || !target) return;
  const group = target.dataset.groupTooltip;
  const third = target.dataset.thirdTooltip;
  if (!group && !third) return;
  activeTooltipTarget = target;
  tooltip.innerHTML = group ? tooltipMarkup(group) : thirdTooltipMarkup();
  tooltip.classList.add("is-visible");
  tooltip.setAttribute("aria-hidden", "false");
  requestAnimationFrame(() => positionTooltip(target));
}

function hideTooltip() {
  const tooltip = $("#groupTooltip");
  activeTooltipTarget = null;
  if (!tooltip) return;
  tooltip.classList.remove("is-visible");
  tooltip.setAttribute("aria-hidden", "true");
}

function setupTooltips() {
  document.addEventListener("pointerover", (event) => {
    const target = event.target.closest("[data-group-tooltip], [data-third-tooltip]");
    if (!target) return;
    showTooltip(target);
  });

  document.addEventListener("pointerout", (event) => {
    const target = event.target.closest("[data-group-tooltip], [data-third-tooltip]");
    if (!target) return;
    if (target.contains(event.relatedTarget)) return;
    hideTooltip();
  });

  document.addEventListener("focusin", (event) => {
    const target = event.target.closest("[data-group-tooltip], [data-third-tooltip]");
    if (target) showTooltip(target);
  });

  document.addEventListener("focusout", (event) => {
    const target = event.target.closest("[data-group-tooltip], [data-third-tooltip]");
    if (target && target !== document.activeElement) hideTooltip();
  });

  document.addEventListener("click", (event) => {
    const target = event.target.closest("[data-group-tooltip], [data-third-tooltip]");
    if (target) {
      showTooltip(target);
      requestAnimationFrame(() => positionTooltip(target));
    } else if (!event.target.closest("#groupTooltip")) {
      hideTooltip();
    }
  });

  document.addEventListener("scroll", hideTooltip, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideTooltip();
  });
  window.addEventListener("resize", () => {
    if (activeTooltipTarget) positionTooltip(activeTooltipTarget);
    window.setTimeout(() => {
      drawBracketLines($("#finalBracket"));
      drawBracketLines($("#calcBracket"));
    }, 80);
  });
}

function chooseCalcWinner(team) {
  const bracket = $("#calcBracket");
  if (!bracket || !bracket.contains(team)) return;
  const match = team.closest(".bracket-match");
  if (!match) return;
  const matchId = match.dataset.matchId;
  const playerId = team.dataset.playerId;
  if (!matchId || !playerId) return;

  if (knockoutPicks[matchId] === playerId) delete knockoutPicks[matchId];
  else knockoutPicks[matchId] = playerId;

  saveKnockoutPicks();
  renderProjectedBracket();
}

function setupCalculator() {
  const tabs = $("#calcTabs");
  const matches = $("#calcMatches");
  const bracket = $("#calcBracket");
  const simulate = $("#simulateGroup");
  const clear = $("#clearPredictions");

  if (tabs) {
    tabs.addEventListener("click", (event) => {
      const tab = event.target.closest(".calc-tab");
      if (tab) selectCalcGroup(tab.dataset.group);
    });
  }

  if (bracket) {
    bracket.addEventListener("click", (event) => {
      const team = event.target.closest(".match-team[data-player-id]");
      if (team) chooseCalcWinner(team);
    });

    bracket.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const team = event.target.closest(".match-team[data-player-id]");
      if (!team) return;
      event.preventDefault();
      chooseCalcWinner(team);
    });
  }

  if (matches) {
    matches.addEventListener("input", (event) => {
      const input = event.target.closest(".score-input");
      if (!input) return;
      const row = input.closest(".score-row");
      if (!row) return;
      const id = row.dataset.fixtureId;
      if (RESULTS[id]) return;
      const homeInput = row.querySelector('[data-side="home"]');
      const awayInput = row.querySelector('[data-side="away"]');
      const homeRaw = homeInput.value.trim();
      const awayRaw = awayInput.value.trim();

      if (homeRaw === "" || awayRaw === "") {
        delete predictions[id];
      } else {
        const home = Math.min(99, Math.max(0, Number(homeRaw)));
        const away = Math.min(99, Math.max(0, Number(awayRaw)));
        if (!Number.isInteger(home) || !Number.isInteger(away)) return;
        predictions[id] = { home, away };
      }

      savePredictions();
      renderCalcStandings();
      renderThirdRanking();
      renderProjectedBracket();
      updateCalcTabProgress();
      const progress = $("#calcProgress");
      if (progress) {
        progress.textContent = `${completedMatches(activeGroup)} / ${FIXTURES_BY_GROUP[activeGroup].length}`;
      }
    });
  }

  if (simulate) {
    simulate.addEventListener("click", () => {
      FIXTURES_BY_GROUP[activeGroup].forEach((fixture) => {
        if (RESULTS[fixture.id]) return;
        predictions[fixture.id] = {
          home: Math.floor(Math.random() * 5),
          away: Math.floor(Math.random() * 5)
        };
      });
      savePredictions();
      renderCalcPanel();
      updateCalcTabProgress();
      renderProjectedBracket();
    });
  }

  if (clear) {
    clear.addEventListener("click", () => {
      predictions = {};
      knockoutPicks = {};
      savePredictions();
      saveKnockoutPicks();
      renderCalcPanel();
      updateCalcTabProgress();
      renderProjectedBracket();
      const original = clear.textContent;
      clear.textContent = "Borrado";
      window.setTimeout(() => { clear.textContent = original; }, 1200);
    });
  }
}

function init() {
  renderHomeGroups();
  renderGroups();
  renderBracket($("#finalBracket"), { resolveGroups: false });
  renderFixtureFilters();
  renderFixtures();
  renderTeamFilters();
  renderTeams();
  renderCalcTabs();
  renderCalcPanel();
  renderProjectedBracket();

  setupMenu();
  setupTooltips();
  setupFilter("#fixtureFilters", ".fixture-group");
  setupFilter("#teamFilters", ".team-card");
  setupCalculator();
  setupRouting();

  document.fonts?.ready.then(() => {
    drawBracketLines($("#finalBracket"));
    drawBracketLines($("#calcBracket"));
  });
}

document.addEventListener("DOMContentLoaded", init);

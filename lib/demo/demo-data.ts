/**
 * Demo data for running Prediops without a valid SportMonks key.
 *
 * `getDemoResponse` answers the SportMonks paths used by `lib/sportmonks.ts`
 * with responses of the same shape. Every league, team, player and bookmaker
 * is invented. Matches are generated from the date alone, so the same page
 * always shows the same data, any date has fixtures, and matches kick off, run
 * and finish in real time.
 */
import statesData from "@/data/states.json";
import typesData from "@/data/types.json";
import { getCountries, getCountryById } from "@/lib/data/countries";
import type { Country } from "@/schemas/country.schema";
import type { Fixture } from "@/schemas/fixture.schema";
import type { League } from "@/schemas/league.schema";
import type { Odd } from "@/schemas/odds.schema";
import type { Participant } from "@/schemas/participant.schema";
import type { Period } from "@/schemas/period.schema";
import type { PlayerEvent } from "@/schemas/player-events.schema";
import type { Prediction } from "@/schemas/predictions.schema";
import type { Season } from "@/schemas/season.schema";
import type { Standing } from "@/schemas/standing.schema";
import type { State } from "@/schemas/state.schema";
import type { Type } from "@/schemas/type.schema";
import type { ValueBet } from "@/schemas/valuebet.schema";

type Params = Record<string, unknown>;
type DemoTeam = Participant & { leagueIndex: number; strength: number };

const DAY_MS = 86_400_000;
const MINUTE_MS = 60_000;
const TEAMS_PER_LEAGUE = 10;
const MATCHES_PER_ROUND = TEAMS_PER_LEAGUE / 2;
const ROUNDS_PER_SEASON = (TEAMS_PER_LEAGUE - 1) * 2;
/** Each round is split over two days: three matches, then two. */
const DAYS_PER_ROUND = 2;
const MATCHES_ON_FIRST_DAY = 3;
const SEASON_DAYS = ROUNDS_PER_SEASON * DAYS_PER_ROUND;

const LEAGUE_ID_BASE = 9000;
const SEASON_ID_BASE = 70000;
const TEAM_ID_BASE = 90000;
/** Fixture id = day number * 1000 + league index * 10 + match index. */
const FIXTURE_DAY_FACTOR = 1000;
const MAX_RANGE_DAYS = 100;

/** Elapsed minutes since kick-off at which each phase starts. */
const HALF_TIME_AT = 46;
const SECOND_HALF_AT = 61;
const FULL_TIME_AT = 108;

/**
 * Country id and first kick-off in minutes after midnight UTC. The times
 * follow each country's own afternoon or evening and together cover the whole
 * day, so there is always a match in play.
 */
const LEAGUES: ReadonlyArray<{ countryId: number; kickOff: number }> = [
  { countryId: 353, kickOff: 0 }, // Colombia
  { countryId: 458, kickOff: 105 }, // Mexico
  { countryId: 3483, kickOff: 205 }, // United States
  { countryId: 2817, kickOff: 310 }, // New Zealand
  { countryId: 98, kickOff: 415 }, // Australia
  { countryId: 479, kickOff: 520 }, // Japan
  { countryId: 712, kickOff: 625 }, // South Korea
  { countryId: 49477, kickOff: 725 }, // Thailand
  { countryId: 153732, kickOff: 825 }, // India
  { countryId: 716, kickOff: 900 }, // Nigeria
  { countryId: 468, kickOff: 960 }, // Ghana
  { countryId: 1179, kickOff: 990 }, // Kenya
  { countryId: 11, kickOff: 1050 }, // Germany
  { countryId: 251, kickOff: 1110 }, // Italy
  { countryId: 462, kickOff: 1140 }, // England
  { countryId: 32, kickOff: 1200 }, // Spain
  { countryId: 5, kickOff: 1290 }, // Brazil
  { countryId: 44, kickOff: 1350 }, // Argentina
];

const NAME_STARTS = [
  "Amber", "Birch", "Cedar", "Drift", "Ember", "Falcon",
  "Glimmer", "Heron", "Indigo", "Juniper", "Kestrel", "Lantern",
  "Marble", "Nimbus", "Otter", "Pepper", "Quill", "Raven",
];
const NAME_ENDS = [
  "ford United", "vale City", "mere Rovers", "haven FC", "ridge Athletic",
  "wick Town", "brook Rangers", "stone Wanderers", "gate Albion", "field Stars",
];
const CREST_COLOURS = [
  "b91c1c", "1d4ed8", "15803d", "c2410c", "6d28d9",
  "0e7490", "a16207", "be185d", "334155", "4d7c0f",
];

const BOOKMAKERS = ["Demo Bookmaker A", "Demo Bookmaker B", "Demo Bookmaker C"];

const states = new Map(
  (statesData as { data: State[] }).data.map((state) => [state.id, state])
);
const PREDICTION_TYPES = {
  valueBet: 33,
  bothTeamsToScore: 231,
  halfTimeFullTime: 232,
  firstHalfWinner: 233,
  over15: 234,
  over25: 235,
  over35: 236,
  fullTimeResult: 237,
  scoreFirst: 238,
  doubleChance: 239,
  correctScore: 240,
} as const;
const types = new Map(
  (typesData as { data: Type[] }).data.map((type) => [type.id, type])
);

/** Repeatable random numbers in [0, 1) for a seed (mulberry32). */
function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function round(value: number, digits: number): number {
  return Number(value.toFixed(digits));
}

function toDateTime(timeMs: number): string {
  return new Date(timeMs).toISOString().slice(0, 19).replace("T", " ");
}

function parseDay(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const timeMs = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(timeMs) ? null : Math.floor(timeMs / DAY_MS);
}

function currentDay(): number {
  return Math.floor(Date.now() / DAY_MS);
}

/** A simple shield with the team's letters, so no real crest is used. */
function createCrest(letters: string, colour: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">` +
    `<path fill="#${colour}" d="M6 5h36v20c0 10-8 15-18 19C14 40 6 35 6 25z"/>` +
    `<text x="24" y="28" fill="#fff" font-family="sans-serif" font-size="14" font-weight="700" text-anchor="middle">${letters}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// ---------------------------------------------------------------------------
// Leagues and teams
// ---------------------------------------------------------------------------

function buildSeason(index: number): Season {
  return {
    id: SEASON_ID_BASE + index,
    sport_id: 1,
    league_id: LEAGUE_ID_BASE + index,
    name: "Demo season",
    finished: false,
    pending: false,
    is_current: true,
  };
}

type DemoLeague = League & { currentSeason: Season };

const leagues: DemoLeague[] = LEAGUES.map(({ countryId }, index) => {
  const country = getCountryById(countryId) as Country;
  const season = buildSeason(index);
  return {
    id: LEAGUE_ID_BASE + index,
    sport_id: 1,
    country_id: countryId,
    name: `${country.name} Demo League`,
    active: true,
    short_code: `${country.iso3 ?? "XXX"} DL`,
    image_path: createCrest("DL", CREST_COLOURS[index % CREST_COLOURS.length]),
    type: "league",
    sub_type: "domestic",
    category: 1,
    has_jerseys: false,
    country,
    currentseason: season,
    currentSeason: season,
  };
});

/** Leagues for the sidebar's "Top Leagues" list, which names real ones. */
export function getDemoTopLeagues() {
  const countryIds = [462, 32, 251, 11, 5, 44, 716, 468];
  return countryIds.map((countryId) => {
    const league = leagues.find((item) => item.country_id === countryId)!;
    return {
      id: league.id,
      name: league.name!,
      country: league.country!.name!,
      short_code: "DEMO",
      countryId,
    };
  });
}

const teams: DemoTeam[] = LEAGUES.flatMap(({ countryId }, leagueIndex) =>
  Array.from({ length: TEAMS_PER_LEAGUE }, (_, teamIndex) => {
    const id = TEAM_ID_BASE + leagueIndex * TEAMS_PER_LEAGUE + teamIndex;
    const start = NAME_STARTS[(leagueIndex + teamIndex * 5) % NAME_STARTS.length];
    const end = NAME_ENDS[teamIndex];
    const shortCode = `${start[0]}${end[0]}${end.split(" ")[1][0]}`.toUpperCase();
    const random = createRandom(id);
    return {
      id,
      sport_id: 1,
      country_id: countryId,
      venue_id: id,
      gender: "male",
      name: `${start}${end}`,
      short_code: shortCode,
      image_path: createCrest(
        shortCode,
        CREST_COLOURS[(leagueIndex + teamIndex) % CREST_COLOURS.length]
      ),
      founded: 1900 + Math.floor(random() * 100),
      type: "domestic",
      placeholder: false,
      leagueIndex,
      strength: 0.7 + random() * 0.6,
    };
  })
);

function toParticipant(team: DemoTeam): Participant {
  const { leagueIndex, strength, ...participant } = team;
  void leagueIndex;
  void strength;
  return participant;
}

function findTeam(id: number): DemoTeam | undefined {
  return teams[id - TEAM_ID_BASE];
}

// ---------------------------------------------------------------------------
// Matches
// ---------------------------------------------------------------------------

type Goal = { minute: number; side: "home" | "away"; shirt: number };
type Match = {
  id: number;
  leagueIndex: number;
  roundNumber: number;
  startMs: number;
  home: DemoTeam;
  away: DemoTeam;
  homeRate: number;
  awayRate: number;
  goals: Goal[];
  cards: Goal[];
};

/**
 * Leagues start their rounds on alternate days. That keeps every day at 45
 * matches, within the 50 per page that several pages load.
 */
function getLeagueDay(day: number, leagueIndex: number): number {
  return day + leagueIndex;
}

/** Home and away team positions for a match, using a double round robin. */
function getPairing(roundIndex: number, matchIndex: number): [number, number] {
  const rotating = TEAMS_PER_LEAGUE - 1;
  const leg = roundIndex % rotating;
  const first =
    matchIndex === 0 ? rotating : (leg + matchIndex) % rotating;
  const second = (leg - matchIndex + rotating) % rotating;
  const swap = (leg + matchIndex) % 2 === 1;
  const secondHalf = roundIndex >= rotating;
  return swap !== secondHalf ? [second, first] : [first, second];
}

function buildMatch(
  day: number,
  leagueIndex: number,
  matchIndex: number
): Match {
  const id = day * FIXTURE_DAY_FACTOR + leagueIndex * 10 + matchIndex;
  const totalRounds = Math.floor(getLeagueDay(day, leagueIndex) / DAYS_PER_ROUND);
  const roundIndex =
    ((totalRounds % ROUNDS_PER_SEASON) + ROUNDS_PER_SEASON) % ROUNDS_PER_SEASON;
  const [homeIndex, awayIndex] = getPairing(roundIndex, matchIndex);
  const home = teams[leagueIndex * TEAMS_PER_LEAGUE + homeIndex];
  const away = teams[leagueIndex * TEAMS_PER_LEAGUE + awayIndex];
  const homeRate = (1.5 * home.strength) / away.strength;
  const awayRate = (1.15 * away.strength) / home.strength;

  const random = createRandom(id);
  const goals: Goal[] = [];
  const cards: Goal[] = [];
  for (let minute = 1; minute <= 90; minute++) {
    const shirt = 2 + Math.floor(random() * 10);
    const side = random() < 0.5 ? "home" : "away";
    if (random() < homeRate / 90) goals.push({ minute, side: "home", shirt });
    else if (random() < awayRate / 90) goals.push({ minute, side: "away", shirt });
    else if (random() < 0.035) cards.push({ minute, side, shirt });
  }

  const slot = matchIndex % MATCHES_ON_FIRST_DAY;
  return {
    id,
    leagueIndex,
    roundNumber: roundIndex + 1,
    startMs:
      day * DAY_MS + (LEAGUES[leagueIndex].kickOff + slot * 30) * MINUTE_MS,
    home,
    away,
    homeRate,
    awayRate,
    goals,
    cards,
  };
}

function isPlayedOn(day: number, leagueIndex: number, matchIndex: number): boolean {
  const firstDayOfRound = getLeagueDay(day, leagueIndex) % DAYS_PER_ROUND === 0;
  return firstDayOfRound === matchIndex < MATCHES_ON_FIRST_DAY;
}

function getMatches(day: number, leagueIndex?: number): Match[] {
  const indexes =
    leagueIndex === undefined ? LEAGUES.map((_, index) => index) : [leagueIndex];
  return indexes.flatMap((index) =>
    Array.from({ length: MATCHES_PER_ROUND }, (_, matchIndex) => matchIndex)
      .filter((matchIndex) => isPlayedOn(day, index, matchIndex))
      .map((matchIndex) => buildMatch(day, index, matchIndex))
  );
}

function findMatch(fixtureId: number): Match | null {
  if (!Number.isSafeInteger(fixtureId) || fixtureId < 0) return null;
  const day = Math.floor(fixtureId / FIXTURE_DAY_FACTOR);
  // Dates run to the year 9999, the last one the date picker can express.
  if (day > 2_932_896) return null;
  const rest = fixtureId % FIXTURE_DAY_FACTOR;
  const leagueIndex = Math.floor(rest / 10);
  const matchIndex = rest % 10;
  if (leagueIndex >= LEAGUES.length || matchIndex >= MATCHES_PER_ROUND) {
    return null;
  }
  return isPlayedOn(day, leagueIndex, matchIndex)
    ? buildMatch(day, leagueIndex, matchIndex)
    : null;
}

type Progress = { stateId: number; minute: number };

function getProgress(match: Match): Progress {
  const elapsed = Math.floor((Date.now() - match.startMs) / MINUTE_MS);
  if (elapsed < 0) return { stateId: 1, minute: 0 };
  if (elapsed < HALF_TIME_AT) return { stateId: 2, minute: Math.min(elapsed, 45) };
  if (elapsed < SECOND_HALF_AT) return { stateId: 3, minute: 45 };
  if (elapsed < FULL_TIME_AT) {
    return { stateId: 22, minute: Math.min(45 + elapsed - SECOND_HALF_AT, 90) };
  }
  return { stateId: 5, minute: 90 };
}

function isLive(match: Match): boolean {
  return [2, 3, 22].includes(getProgress(match).stateId);
}

function countGoals(match: Match, side: "home" | "away", minute: number): number {
  return match.goals.filter((g) => g.side === side && g.minute <= minute).length;
}

// ---------------------------------------------------------------------------
// Predictions, odds and value bets, worked out from the teams' scoring rates
// ---------------------------------------------------------------------------

const MAX_GOALS = 8;

/** Chance of each score, as [home goals][away goals], for two scoring rates. */
function getScoreGrid(homeRate: number, awayRate: number): number[][] {
  const chances = (rate: number) => {
    const list = [Math.exp(-rate)];
    for (let goals = 1; goals <= MAX_GOALS; goals++) {
      list.push((list[goals - 1] * rate) / goals);
    }
    return list;
  };
  const away = chances(awayRate);
  return chances(homeRate).map((h) => away.map((a) => h * a));
}

function sumGrid(
  grid: number[][],
  matches: (home: number, away: number) => boolean
): number {
  let total = 0;
  grid.forEach((row, home) =>
    row.forEach((chance, away) => {
      if (matches(home, away)) total += chance;
    })
  );
  return total;
}

function getResultChances(grid: number[][]) {
  return {
    home: sumGrid(grid, (h, a) => h > a),
    draw: sumGrid(grid, (h, a) => h === a),
    away: sumGrid(grid, (h, a) => h < a),
  };
}

function toPercentages(chances: Record<string, number>): Record<string, number> {
  return Object.fromEntries(
    Object.entries(chances).map(([key, value]) => [key, round(value * 100, 2)])
  );
}

function getHalfTimeFullTimeChances(match: Match): Record<string, number> {
  const firstHalf = getScoreGrid(match.homeRate / 2, match.awayRate / 2);
  const result = (margin: number) =>
    margin > 0 ? "home" : margin < 0 ? "away" : "draw";
  const chances: Record<string, number> = {};
  for (const half of ["home", "draw", "away"]) {
    for (const full of ["home", "draw", "away"]) chances[`${half}_${full}`] = 0;
  }
  // Both halves have the same scoring rates, so one grid serves for each.
  firstHalf.forEach((row, h1) =>
    row.forEach((first, a1) =>
      firstHalf.forEach((secondRow, h2) =>
        secondRow.forEach((second, a2) => {
          chances[`${result(h1 - a1)}_${result(h1 + h2 - a1 - a2)}`] +=
            first * second;
        })
      )
    )
  );
  return chances;
}

function getCorrectScoreChances(grid: number[][]): Record<string, number> {
  const chances: Record<string, number> = { Other_1: 0, Other_X: 0, Other_2: 0 };
  grid.forEach((row, home) =>
    row.forEach((chance, away) => {
      if (home <= 3 && away <= 3) chances[`${home}-${away}`] = chance;
      else if (home > away) chances.Other_1 += chance;
      else if (home < away) chances.Other_2 += chance;
      else chances.Other_X += chance;
    })
  );
  return chances;
}

function buildPredictions(match: Match): Prediction[] {
  const grid = getScoreGrid(match.homeRate, match.awayRate);
  const firstHalf = getScoreGrid(match.homeRate / 2, match.awayRate / 2);
  const result = getResultChances(grid);
  const totalRate = match.homeRate + match.awayRate;
  const noGoal = Math.exp(-totalRate);
  const yesNo = (yes: number) => toPercentages({ yes, no: 1 - yes });
  const over = (goals: number) => yesNo(1 - sumGrid(grid, (h, a) => h + a <= goals));

  const values: Array<[number, unknown]> = [
    [PREDICTION_TYPES.fullTimeResult, toPercentages(result)],
    [
      PREDICTION_TYPES.bothTeamsToScore,
      yesNo((1 - Math.exp(-match.homeRate)) * (1 - Math.exp(-match.awayRate))),
    ],
    [PREDICTION_TYPES.over15, over(1)],
    [PREDICTION_TYPES.over25, over(2)],
    [PREDICTION_TYPES.over35, over(3)],
    [
      PREDICTION_TYPES.doubleChance,
      toPercentages({
        draw_home: result.draw + result.home,
        home_away: result.home + result.away,
        draw_away: result.draw + result.away,
      }),
    ],
    [PREDICTION_TYPES.firstHalfWinner, toPercentages(getResultChances(firstHalf))],
    [
      PREDICTION_TYPES.scoreFirst,
      toPercentages({
        home: (match.homeRate / totalRate) * (1 - noGoal),
        draw: noGoal,
        away: (match.awayRate / totalRate) * (1 - noGoal),
      }),
    ],
    [
      PREDICTION_TYPES.halfTimeFullTime,
      toPercentages(getHalfTimeFullTimeChances(match)),
    ],
    [
      PREDICTION_TYPES.correctScore,
      { scores: toPercentages(getCorrectScoreChances(grid)) },
    ],
  ];

  return values.map(([typeId, predictions], index) => ({
    id: match.id * 100 + index,
    fixture_id: match.id,
    predictions,
    type_id: typeId,
    type: types.get(typeId) ?? null,
  }));
}

function buildOdds(match: Match): Odd[] {
  const grid = getScoreGrid(match.homeRate, match.awayRate);
  const result = getResultChances(grid);
  const over25 = 1 - sumGrid(grid, (h, a) => h + a <= 2);
  const bothScore =
    (1 - Math.exp(-match.homeRate)) * (1 - Math.exp(-match.awayRate));
  const markets: Array<{ id: number; name: string; outcomes: Record<string, number> }> = [
    {
      id: 1,
      name: "Fulltime Result",
      outcomes: { Home: result.home, Draw: result.draw, Away: result.away },
    },
    {
      id: 80,
      name: "Goals Over/Under 2.5",
      outcomes: { Over: over25, Under: 1 - over25 },
    },
    {
      id: 14,
      name: "Both Teams To Score",
      outcomes: { Yes: bothScore, No: 1 - bothScore },
    },
  ];
  const random = createRandom(match.id + 7);
  const lastUpdate = toDateTime(Math.min(Date.now(), match.startMs));

  return markets.flatMap((market) =>
    BOOKMAKERS.flatMap((bookmaker, bookmakerIndex) =>
      Object.entries(market.outcomes).map(([label, chance], outcomeIndex) => {
        // Prices sit 2% to 10% below the fair price, as a bookmaker's would.
        const price = Math.max(1.01, (0.9 + random() * 0.08) / chance);
        return {
          id: match.id * 1000 + market.id * 9 + bookmakerIndex * 3 + outcomeIndex,
          fixture_id: match.id,
          market_id: market.id,
          bookmaker_id: bookmakerIndex + 1,
          label,
          name: label,
          value: price.toFixed(2),
          probability: `${((1 / price) * 100).toFixed(2)}%`,
          dp3: price.toFixed(3),
          last_update: lastUpdate,
          market: { id: market.id, name: market.name },
          bookmaker: { id: bookmakerIndex + 1, name: bookmaker },
        };
      })
    )
  );
}

function buildValueBets(match: Match): ValueBet[] {
  const random = createRandom(match.id + 13);
  // About one match in four has a value bet.
  if (random() > 0.25) return [];
  const chances = getResultChances(getScoreGrid(match.homeRate, match.awayRate));
  const picks: Array<[string, number]> = [
    ["1", chances.home],
    ["X", chances.draw],
    ["2", chances.away],
  ];
  const [bet, chance] = picks[Math.floor(random() * picks.length)];
  const fairOdd = 1 / chance;
  return [
    {
      id: match.id,
      fixture_id: match.id,
      type_id: PREDICTION_TYPES.valueBet,
      predictions: {
        bet,
        bookmaker: BOOKMAKERS[Math.floor(random() * BOOKMAKERS.length)],
        odd: round(fairOdd * (1.03 + random() * 0.12), 2),
        is_value: true,
        stake: round(0.5 + random() * 2.5, 2),
        fair_odd: round(fairOdd, 2),
      },
    },
  ];
}

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

function buildPeriods(match: Match, progress: Progress): Period[] {
  if (progress.stateId === 1) return [];
  const start = Math.floor(match.startMs / 1000);
  const firstHalf: Period = {
    id: match.id * 10 + 1,
    fixture_id: match.id,
    type_id: 1,
    started: start,
    ended: progress.stateId === 2 ? null : start + HALF_TIME_AT * 60,
    counts_from: 0,
    ticking: progress.stateId === 2,
    sort_order: 1,
    description: "1st-half",
    period_length: 45,
    minutes: Math.min(progress.minute, 45),
    type: types.get(1) ?? null,
  };
  if (progress.stateId === 2 || progress.stateId === 3) return [firstHalf];
  return [
    firstHalf,
    {
      id: match.id * 10 + 2,
      fixture_id: match.id,
      type_id: 2,
      started: start + SECOND_HALF_AT * 60,
      ended: progress.stateId === 22 ? null : start + FULL_TIME_AT * 60,
      counts_from: 45,
      ticking: progress.stateId === 22,
      sort_order: 2,
      description: "2nd-half",
      period_length: 45,
      minutes: progress.minute,
      type: types.get(2) ?? null,
    },
  ];
}

function buildEvents(
  match: Match,
  progress: Progress,
  periods: Period[]
): PlayerEvent[] {
  const toEvent = (entry: Goal, typeId: number, index: number): PlayerEvent => {
    const team = entry.side === "home" ? match.home : match.away;
    const period = periods[entry.minute <= 45 ? 0 : 1] ?? null;
    return {
      id: match.id * 1000 + typeId * 10 + index,
      fixture_id: match.id,
      period_id: period?.id ?? null,
      participant_id: team.id,
      type_id: typeId,
      player_id: team.id * 100 + entry.shirt,
      player_name: getPlayerName(entry.shirt),
      player: { id: team.id * 100 + entry.shirt, name: getPlayerName(entry.shirt) },
      result:
        typeId === 14
          ? `${countGoals(match, "home", entry.minute)}-${countGoals(match, "away", entry.minute)}`
          : null,
      minute: entry.minute,
      extra_minute: null,
      type: types.get(typeId) ?? null,
      period,
    };
  };
  return [
    ...match.goals.map((goal, index) => toEvent(goal, 14, index)),
    ...match.cards.map((card, index) => toEvent(card, 19, index)),
  ]
    .filter((event) => progress.stateId !== 1 && event.minute! <= progress.minute)
    .sort((a, b) => a.minute! - b.minute!);
}

function buildScores(match: Match, progress: Progress): Fixture["scores"] {
  if (progress.stateId === 1) return [];
  const entries: Array<[string, number]> = [["CURRENT", progress.minute]];
  if (progress.stateId !== 2) entries.push(["HT", 45]);
  if (progress.stateId === 5) entries.push(["FT", 90]);
  return entries.flatMap(([description, minute], entryIndex) =>
    (["home", "away"] as const).map((side, sideIndex) => ({
      id: match.id * 10 + entryIndex * 2 + sideIndex,
      fixture_id: match.id,
      participant_id: match[side].id,
      score: { goals: countGoals(match, side, minute), participant: side },
      description,
    }))
  );
}

/** Full fixture, or a short one without predictions and events. */
function buildFixture(match: Match, detailed = true): Fixture {
  const league = leagues[match.leagueIndex];
  const progress = getProgress(match);
  const finished = progress.stateId === 5;
  const homeGoals = countGoals(match, "home", 90);
  const awayGoals = countGoals(match, "away", 90);
  const seasonId = SEASON_ID_BASE + match.leagueIndex;
  const stage = {
    id: seasonId,
    sport_id: 1,
    league_id: league.id,
    season_id: seasonId,
    name: "Regular Season",
  };

  const fixture: Fixture = {
    id: match.id,
    sport_id: 1,
    league_id: league.id,
    season_id: seasonId,
    stage_id: stage.id,
    round_id: seasonId * 100 + match.roundNumber,
    state_id: progress.stateId,
    venue_id: match.home.venue_id,
    name: `${match.home.name} vs ${match.away.name}`,
    starting_at: toDateTime(match.startMs),
    starting_at_timestamp: Math.floor(match.startMs / 1000),
    result_info: finished
      ? homeGoals === awayGoals
        ? "Game ended in draw."
        : `${(homeGoals > awayGoals ? match.home : match.away).name} won after full-time.`
      : null,
    leg: "1/1",
    length: 90,
    placeholder: false,
    has_odds: true,
    league,
    state: states.get(progress.stateId) ?? null,
    participants: (["home", "away"] as const).map((side) => ({
      ...toParticipant(match[side]),
      meta: {
        location: side,
        winner: finished
          ? side === "home"
            ? homeGoals > awayGoals
            : awayGoals > homeGoals
          : null,
        position: null,
      },
    })),
    scores: buildScores(match, progress),
  };
  if (!detailed) return fixture;

  const periods = buildPeriods(match, progress);
  return {
    ...fixture,
    season: buildSeason(match.leagueIndex),
    stage,
    round: {
      id: seasonId * 100 + match.roundNumber,
      sport_id: 1,
      league_id: league.id,
      season_id: seasonId,
      stage_id: stage.id,
      name: String(match.roundNumber),
      stage,
    },
    predictions: buildPredictions(match),
    periods,
    events: buildEvents(match, progress, periods),
  };
}

function getMatchesBetween(from: string, to: string, leagueIndex?: number): Match[] {
  const first = parseDay(from);
  const last = parseDay(to);
  if (first === null || last === null || last < first) return [];
  const length = Math.min(last - first + 1, MAX_RANGE_DAYS);
  return Array.from({ length }, (_, offset) => first + offset).flatMap((day) =>
    getMatches(day, leagueIndex)
  );
}

function getLiveMatches(): Match[] {
  const today = currentDay();
  return [...getMatches(today - 1), ...getMatches(today)].filter(isLive);
}

function involves(match: Match, teamId: number): boolean {
  return match.home.id === teamId || match.away.id === teamId;
}

// ---------------------------------------------------------------------------
// Standings
// ---------------------------------------------------------------------------

const STANDING_DETAILS: ReadonlyArray<[number, "played" | "won" | "drawn" | "lost" | "scored" | "conceded" | "difference" | "points"]> = [
  [129, "played"],
  [130, "won"],
  [131, "drawn"],
  [132, "lost"],
  [133, "scored"],
  [134, "conceded"],
  [179, "difference"],
  [187, "points"],
];

/** League table from the results of the last full season's worth of days. */
function buildStandings(leagueIndex: number): Standing[] {
  const league = leagues[leagueIndex];
  const seasonId = SEASON_ID_BASE + leagueIndex;
  const today = currentDay();
  const rows = new Map(
    teams
      .filter((team) => team.leagueIndex === leagueIndex)
      .map((team) => [
        team.id,
        {
          team,
          played: 0, won: 0, drawn: 0, lost: 0,
          scored: 0, conceded: 0, difference: 0, points: 0,
          form: "",
        },
      ])
  );

  for (let day = today - SEASON_DAYS + 1; day <= today; day++) {
    for (const match of getMatches(day, leagueIndex)) {
      if (getProgress(match).stateId !== 5) continue;
      const homeGoals = countGoals(match, "home", 90);
      const awayGoals = countGoals(match, "away", 90);
      const results = [
        [match.home.id, homeGoals, awayGoals],
        [match.away.id, awayGoals, homeGoals],
      ];
      for (const [teamId, scored, conceded] of results) {
        const row = rows.get(teamId)!;
        const outcome = scored > conceded ? "W" : scored < conceded ? "L" : "D";
        row.played += 1;
        row.scored += scored;
        row.conceded += conceded;
        row.difference += scored - conceded;
        if (outcome === "W") row.won += 1;
        else if (outcome === "D") row.drawn += 1;
        else row.lost += 1;
        row.points += outcome === "W" ? 3 : outcome === "D" ? 1 : 0;
        row.form = (row.form + outcome).slice(-5);
      }
    }
  }

  return [...rows.values()]
    .sort(
      (a, b) =>
        b.points - a.points || b.difference - a.difference || b.scored - a.scored
    )
    .map((row, index) => ({
      id: row.team.id * 10,
      participant_id: row.team.id,
      sport_id: 1,
      league_id: league.id,
      season_id: seasonId,
      stage_id: seasonId,
      position: index + 1,
      points: row.points,
      games_played: row.played,
      wins: row.won,
      draws: row.drawn,
      losses: row.lost,
      goals_for: row.scored,
      goals_against: row.conceded,
      goal_difference: row.difference,
      form: row.form,
      participant: toParticipant(row.team),
      league,
      details: STANDING_DETAILS.map(([typeId, key]) => ({
        id: row.team.id * 1000 + typeId,
        standing_id: row.team.id * 10,
        type_id: typeId,
        value: row[key],
        type: types.get(typeId) ?? null,
      })),
    }));
}

// ---------------------------------------------------------------------------
// Team pages
// ---------------------------------------------------------------------------

const SQUAD_POSITIONS = [
  24, 25, 25, 25, 25, 26, 26, 26, 26, 27, 27, // first eleven
  24, 25, 25, 26, 26, 27, 27,
];

function getPlayerName(shirt: number): string {
  return `Demo Player ${shirt}`;
}

function buildTeamDetails(team: DemoTeam) {
  const today = currentDay();
  const season = buildSeason(team.leagueIndex);
  const nearby = Array.from({ length: 29 }, (_, index) => today - 14 + index)
    .flatMap((day) => getMatches(day, team.leagueIndex))
    .filter((match) => involves(match, team.id));
  const played = nearby.filter((match) => getProgress(match).stateId === 5);
  const ahead = nearby.filter((match) => getProgress(match).stateId === 1);

  return {
    ...toParticipant(team),
    last_played_at: played.length
      ? toDateTime(played[played.length - 1].startMs)
      : null,
    country: getCountryById(team.country_id!),
    coaches: [],
    rivals: [],
    players: SQUAD_POSITIONS.map((positionId, index) => {
      const shirt = index + 1;
      const id = team.id * 100 + shirt;
      return {
        id,
        transfer_id: null,
        player_id: id,
        team_id: team.id,
        position_id: positionId,
        detailed_position_id: null,
        start: null,
        end: null,
        captain: shirt === 6,
        jersey_number: shirt,
        player: {
          id,
          sport_id: 1,
          country_id: team.country_id,
          nationality_id: team.country_id,
          city_id: null,
          position_id: positionId,
          detailed_position_id: null,
          type_id: positionId,
          common_name: getPlayerName(shirt),
          firstname: null,
          lastname: null,
          name: getPlayerName(shirt),
          display_name: getPlayerName(shirt),
          image_path: null,
          height: null,
          weight: null,
          date_of_birth: null,
          gender: null,
        },
      };
    }),
    latest: played.slice(-5).reverse().map((match) => buildFixture(match, false)),
    upcoming: ahead.slice(0, 5).map((match) => buildFixture(match, false)),
    seasons: [season],
    activeSeasons: [season],
    sidelined: [],
    sidelinedHistory: [],
    trophies: [],
    socials: [],
    rankings: [],
  };
}

// ---------------------------------------------------------------------------
// Request handling
// ---------------------------------------------------------------------------

/** Reads one id list from a SportMonks filter such as "fixtureLeagues:1,2". */
function getFilterIds(params: Params, name: string): number[] | null {
  const part = String(params.filters ?? "")
    .split(";")
    .find((entry) => entry.startsWith(`${name}:`));
  return part ? part.slice(name.length + 1).split(",").map(Number) : null;
}

function toPage(items: unknown[], params: Params) {
  const perPage = Math.min(Math.max(Number(params.per_page) || 25, 1), 1000);
  const page = Math.max(Math.floor(Number(params.page)) || 1, 1);
  const start = (page - 1) * perPage;
  const data = items.slice(start, start + perPage);
  return {
    data,
    pagination: {
      count: data.length,
      per_page: perPage,
      current_page: page,
      next_page: null,
      has_more: start + perPage < items.length,
    },
    timezone: "UTC",
  };
}

function toFixturePage(matches: Match[], params: Params) {
  const leagueIds = getFilterIds(params, "fixtureLeagues");
  const chosen = matches
    .filter(
      (match) =>
        !leagueIds || leagueIds.includes(LEAGUE_ID_BASE + match.leagueIndex)
    )
    .sort((a, b) => a.startMs - b.startMs);
  if (params.order === "desc") chosen.reverse();
  // Only the requested page is built in full.
  const page = toPage(chosen, params);
  return {
    ...page,
    data: (page.data as Match[]).map((match) => buildFixture(match)),
  };
}

function toSingle(item: unknown) {
  return { data: item ?? null };
}

function matchesName(name: string | null | undefined, query: string): boolean {
  return (name ?? "").toLowerCase().includes(query.toLowerCase());
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function getFixturesResponse(parts: string[], params: Params) {
  const [action, first = "", second = "", third] = parts;
  const today = currentDay();
  switch (action) {
    case undefined:
      return toFixturePage(getMatches(today), params);
    case "date": {
      const day = parseDay(first);
      return toFixturePage(day === null ? [] : getMatches(day), params);
    }
    case "between": {
      if (third) {
        const team = findTeam(Number(third));
        const matches = team
          ? getMatchesBetween(first, second, team.leagueIndex)
          : [];
        return toFixturePage(
          matches.filter((match) => involves(match, Number(third))),
          params
        );
      }
      const leagueIds = getFilterIds(params, "fixtureLeagues");
      const leagueIndex =
        leagueIds?.length === 1 ? leagueIds[0] - LEAGUE_ID_BASE : undefined;
      if (leagueIndex !== undefined && !leagues[leagueIndex]) {
        return toPage([], params);
      }
      return toFixturePage(getMatchesBetween(first, second, leagueIndex), params);
    }
    case "head-to-head": {
      const team = findTeam(Number(first));
      const matches = team
        ? Array.from({ length: SEASON_DAYS }, (_, index) => today - index)
            .flatMap((day) => getMatches(day, team.leagueIndex))
            .filter(
              (match) =>
                involves(match, Number(first)) && involves(match, Number(second))
            )
        : [];
      return toFixturePage(matches, params);
    }
    case "multiple":
      return toFixturePage(
        first
          .split(",")
          .map((id) => findMatch(Number(id)))
          .filter((match): match is Match => match !== null),
        params
      );
    case "search":
      return toFixturePage(
        [today, today + 1]
          .flatMap((day) => getMatches(day))
          .filter(
            (match) =>
              matchesName(match.home.name, decode(first)) ||
              matchesName(match.away.name, decode(first))
          ),
        params
      );
    case "latest-updated":
      return toFixturePage(getLiveMatches(), params);
    case "upcoming":
      return toFixturePage(
        [...getMatches(today), ...getMatches(today + 1)].filter(
          (match) => getProgress(match).stateId === 1
        ),
        params
      );
    default: {
      const match = findMatch(Number(action));
      return toSingle(match && buildFixture(match));
    }
  }
}

function getLeaguesResponse(parts: string[], params: Params) {
  const [action, value = ""] = parts;
  switch (action) {
    case undefined:
    case "date":
      return toPage(leagues, params);
    case "live": {
      const live = new Set(getLiveMatches().map((match) => match.leagueIndex));
      return toPage(leagues.filter((_, index) => live.has(index)), params);
    }
    case "countries":
      return toPage(
        leagues.filter((league) => league.country_id === Number(value)),
        params
      );
    case "search":
      return toPage(
        leagues.filter((league) => matchesName(league.name, decode(value))),
        params
      );
    case "teams": {
      const team = findTeam(Number(value));
      return toPage(team ? [leagues[team.leagueIndex]] : [], params);
    }
    default:
      return toSingle(leagues[Number(action) - LEAGUE_ID_BASE]);
  }
}

function getTeamsResponse(parts: string[], params: Params) {
  const [action, value = ""] = parts;
  if (action !== undefined && action !== "search") {
    const team = findTeam(Number(action));
    return toSingle(team && buildTeamDetails(team));
  }
  const countryIds = getFilterIds(params, "countries");
  const leagueIds = getFilterIds(params, "leagues");
  const founded = getFilterIds(params, "founded");
  const chosen = teams
    .filter(
      (team) =>
        (action !== "search" || matchesName(team.name, decode(value))) &&
        (!countryIds || countryIds.includes(team.country_id!)) &&
        (!leagueIds || leagueIds.includes(LEAGUE_ID_BASE + team.leagueIndex)) &&
        (!founded || founded.includes(team.founded!))
    )
    .sort((a, b) => a.name!.localeCompare(b.name!));
  if (params.order === "desc") chosen.reverse();
  return toPage(
    chosen.map((team) => ({
      ...toParticipant(team),
      country: getCountryById(team.country_id!),
    })),
    params
  );
}

function getCountriesResponse(parts: string[], params: Params) {
  const [action, value = ""] = parts;
  if (action === undefined) return toPage(getCountries(), params);
  if (action === "search") {
    return toPage(
      getCountries().filter((country) => matchesName(country.name, decode(value))),
      params
    );
  }
  return toSingle(getCountryById(Number(action)));
}

function getStandingsResponse(parts: string[], params: Params) {
  const id = Number(parts[parts.length - 1]);
  const leagueIndex =
    parts[0] === "seasons"
      ? id - SEASON_ID_BASE
      : parts[0] === "live"
        ? id - LEAGUE_ID_BASE
        : 0;
  return toPage(leagues[leagueIndex] ? buildStandings(leagueIndex) : [], params);
}

function getPredictionsResponse(parts: string[], params: Params) {
  const [kind, scope, id] = parts;
  const build: (match: Match) => unknown[] =
    kind === "value-bets"
      ? (match) =>
          buildValueBets(match).map((bet) => ({
            ...bet,
            fixture: buildFixture(match, false),
          }))
      : buildPredictions;
  if (scope === "fixtures") {
    const match = findMatch(Number(id));
    return toPage(match ? build(match) : [], params);
  }
  const leagueIndex =
    scope === "leagues" ? Number(id) - LEAGUE_ID_BASE : undefined;
  if (leagueIndex !== undefined && !leagues[leagueIndex]) {
    return toPage([], params);
  }
  return toPage(getMatches(currentDay(), leagueIndex).flatMap(build), params);
}

/** Demo answer for a SportMonks path, such as "/fixtures/date/2026-01-31". */
export function getDemoResponse(url: string, params: Params = {}): unknown {
  const [resource, ...parts] = url.split("/").filter(Boolean);
  switch (resource) {
    case "fixtures":
      return getFixturesResponse(parts, params);
    case "livescores":
      return toFixturePage(
        parts.length > 0 ? getLiveMatches() : getMatches(currentDay()),
        params
      );
    case "leagues":
      return getLeaguesResponse(parts, params);
    case "teams":
      return getTeamsResponse(parts, params);
    case "countries":
      return getCountriesResponse(parts, params);
    case "standings":
      return getStandingsResponse(parts, params);
    case "seasons":
      return toPage(LEAGUES.map((_, index) => buildSeason(index)), params);
    case "predictions":
      return getPredictionsResponse(parts, params);
    case "odds": {
      const fixtureId = parts[parts.indexOf("fixtures") + 1];
      const match = parts.includes("fixtures")
        ? findMatch(Number(fixtureId))
        : null;
      // Every price is returned at once, so no market is cut off.
      return match
        ? { data: buildOdds(match), timezone: "UTC" }
        : toPage([], params);
    }
    default:
      // Players, venues, referees, coaches, statistics and lineups have no
      // demo data. The pages show their own "not available" text for these.
      return toPage([], params);
  }
}

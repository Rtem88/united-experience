// Centralised factual content. Trophy counts verified against
// https://www.manutd.com/en/club/history/trophy-room on 2026-12-10.
// Other facts are from well-documented club history; re-check before any public launch.

export const A = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/assets";

export const chapters = [
  { id: "intro", label: "Manchester", n: "01" },
  { id: "journey", label: "The Walk", n: "02" },
  { id: "explore", label: "Stadium", n: "03" },
  { id: "dna", label: "Red DNA", n: "04" },
  { id: "legends", label: "Legends", n: "05" },
  { id: "icons", label: "Icons", n: "06" },
  { id: "history", label: "Timeline", n: "07" },
  { id: "night1999", label: "1999", n: "08" },
  { id: "trophies", label: "Trophies", n: "09" },
  { id: "fans", label: "One United", n: "10" },
] as const;

/** Stadium walk: each scene is a generated still + optional generated clip. */
export const journey = [
  { id: "exterior", title: "Sir Matt Busby Way", kicker: "Matchday · 19:45", img: `${A}/stadium/01-exterior.webp`, video: `${A}/stadium/01-exterior.mp4` },
  { id: "corridor", title: "Under the stands", kicker: "Concourse", img: `${A}/stadium/03-corridor.webp` },
  { id: "dressing", title: "The dressing room", kicker: "Home side", img: `${A}/stadium/home-dressing.webp`, video: `${A}/stadium/home-dressing.mp4` },
  { id: "tunnel", title: "The players' tunnel", kicker: "Walk out", img: `${A}/stadium/05-tunnel.webp`, video: `${A}/stadium/ground-walk.mp4` },
  { id: "pitch", title: "The Theatre of Dreams", kicker: "A place where history never sleeps", img: `${A}/stadium/07-panorama.webp`, video: `${A}/stadium/07-panorama.mp4` },
];

/** Conceptual stadium model – stand names are real, geometry is illustrative. */
export const stands = [
  { id: "stretford", name: "Stretford End", side: "W", note: "The home end. Since 1910 the loudest voices in the ground.", angle: Math.PI },
  { id: "safs", name: "Sir Alex Ferguson Stand", side: "N", note: "The three-tier North Stand, renamed in 2011 for 25 years of Sir Alex.", angle: Math.PI / 2 },
  { id: "eaststand", name: "East Stand", side: "E", note: "Home of the statue of the United Trinity on the forecourt outside.", angle: 0 },
  { id: "sbcs", name: "Sir Bobby Charlton Stand", side: "S", note: "The South Stand, renamed in 2016 and home of the players' tunnel and dugouts.", angle: -Math.PI / 2 },
] as const;

export const locations = [
  { id: "intro", label: "Old Trafford exterior" },
  { id: "journey", label: "Entrance & corridor", viewpoint: "corridor" },
  { id: "journey", label: "Dressing room", viewpoint: "dressing" },
  { id: "journey", label: "Players' tunnel", viewpoint: "tunnel" },
  { id: "explore", label: "Pitch & stands" },
  { id: "explore", label: "Stretford End" },
  { id: "legends", label: "Hall of Legends" },
  { id: "icons", label: "Icons gallery" },
  { id: "trophies", label: "Trophy Room" },
  { id: "dna", label: "Jersey Archive" },
];

/**
 * Jersey archive. The archive combines club product photographs and vintage collection images;
 * each photographic view retains the details of its source shirt.
 */
export const jerseys = [
  { id: "2027", season: "2026–27", era: "Home long sleeve", tone: "#bc1827", collar: "Striped polo collar", number: "", player: "Home match shirt", sponsor: "Snapdragon", note: "The long-sleeved home shirt carries white adidas sleeve stripes, a tipped polo collar and the United crest.", hue: 0 },
  { id: "2004", season: "2002–04", era: "The captain", tone: "#b0192e", collar: "Black-trimmed round neck", number: "16", player: "Roy Keane", sponsor: "Vodafone", note: "Keane captained United in this Nike home design in the 2002–03 title season. Turn the shirt to see his name and number on the back.", hue: 0 },
  { id: "1968", season: "1967–68", era: "European Cup", tone: "#c8102e", collar: "Crew neck, no sponsor", number: "9", player: "Bobby Charlton", sponsor: "None", note: "Wembley, 29 May 1968. Ten years after Munich, United beat Benfica 4–1 after extra time to become the first English club to win the European Cup. The blue shirt shown here is the club’s retro edition of the final shirt.", hue: 0 },
  { id: "1993", season: "1992–93", era: "First Premier League", tone: "#d4202a", collar: "Laced collar", number: "", player: "Eric Cantona", sponsor: "Sharp", note: "The 26-year wait ends. Cantona's arrival in November 1992 turned the season and United won the first Premier League title.", hue: 4 },
  { id: "1999", season: "1998–99", era: "The Treble", tone: "#da291c", collar: "White fold collar", number: "11", player: "Ryan Giggs", sponsor: "Sharp", note: "Premier League, FA Cup and Champions League in eleven days. The greatest season in English club football.", hue: 0 },
  { id: "2008", season: "2007–08", era: "Moscow", tone: "#e0201c", collar: "Minimal V-neck", number: "32", player: "Carlos Tevez", sponsor: "AIG", note: "Champions in England and Europe. Moscow, 21 May 2008: 1–1 with Chelsea, 6–5 on penalties in the rain.", hue: -4 },
  { id: "2013", season: "2012–13", era: "Twenty", tone: "#d01a1a", collar: "Button collar, gingham texture", number: "20", player: "Robin van Persie", sponsor: "Aon", note: "Title number 20 and Sir Alex Ferguson's last season after 26 years and 38 trophies.", hue: -2 },
];

export const legends = [
  { name: "Sir Matt Busby", role: "Manager", years: "1945–69, 1970–71", num: "", facts: ["5 league titles", "1968 European Cup", "Built the Busby Babes"] },
  { name: "Sir Alex Ferguson", role: "Manager", years: "1986–2013", num: "", facts: ["13 league titles", "2 Champions Leagues", "38 major trophies"] },
  { name: "Sir Bobby Charlton", role: "Forward", years: "1956–73", num: "9", facts: ["758 appearances, 249 goals", "1968 European Cup", "Munich survivor"] },
  { name: "George Best", role: "Winger", years: "1963–74", num: "7", facts: ["1968 Ballon d'Or", "1968 European Cup", "179 goals"] },
  { name: "Denis Law", role: "Forward", years: "1962–73", num: "10", facts: ["1964 Ballon d'Or", "237 goals", "The King of the Stretford End"] },
  { name: "Eric Cantona", role: "Forward", years: "1992–97", num: "7", facts: ["4 league titles", "2 FA Cups", "Collar up"] },
  { name: "David Beckham", role: "Midfielder", years: "1992–2003", num: "7", facts: ["6 league titles", "1999 Treble", "Two corners in Barcelona"] },
  { name: "Ryan Giggs", role: "Winger", years: "1991–2014", num: "11", facts: ["963 appearances, a club record", "13 league titles", "2 Champions Leagues"] },
  { name: "Paul Scholes", role: "Midfielder", years: "1994–2013", num: "18", facts: ["11 league titles", "718 appearances", "Academy graduate"] },
  { name: "Roy Keane", role: "Captain", years: "1993–2005", num: "16", facts: ["7 league titles", "Treble-season captain", "Turin, 1999"] },
  { name: "Peter Schmeichel", role: "Goalkeeper", years: "1991–99", num: "1", facts: ["5 league titles", "Captain in the 1999 final", "The Great Dane"] },
  { name: "Cristiano Ronaldo", role: "Forward", years: "2003–09, 2021–22", num: "7", facts: ["2008 Ballon d'Or", "3 league titles", "2008 Champions League"] },
  { name: "Wayne Rooney", role: "Forward", years: "2004–17", num: "10", facts: ["253 goals, the club record", "5 league titles", "2008 Champions League"] },
  { name: "Ole Gunnar Solskjær", role: "Forward", years: "1996–2007", num: "20", facts: ["The 1999 winner", "6 league titles", "Super-sub"] },
];

export const number7 = [
  { name:"George Best", years:"1963–74", photo:"best", focus:"55% 48%", alt:"Best celebrates in United’s blue strip in the 1968 European Cup final.", line:"Wembley, 1968. Best puts United ahead in extra time against Benfica.", source:"https://www.manutd.com/en/news/why-1967-68-season-has-inspired-new-adidas-and-man-utd-george-best-clothing-range" },
  { name:"Eric Cantona", years:"1992–97", photo:"cantona", focus:"24% 50%", alt:"Cantona celebrates on one knee in his red United shirt.", line:"The raised collar and the captain’s armband. Four league titles in five seasons at Old Trafford.", source:"https://www.manutd.com/en/news/man-utd-fan-pete-boyle-golden-memories-of-icon-eric-cantona-30-year-anniversary-signing" },
  { name:"David Beckham", years:"No. 7 · 1997–2003", photo:"beckham", focus:"50% 23%", alt:"A young Beckham in United’s red Sharp home shirt.", line:"An early portrait, before the No. 7. Beckham took over the shirt from Cantona in 1997.", source:"https://www.manutd.com/en/news/david-beckham-united-debut-30-years-on" },
  { name:"Cristiano Ronaldo", years:"2003–09 · 2021–22", photo:"ronaldo", focus:"50% 22%", alt:"Ronaldo in United’s home strip on his return in 2021.", line:"Two spells in red. Pictured in the home strip after his return to Old Trafford in 2021.", source:"https://www.manutd.com/en/news/cristiano-ronaldo-top-team-mates-over-career" },
];

export const timeline: { year: string; title: string; body: string; mono?: boolean; memorial?: boolean; img?: string; cap?: string }[] = [
  { year: "1878", title: "Newton Heath LYR", body: "Railway workers of the Lancashire & Yorkshire Railway form a football team in north-east Manchester.", mono: true, img: "history/newton-heath.webp", cap: "Newton Heath, 1892–93 · archive team photograph" },
  { year: "1902", title: "Manchester United", body: "Rescued from bankruptcy, Newton Heath is renamed. The colours become red and white.", mono: true, img: "history/early-united.webp", cap: "Manchester United, 1905–06 · The Daily Graphic" },
  { year: "1910", title: "Old Trafford", body: "The new ground opens on 19 February 1910. The Theatre of Dreams begins.", mono: true, img: "stadium/real-saf-stand.webp", cap: "Old Trafford today, Sir Alex Ferguson Stand" },
  { year: "1958", title: "Munich", body: "On 6 February 1958 the team's aircraft crashed on take-off in Munich. Twenty-three people lost their lives, among them eight players. Forever remembered.", mono: true, memorial: true, img: "history/busby-babes-1957.webp", cap: "The Busby Babes, 1957" },
  { year: "1968", title: "Champions of Europe", body: "Ten years on, Busby's United beat Benfica 4–1 at Wembley.", mono: true, img: "history/trinity.webp", cap: "The United Trinity: Best, Law, Charlton" },
  { year: "1986", title: "Sir Alex arrives", body: "Alex Ferguson is appointed manager on 6 November 1986.", img: "legends/alex-ferguson.webp", cap: "Sir Alex Ferguson" },
  { year: "1993", title: "The wait is over", body: "The first Premier League title. The first league title in 26 years.", img: "history/first-premier.webp", cap: "United v Blackburn Rovers, 1993 · Manchester United archive" },
  { year: "1999", title: "The Treble", body: "League, FA Cup and Champions League in one season.", img: "history/fa-cup-1999.webp", cap: "Wembley, FA Cup final, 22 May 1999" },
  { year: "2008", title: "Moscow", body: "A third European Cup, won on penalties against Chelsea.", img: "history/moscow-double.webp", cap: "Sir Alex Ferguson with the two trophies of 2008 · Manchester United archive" },
  { year: "2013", title: "Twenty", body: "A record 20th English league title and Sir Alex's farewell.", img: "history/fergie-statue.webp", cap: "The Sir Alex Ferguson statue at Old Trafford" },
  { year: "2017", title: "Stockholm", body: "Europa League winners, 2–0 against Ajax." },
  { year: "2024", title: "Wembley", body: "FA Cup winners, 2–1 against Manchester City. The 13th FA Cup." },
];

/** Verified against manutd.com trophy room (2026-12-10). */
export const trophies = [
  { id: "league", name: "League titles", count: 20, sub: "incl. 13 Premier League titles", seasons: "1908 · 1911 · 1952 · 1956 · 1957 · 1965 · 1967 · 1993 · 1994 · 1996 · 1997 · 1999 · 2000 · 2001 · 2003 · 2007 · 2008 · 2009 · 2011 · 2013", story: "Seven titles before 1993, thirteen Premier League titles after it, all under Sir Alex Ferguson." },
  { id: "ucl", name: "European Cup / Champions League", count: 3, sub: "", seasons: "1968 · 1999 · 2008", story: "Wembley 1968, Barcelona 1999, Moscow 2008. Three nights that defined three generations." },
  { id: "fa", name: "FA Cups", count: 13, sub: "", seasons: "1909 · 1948 · 1963 · 1977 · 1983 · 1985 · 1990 · 1994 · 1996 · 1999 · 2004 · 2016 · 2024", story: "From Crystal Palace in 1909 to Wembley in 2024." },
  { id: "lc", name: "League Cups", count: 6, sub: "", seasons: "1992 · 2006 · 2009 · 2010 · 2017 · 2023", story: "The first under Ferguson in 1992. The most recent at Wembley in 2023." },
  { id: "uel", name: "Europa League", count: 1, sub: "", seasons: "2017", story: "Stockholm, 24 May 2017. Pogba and Mkhitaryan, 2–0 against Ajax." },
  { id: "cwc", name: "Cup Winners' Cup", count: 1, sub: "", seasons: "1991", story: "Rotterdam, 1991. 2–1 against Barcelona." },
  { id: "usc", name: "UEFA Super Cup", count: 1, sub: "", seasons: "1991", story: "1–0 against Red Star Belgrade at Old Trafford." },
  { id: "icc", name: "Intercontinental Cup", count: 1, sub: "", seasons: "1999", story: "Tokyo, 1999. Keane's goal beats Palmeiras." },
  { id: "fcwc", name: "FIFA Club World Cup", count: 1, sub: "", seasons: "2008", story: "Yokohama, 2008. Rooney's winner against LDU Quito." },
  { id: "shield", name: "Community Shields", count: 21, sub: "4 shared", seasons: "1908 → 2016", story: "The most of any club." },
];

export const night1999 = [
  { min: "0'", score: [0, 0], text: "Camp Nou, Barcelona. 26 May 1999. Without Keane and Scholes, both suspended.", tone: "calm" },
  { min: "6'", score: [0, 1], text: "Mario Basler's free kick curls in. Bayern lead.", tone: "tense" },
  { min: "79'", score: [0, 1], text: "Bayern hit the post, then the bar. The cup is being dressed in Bayern ribbons.", tone: "tense" },
  { min: "90'", score: [0, 1], text: "Three minutes of added time. Schmeichel goes up for the corner.", tone: "tense" },
  { min: "90+1'", score: [1, 1], text: "Sheringham. The ball is scrambled in from the edge of the box.", tone: "lift" },
  { min: "90+3'", score: [2, 1], text: "Beckham's corner, Sheringham's flick, Solskjær's toe. The Treble.", tone: "joy" },
];

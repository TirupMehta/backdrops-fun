import type { DoodleSpec } from "./doodles";

export const YEAR = 2027;

export type Month = {
  name: string;
  season: string;
  /** Four soft colours behind the card. */
  glow: [string, string, string, string];
  /** Stands for the month on its tile. */
  cover: DoodleSpec;
  /** Day of the month -> what is celebrated. Lunar dates follow the Indian calendars. */
  festivals: Record<number, { name: string; doodle: DoodleSpec }>;
  /** What the season looks like. Fills every other day, in order. */
  days: DoodleSpec[];
};

const f = (name: string, ...doodle: DoodleSpec) => ({ name, doodle });

export const MONTHS: Month[] = [
  {
    name: "January",
    season: "Deep winter",
    glow: ["#a9c4e4", "#dfe6f2", "#e9b9a6", "#8fa9d6"],
    cover: ["snowman"],
    festivals: {
      1: f("New Year's Day", "fireworks"),
      14: f("Lohri", "bonfire"),
      15: f("Pongal & Makar Sankranti", "pongalPot"),
      26: f("Republic Day", "tricolour"),
    },
    days: [
      ["snowflake"], ["mitten"], ["pine"], ["penguin"], ["warmCup"], ["sprig", "#e03a3f", "#8a5a3c"], ["woollyHat"], ["owl"],
      ["snowman"], ["citrus"], ["polarBear"], ["kite"], ["kite", "#f8c12f", "#4a86cf"], ["snowflake", "#8f8ae0"], ["bird", "#d9483b", "#f7d9b0"],
      ["socks", "#7fb2e8", "#2f5fae"], ["cypresses", "#2f6f63", "#5b9a86"], ["moon"], ["mitten", "#3f8f7a", "#fff0c9"], ["books"],
      ["bunny"], ["blossom", "#b7a5ee", "#ffe08a"], ["holly"], ["penguin", "#4b3f63", "#f8c12f"], ["warmCup", "#4a86cf", "#6d3c22"],
      ["woollyHat", "#d9483b", "#fff0dc"], ["bareTree", "#7d5a4b", "#a9cbe8"],
    ],
  },
  {
    name: "February",
    season: "Late winter",
    glow: ["#f3a9b8", "#f6dccf", "#d98ba8", "#c9b7e6"],
    cover: ["heart"],
    festivals: {
      6: f("Lunar New Year", "redLantern"),
      7: f("Rose Day", "rose"),
      11: f("Vasant Panchami", "veena"),
      14: f("Valentine's Day", "loveLetter"),
    },
    days: [
      ["blossom", "#b7a5ee", "#ffe08a"], ["socks"], ["tulip", "#fbc02f", "#f09a1f"], ["bird"], ["envelope"], ["citrus", "#f58a2a", "#ffbe72"], ["sheep"],
      ["heart"], ["warmCup", "#ee7f9a", "#7a3f28"], ["strawberry"], ["balloons", "#ee4f5e", "#f79ab8"], ["snowflake"], ["cat"], ["blossomBranch", "#ffd7e2", "#d9405c"],
      ["heart", "#8f6ad6", "#cdb8f5"], ["mitten", "#ee7f9a", "#fff3e4"], ["daisy", "#ffd24a", "#e98a1c"], ["cherries"], ["fox"], ["marigold"],
      ["lavender"], ["meadowFlowers", "#b79af0", "#ffd24a"], ["bunny"], ["iceCream"],
    ],
  },
  {
    name: "March",
    season: "First spring",
    glow: ["#f39ac0", "#fbd58c", "#8fd0d8", "#b9d98d"],
    cover: ["colourPowder"],
    festivals: {
      6: f("Maha Shivaratri", "shivaTrident"),
      8: f("Women's Day", "womensDay"),
      10: f("Eid al-Fitr", "eidMoon"),
      20: f("Spring equinox", "meadowFlowers", "#ffa9c4", "#fbb02d"),
      22: f("Holi", "colourPowder"),
      28: f("Easter", "easterEggs"),
    },
    days: [
      ["tulip"], ["clover"], ["bee"], ["blossom", "#fbc02f", "#f07a28"], ["snail"], ["sprig", "#f79ab8", "#6a9a45"], ["duck"], ["blossomBranch"],
      ["butterfly"], ["trees", "#4a9a45", "#8cc751"], ["daisy"], ["bird", "#f4742c", "#ffe0a8"], ["meadowFlowers"], ["bunny"], ["umbrella"],
      ["lavender"], ["ladybird"], ["tulip", "#8f6ad6", "#6f4bb8"], ["fern"], ["kite"], ["flower", "#ee4f7c"], ["paperBoat"], ["blossom", "#ffa9c4", "#e5487a"],
      ["strawberry"], ["butterfly", "#5aa9ee", "#8f6ad6"],
    ],
  },
  {
    name: "April",
    season: "Full bloom",
    glow: ["#f7bfd0", "#bfe0b0", "#fbe3a8", "#a9cdee"],
    cover: ["blossomBranch"],
    festivals: {
      7: f("Ugadi & Gudi Padwa", "rangoli"),
      14: f("Baisakhi", "dhol"),
      15: f("Ram Navami", "bowAndArrow"),
      22: f("Earth Day", "earth"),
    },
    days: [
      ["blossomBranch"], ["rainbow"], ["flower"], ["frog"], ["tulip", "#f58a2a", "#e0641c"], ["wheat"], ["bee"], ["meadowFlowers", "#ffa9c4", "#fbb02d"],
      ["umbrella", "#4d93dd", "#bfe0f7"], ["clover"], ["butterfly", "#ffa9c4", "#ee4f7c"], ["rose", "#f79ab8", "#e0567f"], ["snail", "#8fc06a", "#4f8a3f"],
      ["trees", "#f79ab8", "#ffc4d9"], ["rainCloud"], ["daisy"], ["ladybird"], ["mango", "#b9cf4a", "#7fae3b"], ["blossom"], ["duck"], ["fern"],
      ["sprig", "#fbb02d", "#4a8f3c"], ["lavender"], ["bird", "#f8c12f", "#fff3df"], ["cherries"], ["marigold"],
    ],
  },
  {
    name: "May",
    season: "Early summer",
    glow: ["#fbc56b", "#f6e6b4", "#f49a7a", "#a5d6b4"],
    cover: ["mango"],
    festivals: {
      1: f("May Day", "flower", "#e8413c", "#ffd24a"),
      9: f("Mother's Day", "mothersBouquet"),
      17: f("Eid al-Adha", "mosque"),
      20: f("Buddha Purnima", "bodhiLeaf"),
    },
    days: [
      ["mango"], ["sun"], ["butterfly"], ["cactus"], ["rose"], ["citrus", "#f4d03a", "#fbe88a"], ["sunflower"], ["turtle"], ["popsicle"], ["trees"],
      ["blossom", "#f4742c", "#ffd24a"], ["bee"], ["watermelon"], ["lavender", "#4d86d6", "#8fb8f0"], ["bird", "#3aa08c", "#ffd98a"], ["lotus"], ["pineapple"],
      ["daisy", "#ffb8cf", "#e5487a"], ["kite", "#8f6ad6", "#ffc14d"], ["mushroom"], ["strawberry"], ["clover"], ["sunglasses"],
      ["meadowFlowers", "#f4742c", "#ffe08a"], ["iceCream", "#ffc14d", "#ff9dbb"], ["ladybird"], ["palm"],
    ],
  },
  {
    name: "June",
    season: "High summer",
    glow: ["#8fd3ea", "#fbe08c", "#f7a07f", "#c6b2ec"],
    cover: ["popsicle"],
    festivals: {
      1: f("Pride Month begins", "rainbow"),
      5: f("Environment Day", "trees", "#2c7a3f", "#7dbb45"),
      20: f("Father's Day", "fathersTie"),
      21: f("Yoga Day & summer solstice", "yogaSunrise"),
    },
    days: [
      ["sun"], ["watermelon"], ["wave"], ["seashell"], ["palm"], ["popsicle"], ["crab"], ["sunflower"], ["fish"], ["coconut"], ["starfish"], ["iceCream"],
      ["sunglasses"], ["whale"], ["pineapple"], ["cactus"], ["mango"], ["butterfly", "#3fb0d9", "#2f6fc0"], ["paperBoat", "#3f9bd8", "#9ed0f2"], ["cherries"],
      ["turtle"], ["blossom", "#ee4f7c", "#ffd24a"], ["popsicle", "#5cb84f", "#fbe08c"], ["fish", "#4d93dd", "#ffd24a"], ["citrus", "#7fbf45", "#c6e58a"],
      ["seashell", "#c3a6f0", "#8f6ad6"],
    ],
  },
  {
    name: "July",
    season: "Monsoon",
    glow: ["#7fa6c9", "#b8d3c0", "#e9c49a", "#8a9ccf"],
    cover: ["umbrella"],
    festivals: {
      4: f("Independence Day (US)", "fireworks", "#3f74d1", "#e8413c"),
      5: f("Rath Yatra", "chariot"),
      18: f("Guru Purnima", "guruLamp"),
    },
    days: [
      ["umbrella"], ["rainCloud"], ["frog"], ["rainBoots"], ["paperBoat"], ["corn"], ["lotus"], ["snail"], ["mushroom"], ["fern"], ["umbrella", "#3f8fd2", "#f8c12f"],
      ["warmCup", "#c9803f", "#a5612f"], ["duck"], ["rainbow"], ["trees", "#1f6b3a", "#3f9a58"], ["mango"], ["rainCloud", "#8a93b8", "#5a7fd6"], ["blossom", "#f7a1bd", "#fbe08c"],
      ["turtle"], ["fish"], ["paperBoat", "#ee4f7c", "#ffb8cf"], ["clover"], ["rainBoots", "#e94f64", "#b3243b"], ["lotus", "#8f7ae0", "#c9bdf5"], ["butterfly", "#7dbb45", "#2f8a3e"],
      ["mushroom", "#b8793f", "#f6dfb8"], ["bird", "#3f74d1", "#5cb04a"], ["cherries", "#6a3f9a"],
    ],
  },
  {
    name: "August",
    season: "Late monsoon",
    glow: ["#f6b06f", "#f3e3c8", "#8fc79a", "#7eb0d8"],
    cover: ["rakhi"],
    festivals: {
      1: f("Friendship Day", "friendshipBands"),
      15: f("Independence Day", "tricolour"),
      17: f("Raksha Bandhan", "rakhi"),
      25: f("Janmashtami", "fluteAndFeather"),
    },
    days: [
      ["sunflower"], ["rainCloud"], ["wave"], ["bee"], ["corn"], ["starfish"], ["cherries"], ["kite", "#f58a2a", "#5cb04a"], ["frog"], ["lotus"], ["whale"],
      ["blossom", "#4d86d6", "#ffd24a"], ["watermelon"], ["bunting", "#f58a2a", "#2f9150"], ["butterfly"], ["umbrella", "#5cb04a", "#fbe08c"], ["marigold"], ["crab"],
      ["turtle"], ["coconut"], ["rainbow"], ["meadowFlowers"], ["snail", "#c08ad6", "#7f4aa0"], ["fern", "#2f7d56", "#58a93f"], ["apple"], ["trees"], ["flower", "#8f5fd6", "#ffd24a"],
    ],
  },
  {
    name: "September",
    season: "Harvest",
    glow: ["#e89a72", "#d9c5b8", "#d59ab0", "#8b93b8"],
    cover: ["pookalam"],
    festivals: {
      4: f("Ganesh Chaturthi", "ganesha"),
      5: f("Teachers' Day", "teachersSlate"),
      12: f("Onam", "pookalam"),
      15: f("Mid-Autumn Festival", "moonRabbit"),
      23: f("Autumn equinox", "leaf"),
      30: f("Navratri begins", "garbaSticks"),
    },
    days: [
      ["flower"], ["butterfly"], ["clover"], ["cypresses"], ["pineapple"], ["apple"], ["books"], ["wheat"], ["blossom"], ["trees"], ["sprig"], ["cat"], ["duck"],
      ["fish"], ["marigold"], ["starfish"], ["whale"], ["meadowFlowers"], ["mushroom"], ["lavender"], ["pie"], ["ginkgo"], ["sunflower"], ["acorn"],
    ],
  },
  {
    name: "October",
    season: "Autumn gold",
    glow: ["#f08a45", "#f9c86a", "#a85a7c", "#6d6aa6"],
    cover: ["diya"],
    festivals: {
      2: f("Gandhi Jayanti", "gandhiGlasses"),
      9: f("Dussehra", "bowAndArrow"),
      18: f("Karva Chauth", "karvaSieve"),
      27: f("Dhanteras", "dhanterasCoins"),
      29: f("Diwali", "diya"),
      30: f("Govardhan Puja", "marigold"),
      31: f("Halloween", "jackOLantern"),
    },
    days: [
      ["mapleLeaf"], ["pumpkin"], ["garbaSticks"], ["marigold", "#fbb02d", "#ffd873"], ["fox"], ["lotus"], ["mushroom"], ["leaf", "#d9483b", "#8f241f"], ["acorn"], ["apple"], ["owl"],
      ["ginkgo"], ["hedgehog"], ["trees", "#e0752a", "#f2b233"], ["warmCup", "#e2852b", "#7a3f28"], ["moon", "#f8b84a", "#8f6ad6"], ["mapleLeaf", "#f0932b", "#b85a17"], ["ghost"], ["cat", "#5a4b63", "#8a7894"],
      ["pumpkin", "#f6b23c", "#db8a1c"], ["redLantern", "#f07a28", "#ffd24a"], ["rangoli"], ["fireworks", "#fbb02d", "#ee4f7c"], ["bareTree"],
    ],
  },
  {
    name: "November",
    season: "Falling leaves",
    glow: ["#c98458", "#ecd3b0", "#93a08a", "#b3726a"],
    cover: ["mapleLeaf"],
    festivals: {
      2: f("Day of the Dead", "marigoldCandle"),
      14: f("Guru Nanak Jayanti", "goldenLamps"),
      25: f("Thanksgiving", "turkey"),
    },
    days: [
      ["leaf"], ["bareTree"], ["hedgehog"], ["acorn"], ["warmCup"], ["mapleLeaf"], ["mushroom"], ["owl"], ["pie"], ["woollyHat", "#c9713a", "#f3dcc0"], ["ginkgo"], ["fox"],
      ["citrus", "#e2852b", "#ffbe72"], ["campfire"], ["sprig", "#c9443a", "#8a5a3c"], ["trees", "#c9612f", "#dba03a"], ["wheat"], ["pumpkin"], ["socks", "#e6a34a", "#9d4a20"], ["leaf", "#a83d34", "#6d1f22"],
      ["bird", "#9a6b48", "#e8764f"], ["books"], ["apple", "#b9cf4a"], ["mapleLeaf", "#e2a12b", "#a8691a"], ["rainCloud"], ["cypresses", "#5a7a4a", "#8a9a55"], ["mitten", "#b5552f", "#f8dcb0"], ["snail"],
    ],
  },
  {
    name: "December",
    season: "First snow",
    glow: ["#c9656a", "#e8e4e6", "#6f9a86", "#93afd3"],
    cover: ["christmasTree"],
    festivals: {
      21: f("Winter solstice", "moon"),
      24: f("Hanukkah begins at sunset", "menorah"),
      25: f("Christmas", "christmasTree"),
      26: f("Boxing Day", "gift"),
      31: f("New Year's Eve", "partyPopper"),
    },
    days: [
      ["snowflake"], ["mitten"], ["holly"], ["gingerbread"], ["pine"], ["warmCup"], ["penguin"], ["candyCane"], ["socks"], ["snowman"], ["bird", "#d9483b", "#f7d9b0"], ["gift", "#3f8f5a", "#ffcf52"],
      ["woollyHat", "#d9483b", "#fff0dc"], ["polarBear", "#e9eef4", "#e0443e"], ["sprig", "#e03a3f", "#3f7f4f"], ["santaHat"], ["cypresses", "#2f6f63", "#5b9a86"], ["snowflake", "#8f8ae0"], ["bunny"], ["citrus"],
      ["balloons"], ["owl"], ["mitten", "#3f8f7a", "#fff0c9"], ["books"], ["pie"], ["campfire"],
    ],
  },
];

export const daysIn = (month: number) => new Date(Date.UTC(YEAR, month + 1, 0)).getUTCDate();

/** 0 = Monday. */
export const weekdayOf = (month: number, day: number) => (new Date(Date.UTC(YEAR, month, day)).getUTCDay() + 6) % 7;

export type Day = { day: number; festival?: string; doodle: DoodleSpec };

/** Every day of the month with its drawing: festivals where they fall, the season in between. */
export function monthDays(month: number): Day[] {
  const { festivals, days } = MONTHS[month];
  let next = 0;
  return Array.from({ length: daysIn(month) }, (_, i) => {
    const hit = festivals[i + 1];
    return hit ? { day: i + 1, festival: hit.name, doodle: hit.doodle } : { day: i + 1, doodle: days[next++ % days.length] };
  });
}

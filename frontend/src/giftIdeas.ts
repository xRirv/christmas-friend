interface Interest {
  label: string
  words: string
  /** Idea and the rough price in rupees where it starts, used only to respect the group's budget. */
  ideas: [string, number][]
}

const INTERESTS: Interest[] = [
  { label: 'reading', words: 'book|books|novel|novels|reading|author|fiction|poetry|murugan|manga|comics?',
    ideas: [['Set of metal bookmarks', 150], ['Paperback novel', 300], ['Clip-on reading light', 450], ['Book stand', 700], ['Box set of novels', 1500], ['E-reader', 9000]] },
  { label: 'coffee and tea', words: 'coffee|filter coffee|espresso|tea|chai|matcha|mug|mugs',
    ideas: [['Ceramic mug', 250], ['Bag of freshly roasted coffee', 400], ['Tea sampler box', 450], ['South Indian coffee filter', 600], ['French press', 900], ['Pour-over coffee kit', 1800]] },
  { label: 'writing', words: 'pens?|fountain pen|journals?|diary|notebooks?|stationery|writing|calligraphy',
    ideas: [['Gel pen set', 150], ['Dotted notebook', 250], ['Fountain pen', 400], ['Brush pen set', 500], ['Bottle of fountain pen ink', 600], ['Leather-bound journal', 900]] },
  { label: 'music', words: 'music|songs?|guitar|headphones?|earphones?|earbuds|vinyl|singing|piano|keyboardist',
    ideas: [['Set of guitar picks', 150], ['Band or album poster', 250], ['Wired earphones', 500], ['Small Bluetooth speaker', 1200], ['Wireless earbuds', 1500], ['Kalimba', 1100]] },
  { label: 'gaming', words: 'gam(?:e|es|ing|er)|playstation|xbox|nintendo|minecraft|roblox|valorant|steam',
    ideas: [['Game-themed keyring', 150], ['Large mouse pad', 400], ['Game store gift card', 500], ['Controller stand', 600], ['Wireless controller', 2000], ['Mechanical keyboard', 2500]] },
  { label: 'tech', words: 'tech|gadgets?|coding|programming|laptop|keyboard|electronics|arduino|robots?|robotics',
    ideas: [['Cable organiser', 200], ['Laptop sticker pack', 150], ['USB desk lamp', 400], ['Laptop stand', 700], ['Arduino starter kit', 1500], ['Power bank', 1200]] },
  { label: 'art', words: 'art|drawing|painting|sketch(?:ing|es|book)?|paints?|watercolou?rs?|crafts?|doodling',
    ideas: [['Sketchbook', 200], ['Drawing pencil set', 250], ['Watercolour set', 450], ['Brush marker set', 800], ['Table easel', 1100]] },
  { label: 'sweets and snacks', words: 'chocolates?|sweets?|snacks?|candy|cookies|desserts?|mithai|food|foodie|brownies',
    ideas: [['Artisan chocolate bar', 250], ['Box of brownies', 400], ['Dry fruit and nut box', 600], ['Assorted chocolate box', 700], ['Snack hamper', 1200]] },
  { label: 'plants', words: 'plants?|garden(?:ing)?|succulents?|flowers?|cactus',
    ideas: [['Seed kit', 200], ['Small succulent in a pot', 250], ['Ceramic planter', 450], ['Indoor plant', 500], ['Gardening tool set', 800]] },
  { label: 'sport and fitness', words: 'sports?|gym|fitness|running|yoga|cricket|football|badminton|cycling|workout',
    ideas: [['Skipping rope', 200], ['Resistance bands', 350], ['Steel water bottle', 500], ['Yoga mat', 700], ['Gym bag', 1000], ['Badminton racket', 1200]] },
  { label: 'cosy things', words: 'candles?|cosy|cozy|blankets?|socks?|sleep|winter|soft toys?|plush(?:ie|ies)?|teddy',
    ideas: [['Fuzzy socks', 200], ['Scented candle', 350], ['String lights', 300], ['Soft toy', 500], ['Fleece blanket', 800]] },
  { label: 'skincare', words: 'skincare|skin care|perfumes?|fragrances?|self[- ]care|makeup|lip balm|bath',
    ideas: [['Lip balm set', 250], ['Hand cream', 300], ['Bath salts', 400], ['Pocket perfume', 500], ['Skincare gift set', 1200]] },
  { label: 'style', words: 'fashion|clothes|jewell?ery|earrings?|tote|bags?|watch|scarf|hoodie|t-?shirts?|caps?',
    ideas: [['Printed tote bag', 300], ['Pair of earrings', 250], ['Woollen scarf', 500], ['Graphic T-shirt', 600], ['Hoodie', 1300], ['Wristwatch', 1500]] },
  { label: 'travel', words: 'travel(?:ling|ing)?|trips?|hik(?:e|es|ing)|trekk?(?:ing)?|camping|mountains?',
    ideas: [['Luggage tag', 200], ['Packing cubes', 600], ['Neck pillow', 500], ['Scratch-off map', 700], ['Daypack', 1200]] },
  { label: 'films and shows', words: 'movies?|films?|anime|series|netflix|cinema|marvel|harry potter',
    ideas: [['Film poster', 250], ['Cinema gift voucher', 500], ['Character figurine', 600], ['Popcorn and snack box', 450]] },
  { label: 'board games and puzzles', words: 'board ?games?|puzzles?|chess|cards?|uno|lego|rubik',
    ideas: [['Card game', 200], ['Speed cube', 300], ['Jigsaw puzzle', 500], ['Travel chess set', 450], ['Strategy board game', 1500]] },
]

const ANYONE: [string, number][] = [
  ['Ceramic mug', 250], ['Dotted notebook', 250], ['Scented candle', 350], ['Assorted chocolate box', 700],
  ['Indoor plant', 500], ['Steel water bottle', 600], ['Small Bluetooth speaker', 1200], ['Snack hamper', 2000],
]

const NEGATIVE = /\b(no|not|don['’]?t|dislike|hate|avoid|without|allergic|never|except)\b/i
const MAX_IDEAS = 4

export interface GiftIdeas { basedOn: string[]; ideas: string[] }

/** Matches a wishlist to ideas within budget. Runs in the browser, so the wishlist goes nowhere else. */
export function giftIdeas(wishlist: string, budgetInr: number): GiftIdeas {
  const clauses = wishlist.split(/[.,;!\n]|\bbut\b/i)
  const mentions = (interest: Interest, negative: boolean) => clauses.some((clause) =>
    NEGATIVE.test(clause) === negative && new RegExp(`\\b(?:${interest.words})\\b`, 'i').test(clause))
  // The priciest that fit come first, so a big budget does not get keyring suggestions.
  const affordable = (ideas: [string, number][]) =>
    ideas.filter(([, price]) => price <= budgetInr).sort((a, b) => b[1] - a[1]).map(([idea]) => idea)

  const unwanted = INTERESTS.filter((i) => mentions(i, true))
  const unwantedIdeas = new Set(unwanted.flatMap((i) => i.ideas.map(([idea]) => idea)))
  const matches = INTERESTS.filter((i) => !unwanted.includes(i) && mentions(i, false))
    .map((i) => ({ label: i.label, ideas: affordable(i.ideas) }))
    .filter((i) => i.ideas.length > 0)
    .slice(0, MAX_IDEAS)

  const pools = matches.length > 0 ? matches.map((m) => m.ideas) : [affordable(ANYONE)]
  const ideas = new Set<string>()
  for (let round = 0; round < 8; round++) {
    for (const pool of pools) {
      const idea = pool[round]
      if (idea && !unwantedIdeas.has(idea) && ideas.size < MAX_IDEAS) ideas.add(idea)
    }
  }
  return { basedOn: matches.map((m) => m.label), ideas: [...ideas] }
}

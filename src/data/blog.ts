/**
 * Blog posts. Paragraphs, bullets and notes may contain links as HTML.
 * Fare numbers come from our own public fares (March 8 to December 29, 2026) and are dated in each post.
 */
export type BlogPost = {
  slug: string;
  title: string;
  metaTitle?: string;
  description: string;
  publishedAt: string;
  updatedAt?: string;
  status?: 'published' | 'draft';
  category: string;
  heroLabel: string;
  /** Set when a person tells their own story. */
  author?: string;
  heroImage?: { src: string; alt: string; caption?: string };
  tldr?: string[];
  primaryAirportCodes: string[];
  relatedLinks: Array<{ label: string; href: string }>;
  sections: Array<{
    heading: string;
    body: string[];
    bullets?: string[];
    table?: { headers: string[]; rows: string[][] };
    /** Paragraphs that follow the table. */
    after?: string[];
    image?: { src: string; alt: string; caption?: string };
    note?: string;
  }>;
  faqs?: Array<{ question: string; answer: string }>;
  sources?: Array<{ label: string; url: string; accessedAt: string }>;
};

const UPDATED = '2026-12-29';
const ON = 'December 29, 2026';

export const blogPosts: BlogPost[] = [
  {
    slug: 'cheap-flights-to-hawaii-from-texas-southwest-points',
    title: 'San Antonio to Hawaii: points and $44.80',
    metaTitle: 'Cheap Flights to Hawaii From Texas With Southwest Points',
    description: 'We used 104,000 Southwest points for four round trips from San Antonio to Kauai. Here’s what it cost, where the points came from, and when I’d skip it.',
    publishedAt: '2026-06-13',
    updatedAt: UPDATED,
    category: 'Points',
    heroLabel: 'Our Hawaii trip',
    author: 'Eddie',
    heroImage: {
      src: '/blog/hawaii-southwest/hawaii-rainbow-hero.webp',
      alt: 'Rainbow over palm trees in Kauai, Hawaii',
    },
    tldr: [
      'We booked four round trips from San Antonio to Kauai for 104,000 Southwest points and $44.80 in taxes.',
      'The same flights were about $520 each, or $2,080 for the four of them.',
      'Most of the points came from one card bonus. My wife earned it by paying for our Airbnb, which we had to pay for anyway.',
      'It only works if you pay the card off in full.',
    ],
    primaryAirportCodes: ['SAT'],
    relatedLinks: [
      { label: 'San Antonio airport guide', href: '/guides/sat' },
      { label: 'Fares we’ve found from San Antonio', href: '/deals/from/sat' },
    ],
    sections: [
      {
        heading: 'We wanted to take our parents',
        body: [
          'This was our 10-year anniversary trip. My wife and I had been to Hawaii before, and we always talked about taking our parents one day.',
          'Then we looked at flights. San Antonio to Kauai was about $520 a person. For four adults that’s $2,080, before the house, the car or any food.',
          'So my wife started doing the math.',
        ],
      },
      {
        heading: 'What the flights cost',
        body: ['These are the four tickets she booked from her Southwest account. A few more of us went, and we used a Southwest Companion Pass for part of that. I’m leaving it out to keep the numbers clean.'],
        table: {
          headers: ['', 'Each', 'All four'],
          rows: [
            ['Points', '26,000', '104,000'],
            ['Taxes', '$11.20', '$44.80'],
            ['What cash tickets cost', 'About $520', 'About $2,080'],
          ],
        },
        image: {
          src: '/blog/hawaii-southwest/sat-lih-receipt.png',
          alt: 'Southwest past flight details for San Antonio to Lihue showing 26,000 points and $11.20 in taxes, with personal details covered',
          caption: 'One of the four tickets, with our personal details covered.',
        },
      },
      {
        heading: 'Where the points came from',
        body: [
          'My wife opened a Southwest Rapid Rewards Plus card. The offer was 100,000 points if she spent $3,000 in the first three months. The annual fee was $99.',
          'We already had to pay for the Airbnb. She put it on the new card, that took care of the $3,000, and we paid the card off.',
          'The points showed up after the statement closed. Southwest’s point prices go up and down with the cash price, so we needed the points to land while the flights were still low. They did, and we booked.',
        ],
      },
      {
        heading: 'It wasn’t a free trip',
        body: [
          'We still paid for the Airbnb, the rental car, the food and the $99 fee. What we didn’t pay was about $2,000 in airfare. That’s the part that made it possible to bring everyone.',
        ],
      },
      {
        heading: 'When I’d skip this',
        body: [
          'If you’d carry a balance, don’t do it. The interest will eat the points.',
          'I’d also skip it if you have to buy things you don’t need to reach the bonus. Wait until you have a real bill coming, like a rental house, an insurance renewal or a home repair.',
        ],
        note: 'If a Southwest card fits a trip you’re planning, you can <a href="https://www.referyourchasecard.com/226y/HTI3JD694I" target="_blank" rel="nofollow sponsored noopener">see the current offers here</a>. Bonuses change, so yours may be higher or lower than ours was. That’s our personal referral link. If you’re approved, we may both get bonus points.',
      },
      {
        heading: 'You don’t have to leave from Dallas or Houston',
        body: [
          'We booked San Antonio to Kauai as one Southwest trip. We didn’t drive to a bigger airport or buy a separate flight to the coast. Check your own airport first.',
        ],
      },
      {
        heading: 'What we’d do differently',
        body: [
          'We paid Airbnb directly. Next time I’d spend ten minutes checking shopping portals first, since some give you extra points for a purchase you’re already making. I’d also price the trip on Southwest Vacations and Chase Travel.',
        ],
      },
    ],
    faqs: [
      { question: 'How many Southwest points does it take to fly to Hawaii?', answer: 'It changes with the cash price of the flight. We paid 26,000 points each for a round trip from San Antonio to Kauai.' },
      { question: 'Do you still pay anything with points?', answer: 'Yes, the taxes. Ours were $11.20 a person, round trip.' },
      { question: 'Does Texas Cheap Flights send points deals?', answer: 'Not yet. Right now we send cash fares. We plan to add points deals later.' },
    ],
  },
  {
    slug: 'dfw-vs-dal-which-dallas-airport-is-cheaper',
    title: 'DFW or Love Field: which one is cheaper?',
    metaTitle: 'DFW vs. DAL: Which Dallas Airport Is Cheaper?',
    description: 'We compared the lowest fares we’ve found from DFW and Dallas Love Field. DFW was cheaper to five of six cities. Here are the prices, and when Love Field still wins.',
    publishedAt: '2026-08-21',
    updatedAt: UPDATED,
    category: 'Dallas',
    heroLabel: 'DFW or Love Field?',
    primaryAirportCodes: ['DFW', 'DAL'],
    relatedLinks: [
      { label: 'DFW airport guide', href: '/guides/dfw' },
      { label: 'Love Field airport guide', href: '/guides/dal' },
    ],
    sources: [
      { label: 'DFW airport: airlines', url: 'https://www.dfwairport.com/explore/plan/airlines/', accessedAt: 'August 21, 2026' },
      { label: 'Dallas Love Field: passenger FAQs', url: 'https://www.dallas-lovefield.com/passenger-services/faqs', accessedAt: 'August 21, 2026' },
    ],
    tldr: [
      'DFW has had the lower fare to five of the six cities we’ve found from both airports.',
      'Most of those low DFW fares were on Frontier, which charges extra for a carry-on.',
      'If you’re bringing a carry-on, compare again. Southwest includes one.',
    ],
    sections: [
      {
        heading: 'The lowest fares we’ve found from each',
        body: ['A lot of people in Dallas check Love Field first because they think of Southwest as the cheap one. Our own fares say to check DFW too.'],
        table: {
          headers: ['Round trip to', 'DFW', 'Love Field'],
          rows: [
            ['Atlanta', '$38', '$97'],
            ['Miami', '$38', '$181'],
            ['New Orleans', '$46', '$71'],
            ['Detroit', '$66', '$167'],
            ['Austin', '$115', '$131'],
            ['San Antonio', '$175', '$164'],
          ],
        },
        after: [`These are the lowest fares we found between March 8 and ${ON}. We didn’t find them all on the same day, so use them as a guide for where to look first.`],
      },
      {
        heading: 'Frontier is the reason',
        body: [
          'Frontier flies from DFW, and it had our lowest fare to Atlanta, Miami, New Orleans and Detroit.',
          'That price covers you and a bag that fits under the seat. A carry-on costs extra, and so does picking a seat. Price those on Frontier’s site before you decide, because they can cost more than the ticket did.',
        ],
      },
      {
        heading: 'When Love Field wins',
        body: ['I’d start at Love Field if any of these fit you:'],
        bullets: [
          'You’re bringing a carry-on. Southwest doesn’t charge for it.',
          'You live close to downtown and the fares are within $30 or so of each other.',
          'You’re flying to a smaller Texas city like Amarillo, Lubbock, Midland or Harlingen. Southwest goes to all of them from here.',
        ],
      },
      {
        heading: 'Flying out of the country',
        body: ['Go to DFW. It has flights to Europe, Asia, Mexico and South America. Love Field is almost all trips inside the U.S.'],
      },
      {
        heading: 'Before you pick',
        body: ['The two airports are about 17 miles apart. Look up the drive, the tolls and the parking at both. On a $20 difference, take the airport that’s closer to your house.'],
      },
    ],
    faqs: [
      { question: 'Is DFW or Love Field cheaper?', answer: 'In the fares we’ve found, DFW was cheaper to five of six cities, mostly because of Frontier. Bags can change that, so compare the full price.' },
      { question: 'Can I fly to Mexico or Europe from Love Field?', answer: 'You’ll want DFW for that. Love Field’s airlines fly almost entirely inside the U.S.' },
    ],
  },
  {
    slug: 'iah-vs-hou-cheap-flights-from-houston',
    title: 'Bush or Hobby: which Houston airport is cheaper?',
    metaTitle: 'IAH vs. HOU: Which Houston Airport Is Cheaper?',
    description: 'We compared the lowest fares we’ve found from Houston Bush and Hobby. It depends on the city. See which airport to check first for yours.',
    publishedAt: '2026-08-21',
    updatedAt: UPDATED,
    category: 'Houston',
    heroLabel: 'Bush or Hobby?',
    primaryAirportCodes: ['IAH', 'HOU'],
    relatedLinks: [
      { label: 'Houston Bush airport guide', href: '/guides/iah' },
      { label: 'Houston Hobby airport guide', href: '/guides/hou' },
    ],
    sources: [
      { label: 'Houston Airports: terminal parking at Bush', url: 'https://www.fly2houston.com/iah/parking/terminal-parking', accessedAt: ON },
      { label: 'Houston Airports: terminal parking at Hobby', url: 'https://www.fly2houston.com/hou/parking/terminal-parking', accessedAt: ON },
    ],
    tldr: [
      'Check Bush first for Atlanta, Miami, Orlando and Chicago. Frontier has been a lot cheaper there.',
      'Check Hobby first for Austin, Boston and Minneapolis.',
      'For most trips overseas, you’ll fly from Bush.',
    ],
    sections: [
      {
        heading: 'The lowest fares we’ve found from each',
        body: ['Neither airport wins every time. These are cities we’ve found from both.'],
        table: {
          headers: ['Round trip to', 'Bush', 'Hobby'],
          rows: [
            ['Atlanta', '$38', '$100'],
            ['Miami', '$38', '$97'],
            ['Chicago', '$62', '$199'],
            ['Orlando', '$66', '$157'],
            ['Austin', '$119', '$83'],
            ['Boston', '$252', '$187'],
            ['Minneapolis', '$289', '$158'],
          ],
        },
        after: [`These are the lowest fares we found between March 8 and ${ON}. They come from different days, and we’ve only seen Minneapolis from Bush once.`],
      },
      {
        heading: 'Why Bush can be so cheap',
        body: [
          'Frontier flies from Bush. The $38 and $60-something fares in that table are all Frontier.',
          'You get a bag that fits under the seat, and you pay for anything bigger. If you’re bringing a carry-on, add it to the price, then look at Southwest from Hobby again.',
        ],
      },
      {
        heading: 'What Hobby is good for',
        body: [
          'Southwest flies to more than 50 cities from Hobby, including Cancún and Belize City. It’s also smaller than Bush and closer to downtown.',
          'Look at Allegiant too. It’s been $80 to Asheville and $87 to Des Moines.',
        ],
      },
      {
        heading: 'Parking and the drive',
        body: [
          'The airports are about 31 miles apart, on opposite sides of town. Parking in the garage by the terminal costs about the same: $25 a day at Bush and $24 at Hobby. Both have a cheaper ecopark lot with a free shuttle.',
          'If the fares are close, go to the one on your side of Houston.',
        ],
      },
    ],
    faqs: [
      { question: 'Is it cheaper to fly from Bush or Hobby?', answer: 'It depends on the city. We’ve found lower fares from Bush to Atlanta, Miami, Orlando and Chicago, and lower fares from Hobby to Austin, Boston and Minneapolis.' },
      { question: 'Does Southwest fly from Bush?', answer: 'Check Hobby for Southwest in Houston. That’s its airport here.' },
    ],
  },
  {
    slug: 'cheap-flights-from-san-antonio-guide',
    title: 'San Antonio or Austin: is the drive worth it?',
    metaTitle: 'Cheap Flights from San Antonio: SAT or Austin?',
    description: 'Austin often has the lower fare, but it’s 77 miles away. See the lowest fares we’ve found from both, and how to tell when the drive pays off.',
    publishedAt: '2026-08-21',
    updatedAt: UPDATED,
    category: 'San Antonio',
    heroLabel: 'San Antonio or Austin?',
    primaryAirportCodes: ['SAT', 'AUS'],
    relatedLinks: [
      { label: 'San Antonio airport guide', href: '/guides/sat' },
      { label: 'Austin airport guide', href: '/guides/aus' },
    ],
    sources: [
      { label: 'San Antonio airport: nonstop destinations', url: 'https://flysanantonio.com/home/flights/nonstop-destinations/', accessedAt: 'August 21, 2026' },
      { label: 'San Antonio airport: parking', url: 'https://flysatparking.com/', accessedAt: ON },
      { label: 'Austin airport: economy parking', url: 'https://www.flyaustin.com/news/advisory-economy-parking-rate-changes-austin-bergstrom-international-airport-go-effect-may-12', accessedAt: ON },
    ],
    tldr: [
      'Of 14 cities we’ve found from both airports, Austin had the lower fare to 13.',
      'Six of those were less than $25 apart, which isn’t worth 77 miles each way.',
      'Seattle, New Orleans, San Diego and Miami were $50 or more cheaper from Austin.',
    ],
    sections: [
      {
        heading: 'The lowest fares we’ve found from each',
        body: ['Austin has more airlines on the same trips, so it usually comes out lower. How much lower is what matters.'],
        table: {
          headers: ['Round trip to', 'San Antonio', 'Austin', 'Difference'],
          rows: [
            ['Denver', '$62', '$56', '$6'],
            ['Orlando', '$80', '$56', '$24'],
            ['Las Vegas', '$93', '$56', '$37'],
            ['Boston', '$239', '$199', '$40'],
            ['Seattle', '$190', '$137', '$53'],
            ['New Orleans', '$171', '$117', '$54'],
            ['San Diego', '$227', '$155', '$72'],
            ['Miami', '$241', '$76', '$165'],
          ],
        },
        after: [`These are the lowest fares we found between March 8 and ${ON}, on different days. Search your own dates at both airports before you decide.`],
      },
      {
        heading: 'Do the math for everyone going',
        body: [
          'Driving to Austin and back is about 154 miles, plus an hour and a half each way when I-35 is behaving.',
          'Take Las Vegas. One person saves $37, and about half of that goes to gas. A family of four saves $148, and now it’s worth talking about.',
          'Parking matters too. San Antonio’s economy lot is $10 a day and Austin’s is $14.',
        ],
      },
      {
        heading: 'What San Antonio does well',
        body: [
          'Denver on Frontier is the one we see most. It’s been as low as $62, and usually it’s around $98.',
          'It’s also strong for Mexico. Viva, Volaris and Aeroméxico fly nonstop to cities like Mexico City, Monterrey and Guadalajara. The <a href="https://flysanantonio.com/home/flights/nonstop-destinations/">airport keeps a current list</a>.',
        ],
      },
      {
        heading: 'Try moving your dates first',
        body: [
          'Before you drive anywhere, open the calendar in Google Flights and look at a day or two on each side. Leaving on a Tuesday or Wednesday can save more than switching airports.',
        ],
      },
    ],
    faqs: [
      { question: 'Is it cheaper to fly from San Antonio or Austin?', answer: 'Austin had the lower fare to 13 of the 14 cities we’ve found from both. Many were close enough that the drive would cost you more than you’d save.' },
      { question: 'What’s the cheapest flight from San Antonio?', answer: 'The lowest we’ve found is Denver on Frontier, $62 round trip in April 2026.' },
    ],
  },
  {
    slug: 'cheap-flights-from-texas-regional-airports',
    title: 'Small Texas airports have cheap flights too',
    metaTitle: 'Cheap Flights from Small Texas Airports',
    description: 'Most small Texas airports have one or two trips that are cheap again and again. Here’s the one to watch from McAllen, Harlingen, Laredo, Lubbock, El Paso and more.',
    publishedAt: '2026-06-04',
    updatedAt: UPDATED,
    category: 'Small airports',
    heroLabel: 'Small airports, cheap flights',
    primaryAirportCodes: ['MFE', 'HRL', 'BRO', 'LRD', 'CRP', 'ELP', 'AMA', 'LBB'],
    relatedLinks: [
      { label: 'All airport guides', href: '/guides' },
      { label: 'McAllen, Harlingen or Brownsville?', href: '/guides/rio-grande-valley' },
    ],
    tldr: [
      'Most small airports have one or two trips that come up cheap over and over. Learn yours.',
      'Everything else will usually cost $200 or more, because you’re connecting in Dallas or Houston.',
      'Check the airport down the road before you drive to a big city.',
    ],
    sections: [
      {
        heading: 'The trip to watch from each airport',
        body: ['If you live near a small airport, you’ve probably been told to drive to a big one for a good fare. Sometimes you should. But look at what we’ve found close to home.'],
        table: {
          headers: ['From', 'To', 'Airline', 'Usually', 'Lowest'],
          rows: [
            ['El Paso', 'Denver', 'Frontier', '$69', '$44'],
            ['McAllen', 'Orlando', 'Allegiant', '$109', '$86'],
            ['Laredo', 'Las Vegas', 'Allegiant', '$119', '$96'],
            ['Amarillo', 'Austin', 'Southwest', '$127', '$97'],
            ['Harlingen', 'Austin', 'Southwest', '$118', '$101'],
            ['Lubbock', 'Denver', 'Southwest', '$117', '$117'],
            ['Brownsville', 'Orlando', 'Breeze', '$118', '$118'],
            ['Corpus Christi', 'New Orleans', 'Southwest', '$201', '$166'],
          ],
        },
        after: [`Round trip, from fares we found between March 8 and ${ON}. “Usually” is the middle price of the ones we found, so half were higher.`],
      },
      {
        heading: 'Plan around the days they fly',
        body: [
          'Allegiant and Breeze don’t fly every trip every day. From a small airport it might be two days a week. If your dates are fixed, the cheap flight may not exist for you.',
          'So start with the calendar in Google Flights, find the days it goes, and build the trip around those.',
        ],
      },
      {
        heading: 'Check the airport down the road',
        body: [
          'The Valley is the best example. Harlingen is about 40 miles from McAllen, and our lowest Austin fare was $101 there and $139 in McAllen. For Orlando it flips: McAllen was $86 and Brownsville was $118.',
          'Up north, Lubbock has had Denver for $117 while Amarillo’s lowest was $198.',
        ],
      },
      {
        heading: 'When a big airport is worth the drive',
        body: [
          'It’s usually worth it for a family, and usually not for one person. Laredo to San Antonio is about 165 miles. If the big airport saves you $140 a ticket and four of you are going, that’s $560. If it’s just you, gas and parking take a good bite out of the $140.',
          'Watch out for early flights too. If you’d need a hotel the night before, add it.',
        ],
      },
      {
        heading: 'Count the bags',
        body: [
          'On Allegiant, Breeze and Frontier, the lowest price covers one bag that fits under the seat. A carry-on or a checked bag costs extra. Pack light, or add it in before you compare.',
        ],
      },
    ],
  },
  {
    slug: 'best-texas-airports-for-cheap-flights',
    title: 'Which Texas airport has the cheapest flights?',
    metaTitle: 'Best Texas Airports for Cheap Flights, by the Numbers',
    description: 'We counted the fares we’ve found from Texas airports since March. DFW and Houston Bush had the most under $100, and El Paso was the surprise.',
    publishedAt: '2026-06-04',
    updatedAt: UPDATED,
    category: 'All of Texas',
    heroLabel: 'Which Texas airport is cheapest?',
    primaryAirportCodes: ['DFW', 'IAH', 'AUS', 'HOU', 'ELP', 'SAT', 'DAL', 'MFE'],
    relatedLinks: [
      { label: 'All airport guides', href: '/guides' },
      { label: 'Everything we’ve found', href: '/past-deals' },
    ],
    tldr: [
      'DFW and Houston Bush had the most fares under $100.',
      'El Paso was the surprise. More than half of what we found there was under $100.',
      'In all three, the reason is Frontier.',
    ],
    sections: [
      {
        heading: 'What we’ve found since March',
        body: ['We went back through our fares and counted. “Middle price” means half were cheaper and half cost more.'],
        table: {
          headers: ['Airport', 'Fares found', 'Under $100', 'Middle price'],
          rows: [
            ['DFW', '100', '53', '$83'],
            ['Houston (Bush)', '91', '52', '$76'],
            ['Austin', '103', '37', '$119'],
            ['El Paso', '35', '21', '$78'],
            ['Houston (Hobby)', '90', '21', '$117'],
            ['San Antonio', '79', '15', '$165'],
            ['Dallas (Love Field)', '56', '11', '$137'],
            ['McAllen', '54', '6', '$120'],
          ],
        },
        after: [`Round trips up to $350, found between March 8 and ${ON}. We search some airports more than others, so the counts aren’t a perfect race. The middle price is the fairer number to compare.`],
      },
      {
        heading: 'Follow Frontier',
        body: [
          'Frontier flies from DFW, Bush, Austin, San Antonio and El Paso. When we find something for $38 or $44, it’s almost always them.',
          'You’ll pay extra for a carry-on. If you can live out of a backpack for a weekend, those airports are hard to beat.',
        ],
      },
      {
        heading: 'Don’t move for it',
        body: [
          'The best airport is still usually the one near you. A $40 cheaper ticket two hours away isn’t cheaper once you’ve paid for gas and parking.',
          'What helps is knowing your one backup. For Dallas that’s the other Dallas airport, and it’s the same in Houston. In San Antonio it’s Austin. In McAllen it’s Harlingen.',
        ],
      },
    ],
  },
  {
    slug: 'google-flights-checklist-for-texas-deals',
    title: 'Found a cheap flight? Check these five things first',
    metaTitle: 'Google Flights Checklist: 5 Things to Check Before You Book',
    description: 'Before you book a cheap fare, check the airport, the bags, the usual price, who you’re paying and how to cancel. It takes about five minutes.',
    publishedAt: '2026-06-04',
    updatedAt: UPDATED,
    category: 'How to',
    heroLabel: 'Five checks before you book',
    primaryAirportCodes: [],
    relatedLinks: [
      { label: 'Fares we’ve found', href: '/past-deals' },
      { label: 'Airport guides', href: '/guides' },
    ],
    sources: [
      { label: 'Federal rule 14 CFR 259.5: the 24-hour rule', url: 'https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-259/section-259.5', accessedAt: ON },
    ],
    sections: [
      {
        heading: '1. Is it the right airport?',
        body: [
          'Google Flights will show you nearby airports without making a big deal of it. Dallas has two, Houston has two, and the Valley has three. Read the three-letter code before you click. DAL and DFW are 17 miles apart, and you don’t want to find that out the morning you leave.',
          'Check the other end too. Allegiant’s Orlando flight lands in Sanford, for example.',
        ],
      },
      {
        heading: '2. What do the bags cost?',
        body: [
          'A $38 fare on Frontier gets you a seat and a bag that fits under it. A carry-on is extra. Allegiant and Breeze work the same way on their lowest fares.',
          'Google Flights has a bags filter at the top. Set it to what you’re really bringing and the prices will change to match.',
        ],
      },
      {
        heading: '3. What does this trip usually cost?',
        body: [
          'A low number isn’t always a deal. McAllen to Las Vegas for $120 is the normal price we see. McAllen to Orlando for $86 is a good one.',
          'Look for the price note on the results page. For many trips, Google tells you if the price is low, typical or high for those dates. When Google has an average, we show it in our emails too.',
        ],
      },
      {
        heading: '4. Who are you paying?',
        body: [
          'Google sends you somewhere else to book. When the price is the same, pick the airline’s own site. If your flight gets changed or canceled, you’ll be dealing with the airline instead of a travel site in the middle.',
          'Look at the final price on that page before you put in your card. If it jumped, the cheap seats are gone.',
        ],
      },
      {
        heading: '5. Can you still back out?',
        body: [
          'If you book straight with an airline at least a week before the flight, U.S. rules say it has to do one of two things for 24 hours: let you cancel for free, or hold the price before you pay. Airlines pick which one, so check before you put in your card.',
          'Either way you get a day to ask for the time off. Don’t book a hotel you can’t cancel until you have the airline’s confirmation email.',
        ],
      },
    ],
  },
];

/** About 220 words a minute. */
export const readingMinutes = (post: BlogPost) => Math.max(1, Math.round(
  JSON.stringify([post.tldr, post.sections, post.faqs]).replace(/<[^>]+>/g, ' ').replace(/["\[\]{},:]+/g, ' ').split(/\s+/).length / 220,
));
export const publishedBlogPosts = blogPosts.filter((post) => post.status !== 'draft');
export const postsBySlug = new Map(blogPosts.map((post) => [post.slug, post]));

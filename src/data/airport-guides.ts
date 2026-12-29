/**
 * Facts for the airport guides. Fares are not kept here: each page reads those from the database.
 * Airlines and routes were checked on CHECKED against the airport's own list where it publishes one, otherwise Wikipedia.
 * Parking prices appear only when they were read on the airport's or city's own site.
 */
export const CHECKED = 'December 29, 2026';

export interface AirportGuide {
  code: string;
  city: string;
  airport: string;
  /** Opening paragraphs. */
  intro: string[];
  /** Airline, then where it flies nonstop. */
  nonstops: [string, string][];
  routesNote?: string;
  /** Is another airport worth the drive? May contain links. */
  drive: string[];
  parking?: [string, string][];
  parkingNote?: string;
  site: string;
  parkingUrl?: string;
}

const LIST: AirportGuide[] = [
  {
    code: 'MFE', city: 'McAllen', airport: 'McAllen International Airport',
    intro: [
      'Most of the cheap fares we find from McAllen are on Allegiant. It flies to Las Vegas, and to Orlando for part of the year.',
      'Allegiant’s Orlando flight lands at Sanford, a smaller airport north of the city. Check the drive to your hotel before you book.',
    ],
    nonstops: [
      ['Allegiant', 'Las Vegas, and Orlando (Sanford) in season'],
      ['American', 'Dallas/Fort Worth and Phoenix'],
      ['Delta', 'Austin'],
      ['United', 'Houston (Bush)'],
      ['Aerus', 'Monterrey'],
    ],
    drive: [
      'Going to Austin? Check <a href="/guides/hrl">Harlingen</a> first. It’s about 40 miles away, and our lowest Austin fare there was $101 on Southwest. The lowest from McAllen was $139 on Delta.',
      'For Orlando, McAllen has been cheaper than <a href="/guides/bro">Brownsville</a>: $86 against $118. Those are the lowest we’ve found from each.',
    ],
    parkingNote: 'The first 30 minutes are free in the short-term lot. The airport lists its daily rates online.',
    site: 'https://mcallenairport.com/', parkingUrl: 'https://mcallenairport.com/parking.html',
  },
  {
    code: 'HRL', city: 'Harlingen', airport: 'Valley International Airport',
    intro: [
      'Harlingen is the only Valley airport with Southwest. If you’re headed to Austin, Houston or Dallas, look here before you look at McAllen.',
      'Nearly every fare we’ve found from Harlingen has been Southwest to Austin.',
    ],
    nonstops: [
      ['Southwest', 'Austin, Dallas (Love Field) and Houston (Hobby)'],
      ['American', 'Dallas/Fort Worth, and Chicago in season'],
      ['United', 'Houston (Bush)'],
      ['Sun Country', 'Minneapolis and Cancún, both in season'],
      ['Delta', 'Minneapolis in season'],
    ],
    drive: [
      '<a href="/guides/mfe">McAllen</a> is about 40 miles west and <a href="/guides/bro">Brownsville</a> is about 30 miles south. Harlingen has been cheaper for Austin. For Las Vegas or Orlando, check McAllen.',
      'If you’re flying in for South Padre Island, Harlingen is about 42 miles from the beach. We compare all three airports in the <a href="/guides/rio-grande-valley#south-padre">Valley guide</a>.',
    ],
    parking: [['Remote lot', '$11 a day'], ['Close-in lot', '$16 a day']],
    parkingNote: 'The first 30 minutes are free in the remote lot. The close-in lot only takes vehicles up to 75 inches tall, so measure your truck.',
    site: 'https://flythevalley.com/airlines/', parkingUrl: 'https://flythevalley.com/parking/',
  },
  {
    code: 'BRO', city: 'Brownsville', airport: 'Brownsville South Padre Island International Airport',
    intro: [
      'The fare to watch from Brownsville is Breeze to Orlando. The lowest we’ve found was $118 round trip.',
      'It’s also the closest airport to South Padre Island, about 25 miles from the beach.',
    ],
    nonstops: [
      ['Breeze', 'Orlando'],
      ['American', 'Dallas/Fort Worth'],
      ['United', 'Houston (Bush)'],
      ['Aerus', 'Monterrey'],
    ],
    drive: [
      '<a href="/guides/hrl">Harlingen</a> is about 30 miles away and has Southwest. That matters most for Austin: our lowest was $101 from Harlingen and $237 from Brownsville.',
      '<a href="/guides/mfe">McAllen</a> is about 63 miles away. We’ve found Orlando for $86 there, but that’s a longer drive for a $32 difference.',
    ],
    parking: [['Long term', '$8 a day'], ['Short term', '$12 a day']],
    parkingNote: 'The first 30 minutes are free in both lots. Veterans can park free for up to 7 days with a valid ID.',
    site: 'https://flybrownsville.com/flight-info/airlines/', parkingUrl: 'https://flybrownsville.com/parking/',
  },
  {
    code: 'LRD', city: 'Laredo', airport: 'Laredo International Airport',
    intro: [
      'Laredo has one flight that’s cheap again and again: Allegiant to Las Vegas. We’ve seen it as low as $96 round trip.',
      'Everywhere else usually means a connection in Dallas or Houston, and those fares have been $215 and up.',
    ],
    nonstops: [
      ['Allegiant', 'Las Vegas'],
      ['American', 'Dallas/Fort Worth'],
      ['United', 'Houston (Bush)'],
      ['Aerus', 'Monterrey'],
    ],
    drive: [
      '<a href="/guides/sat">San Antonio</a> is about 165 miles up I-35. For Las Vegas, stay home: Laredo’s best fare is $3 more than San Antonio’s.',
      'For Denver it’s a different story. We’ve found $62 from San Antonio and $239 from Laredo. With two or more people going, that can pay for the gas and parking.',
    ],
    parkingNote: 'The airport has two lots, one for short stays and a cheaper one for long trips.',
    site: 'https://flylaredotexas.com/',
  },
  {
    code: 'CRP', city: 'Corpus Christi', airport: 'Corpus Christi International Airport',
    intro: [
      'You’ll connect on almost every trip from Corpus Christi. The nonstops go to Houston and Dallas.',
      'New Orleans is the fare we find most, usually around $200. In April we found Frontier to Denver for $98, but we haven’t seen that one since.',
    ],
    nonstops: [
      ['Southwest', 'Houston (Hobby)'],
      ['American', 'Dallas/Fort Worth'],
      ['United', 'Houston (Bush)'],
    ],
    routesNote: 'The city also lists Frontier. Check its site for current flights.',
    drive: [
      '<a href="/guides/sat">San Antonio</a> is about 150 miles away. It has nonstops to places like Denver, Las Vegas and Orlando, and we find far more fares there.',
      'For a family, price both. For one person on a short trip, the gas and the time will usually eat the savings.',
    ],
    parkingNote: 'Disabled veterans may qualify for free parking. Ask the airport what you’d need to show.',
    site: 'https://www.corpuschristitx.gov/department-directory/airport/',
  },
  {
    code: 'SAT', city: 'San Antonio', airport: 'San Antonio International Airport',
    intro: [
      'Frontier has the lowest fares we find from San Antonio. Denver has been as low as $62 round trip, Orlando $80 and Las Vegas $93.',
      'It’s also a good airport for Mexico. Aeroméxico, Viva and Volaris all fly there nonstop.',
    ],
    nonstops: [
      ['Southwest', '17 cities year-round, including Denver, Las Vegas, Los Angeles, Nashville, Orlando and San Diego'],
      ['Frontier', 'Denver, Las Vegas, Orlando and Phoenix'],
      ['Delta', 'Atlanta, Boston, Detroit, Los Angeles, Minneapolis, New York (JFK) and Salt Lake City'],
      ['American', 'Dallas/Fort Worth, Charlotte, Chicago, Los Angeles, Miami, Phoenix and Washington (National)'],
      ['United', 'Houston, Denver, Chicago, Newark, San Francisco and Washington (Dulles)'],
      ['Viva, Volaris, Aeroméxico', 'Mexico City, Monterrey, Guadalajara, Querétaro and more'],
      ['Also here', 'Alaska to Seattle, Breeze to Memphis and Raleigh'],
    ],
    drive: [
      '<a href="/guides/aus">Austin</a> is about 77 miles away and often has the lower fare. Sometimes the gap is tiny: Denver has been $56 there and $62 here. Sometimes it’s big: New Orleans has been $117 there and $171 here.',
      'We put more of these side by side in <a href="/blog/cheap-flights-from-san-antonio-guide">San Antonio or Austin?</a>',
    ],
    parking: [['Economy (Green lot)', '$10 a day'], ['Long-term garage', '$20 a day'], ['Short-term garage', '$30 a day'], ['Valet', '$37 a day']],
    parkingNote: 'Those are the drive-up prices. The airport says booking ahead gets you its lowest rates.',
    site: 'https://flysanantonio.com/home/flights/nonstop-destinations/', parkingUrl: 'https://flysatparking.com/',
  },
  {
    code: 'AUS', city: 'Austin', airport: 'Austin-Bergstrom International Airport',
    intro: [
      'Austin has a lot of airlines fighting over the same trips, and it shows. More than a third of the fares we’ve found here were under $100 round trip.',
      'Frontier has been $56 to Denver, Las Vegas and Orlando. Allegiant has been $88 to Des Moines and $94 to Asheville.',
    ],
    nonstops: [
      ['Southwest', 'More than 45 cities, the most of any airline here'],
      ['Delta', 'More than 25 cities, including McAllen, New York (JFK), Orlando and Seattle'],
      ['American', 'Dallas/Fort Worth, Charlotte, Chicago, Los Angeles, Miami, New York (JFK) and more'],
      ['United', 'Houston, Chicago, Denver, Los Angeles, Newark, San Francisco and Washington (Dulles)'],
      ['Frontier', 'Atlanta, Denver, Las Vegas, Orlando and Phoenix'],
      ['Allegiant', 'Cincinnati, Des Moines, Grand Rapids and Provo, plus Asheville and others in season'],
      ['Overseas', 'London on British Airways, Amsterdam on KLM, Frankfurt on Lufthansa'],
    ],
    drive: [
      'If you live in Austin, you’ll rarely need to leave. Of the 14 cities we’ve found from both Austin and <a href="/guides/sat">San Antonio</a>, Austin had the lower fare to 13.',
      'Coming from <a href="/guides/grk">Killeen</a>? It’s about 76 miles, and usually worth pricing.',
    ],
    parking: [['Economy lots', '$14 a day']],
    parkingNote: 'The garages cost more. Check the airport’s site for what’s open and what it costs on your dates.',
    site: 'https://www.flyaustin.com/', parkingUrl: 'https://www.flyaustin.com/news/advisory-economy-parking-rate-changes-austin-bergstrom-international-airport-go-effect-may-12',
  },
  {
    code: 'IAH', city: 'Houston', airport: 'George Bush Intercontinental Airport',
    intro: [
      'People think of Bush as the expensive Houston airport. In our fares it’s been the cheap one. More than half of what we’ve found here was under $100 round trip.',
      'That’s mostly Frontier. We’ve seen $38 to Atlanta, $38 to Miami and $62 to Denver.',
    ],
    nonstops: [
      ['United', 'Its Houston hub, with the most flights in the city and most of the long international ones'],
      ['Frontier', 'The one to check first for Atlanta, Miami, Orlando and Denver'],
      ['Others', 'American, Delta, JetBlue, and airlines from Mexico, Europe, Asia and the Middle East'],
    ],
    drive: [
      '<a href="/guides/hou">Hobby</a> is about 31 miles across town. Check it for Austin, Boston and Minneapolis, where it’s had our lower fares.',
      'We put the two airports side by side in <a href="/blog/iah-vs-hou-cheap-flights-from-houston">Bush or Hobby?</a>',
    ],
    parking: [['Terminal garages', '$25 a day']],
    parkingNote: 'The ecopark lots cost less and have a free shuttle.',
    site: 'https://www.fly2houston.com/iah/', parkingUrl: 'https://www.fly2houston.com/iah/parking/terminal-parking',
  },
  {
    code: 'HOU', city: 'Houston', airport: 'William P. Hobby Airport',
    intro: [
      'Hobby is mostly Southwest. It’s smaller than Bush and a lot closer to downtown.',
      'The surprise is Allegiant, which has been $80 to Asheville and $87 to Des Moines. Southwest’s best have been $83 to Austin and $97 to Miami.',
    ],
    nonstops: [
      ['Southwest', 'More than 50 cities, plus Cancún, Belize City, San José del Cabo and other beach trips'],
      ['Allegiant', 'Provo and Gulf Shores, plus Asheville, Des Moines and Knoxville in season'],
      ['Delta', 'Atlanta'],
      ['American', 'Dallas/Fort Worth'],
      ['Sun Country', 'Minneapolis in season'],
    ],
    drive: [
      'Before you book Atlanta, Miami, Orlando or Chicago from Hobby, look at <a href="/guides/iah">Bush</a>. Frontier has been $59 to $137 cheaper there.',
      'Frontier charges for a carry-on and Southwest doesn’t. If you’re bringing one, add that before you decide.',
    ],
    parking: [['Terminal garages', '$24 a day']],
    parkingNote: 'The ecopark lot costs less and has a free shuttle.',
    site: 'https://www.fly2houston.com/hou/', parkingUrl: 'https://www.fly2houston.com/hou/parking/terminal-parking',
  },
  {
    code: 'DFW', city: 'Dallas', airport: 'Dallas Fort Worth International Airport',
    intro: [
      'DFW is one of the two best airports in Texas for fares under $100. Houston Bush is the other.',
      'It’s American’s biggest hub, but the lowest prices are on Frontier. We’ve seen $38 round trip to Las Vegas, Denver, Miami and Atlanta.',
    ],
    nonstops: [
      ['American', 'Well over 200 cities, including most of the small Texas airports on this site'],
      ['Frontier', 'The one to check first for Atlanta, Denver, Las Vegas, Miami and New Orleans'],
      ['Others', 'Alaska, Delta, JetBlue, United, and airlines from Europe, Asia and Mexico'],
    ],
    drive: [
      '<a href="/guides/dal">Love Field</a> is about 17 miles away. We’ve found six cities from both airports, and DFW had the lower fare to five of them.',
      'The one exception was San Antonio. See the numbers in <a href="/blog/dfw-vs-dal-which-dallas-airport-is-cheaper">DFW or Love Field?</a>',
    ],
    parkingNote: 'You can park at the terminal, or save money in the Express and Remote lots and ride a shuttle. Prices change, so check your dates.',
    site: 'https://www.dfwairport.com/explore/plan/airlines/', parkingUrl: 'https://www.dfwairport.com/park/',
  },
  {
    code: 'DAL', city: 'Dallas', airport: 'Dallas Love Field',
    intro: [
      'Love Field is close to downtown and easy to get through. It’s mostly Southwest, with Delta flying to Atlanta.',
      'It isn’t always the cheap one, though. Our lowest fares here have been $71 to New Orleans and $97 to Atlanta. DFW has beaten both.',
    ],
    nonstops: [
      ['Southwest', 'More than 55 cities, including Amarillo, El Paso, Harlingen, Lubbock and Midland'],
      ['Delta', 'Atlanta'],
      ['JSX', 'Small jets to Las Vegas, Houston, Miami and a few others'],
    ],
    drive: [
      '<a href="/guides/dfw">DFW</a> is about 17 miles away. If you travel with just a backpack, check Frontier there first.',
      'If you’re bringing a carry-on, compare again. Southwest includes one and Frontier charges for it.',
    ],
    parkingNote: 'Love Field has garages next to the terminal. Check the prices and which ones are open before you leave the house.',
    site: 'https://www.dallas-lovefield.com/', parkingUrl: 'https://www.dallas-lovefield.com/passenger-services/parking-and-transportation/garages-valet',
  },
  {
    code: 'ELP', city: 'El Paso', airport: 'El Paso International Airport',
    intro: [
      'El Paso has some of the best cheap fares in Texas, and Frontier is the reason. We’ve found $43 to Las Vegas and $44 to Denver, round trip.',
      'More than half the fares we’ve found from here were under $100. McAllen and San Antonio aren’t close to that.',
    ],
    nonstops: [
      ['Southwest', 'Austin, Dallas (Love Field), Denver, Houston (Hobby), Las Vegas, Los Angeles, Phoenix, San Antonio and San Diego'],
      ['Frontier', 'Denver and Las Vegas'],
      ['American', 'Dallas/Fort Worth, Chicago, Los Angeles and Phoenix'],
      ['United', 'Denver, Houston (Bush) and Chicago'],
      ['Delta', 'Atlanta'],
      ['Alaska', 'Seattle'],
    ],
    drive: [
      'The next Texas airport on this list is <a href="/guides/maf">Midland</a>, almost 300 miles away. Stay home.',
      'If a trip looks too expensive, try pricing it in two parts through Denver or Las Vegas. Leave plenty of time between flights, because separate tickets don’t protect you if the first one is late.',
    ],
    parking: [['Long term', '$9 a day'], ['West lot', '$10 a day'], ['Short term', '$17 a day']],
    parkingNote: 'There’s also a small fee per visit, up to $1.99. The first 10 minutes are free.',
    site: 'https://elpasointernationalairport.com/', parkingUrl: 'https://elpasointernationalairport.com/parking-and-transportation/parking/short-and-long-term/',
  },
  {
    code: 'AMA', city: 'Amarillo', airport: 'Rick Husband Amarillo International Airport',
    intro: [
      'The best fare we’ve found from Amarillo is Southwest to Austin, $97 round trip. It’s usually closer to $127.',
      'Denver and Dallas cost more than you’d expect for how close they are. We’ve seen $198 and $172 at the lowest.',
    ],
    nonstops: [
      ['Southwest', 'Austin, Dallas (Love Field) and Las Vegas, plus Houston (Hobby) in season'],
      ['American', 'Dallas/Fort Worth'],
      ['United', 'Denver and Houston (Bush)'],
    ],
    drive: [
      '<a href="/guides/lbb">Lubbock</a> is about 126 miles south. It’s had much better Denver fares, as low as $117.',
      'For one person that’s about $80 saved for four hours of driving. For a family it starts to make sense.',
    ],
    parkingNote: 'You can choose a covered garage or two outdoor lots. The city lists the prices on its airport page.',
    site: 'https://www.amarillo.gov/',
  },
  {
    code: 'LBB', city: 'Lubbock', airport: 'Lubbock Preston Smith International Airport',
    intro: [
      'Denver is the trip to watch from Lubbock. We’ve found it for $117 round trip again and again.',
      'Dallas has been $117 too. That’s hard to beat once you’ve paid for gas on a 300 mile drive.',
    ],
    nonstops: [
      ['Southwest', 'Austin, Dallas (Love Field), Denver, Houston (Hobby) and Las Vegas'],
      ['American', 'Dallas/Fort Worth and Phoenix'],
      ['United', 'Denver and Houston (Bush)'],
    ],
    drive: [
      '<a href="/guides/ama">Amarillo</a> is about 126 miles north and <a href="/guides/maf">Midland</a> is about 137 miles south. Lubbock has had lower fares than either, so we’d start here.',
      'Amarillo’s Austin fare is the exception. We’ve found it for $97.',
    ],
    parkingNote: 'The airport has short-term, long-term and covered parking. Check the city’s site for prices.',
    site: 'https://ci.lubbock.tx.us/departments/airport',
  },
  {
    code: 'MAF', city: 'Midland / Odessa', airport: 'Midland International Air and Space Port',
    intro: [
      'We’ll be honest: Midland is a hard airport for cheap flights. We’ve only found a handful of good ones since March.',
      'The best was Southwest to Austin for $177. Los Angeles on United has been $235.',
    ],
    nonstops: [
      ['Southwest', 'Austin, Dallas (Love Field), Denver, Houston (Hobby) and Las Vegas'],
      ['American', 'Dallas/Fort Worth and Phoenix'],
      ['United', 'Denver and Houston (Bush)'],
    ],
    drive: [
      '<a href="/guides/lbb">Lubbock</a> is about 137 miles north and it’s been cheaper. Denver from there has been $117.',
      'Sign up even if you fly from Midland. Your email includes good fares from airports near you, and we skip the weeks when there’s nothing worth sending.',
    ],
    parking: [['P5 remote economy', '$10 a day'], ['P2 and P4 economy', '$12 a day'], ['C2 remote covered', '$14 a day'], ['P1 and P3 close-in', '$17 a day'], ['C1 covered', '$20 a day']],
    parkingNote: 'The first 30 minutes are free in every lot.',
    site: 'https://www.flymaf.com/', parkingUrl: 'https://www.flymaf.com/flight-information/parking.html',
  },
  {
    code: 'GRK', city: 'Killeen', airport: 'Killeen Regional Airport',
    intro: [
      'Killeen has one airline and one nonstop: American to Dallas/Fort Worth. Every other trip connects there.',
      'It’s easy to use if you’re near Fort Hood, but you pay for that. The best fare we’ve found was $161 to New York, and most have been over $200.',
    ],
    nonstops: [['American', 'Dallas/Fort Worth']],
    drive: [
      'Always price <a href="/guides/aus">Austin</a>, about 76 miles south. We’ve found New Orleans for $117 there and $218 from Killeen.',
      'Killeen’s long-term parking tops out at $54 a week, and the drive is short. For one person on a long trip, that can close the gap.',
    ],
    parking: [['Long term', '$9 a day, $54 a week'], ['Short term', '$12 a day']],
    parkingNote: 'The first 30 minutes are free in both lots.',
    site: 'https://flygrk.com/', parkingUrl: 'https://flygrk.com/parking/',
  },
  {
    code: 'TYR', city: 'Tyler', airport: 'Tyler Pounds Regional Airport',
    intro: [
      'Tyler has one airline and one nonstop: American to Dallas/Fort Worth. Every other trip connects there.',
      'The best fare we’ve found from here is Miami for $166 round trip. Most of the others have been over $200.',
    ],
    nonstops: [['American', 'Dallas/Fort Worth']],
    drive: [
      'You’re about 100 miles from <a href="/guides/dal">Love Field</a> and a little farther from <a href="/guides/dfw">DFW</a>. Price both before you book from Tyler. We’ve found Miami from DFW for $38.',
      'If you’re going alone and only for a few days, count the gas and the parking. The Tyler flight may still be the easier trip.',
    ],
    parkingNote: 'The airport has a map of its lots online. Call or check its site for prices.',
    site: 'https://flytyler.com/', parkingUrl: 'https://flytyler.com/at-the-airport/parking-terminal-map',
  },
  {
    code: 'GGG', city: 'Longview', airport: 'East Texas Regional Airport',
    intro: [
      'American flies from Longview to Dallas/Fort Worth, and that’s the only nonstop.',
      'We haven’t found many good fares here. The lowest was Austin for $217 round trip, and Denver has been $269.',
    ],
    nonstops: [['American', 'Dallas/Fort Worth']],
    drive: [
      '<a href="/guides/tyr">Tyler</a> is about 46 miles away and has had slightly lower fares. It’s the same airline and the same connection, so check both.',
      'For a bigger trip, look at <a href="/guides/dal">Love Field</a>, about 139 miles away, or <a href="/guides/dfw">DFW</a>, about 155 miles. We’ve found Denver from DFW for $38.',
    ],
    parkingNote: 'Check the airport’s site for parking before you go.',
    site: 'https://flyggg.com/',
  },
  {
    code: 'ABI', city: 'Abilene', airport: 'Abilene Regional Airport',
    intro: [
      'The fare we keep finding from Abilene is Houston on United, for $169 round trip.',
      'You can also get to Denver, Dallas and Phoenix without a stop, which is more than most airports this size have.',
    ],
    nonstops: [
      ['American', 'Dallas/Fort Worth and Phoenix'],
      ['United', 'Houston (Bush) and Denver'],
    ],
    drive: [
      '<a href="/guides/dfw">DFW</a> is about 174 miles away. We’ve found far more cheap fares there, including Denver for $38 against $199 from Abilene.',
      'With a family, that can be worth the drive. For one person, compare the gas and parking first.',
    ],
    parkingNote: 'Check with the airport for current parking prices.',
    site: 'https://www.abilenetx.gov/',
  },
];

export const AIRPORT_GUIDES: Record<string, AirportGuide> = Object.fromEntries(LIST.map((guide) => [guide.code, guide]));

export const AIRPORT_NAMES: Record<string, string> = {
  MFE: 'McAllen', HRL: 'Harlingen', BRO: 'Brownsville', LRD: 'Laredo', CRP: 'Corpus Christi',
  SAT: 'San Antonio', AUS: 'Austin', IAH: 'Houston (IAH)', HOU: 'Houston (Hobby)',
  DFW: 'Dallas (DFW)', DAL: 'Dallas (Love)', ELP: 'El Paso', LBB: 'Lubbock',
  AMA: 'Amarillo', MAF: 'Midland', GRK: 'Killeen', TYR: 'Tyler', GGG: 'Longview', ABI: 'Abilene'
};

/**
 * The Texas airports within about 160 miles of each one (roughly a three hour drive), closest first.
 * The two Dallas airports always go together. El Paso has none that close.
 */
const NEARBY: Record<string, string[]> = {
  MFE: ['HRL', 'BRO', 'CRP', 'LRD'], HRL: ['BRO', 'MFE', 'CRP', 'LRD'], BRO: ['HRL', 'MFE', 'CRP'],
  LRD: ['MFE', 'CRP', 'HRL', 'SAT'], CRP: ['HRL', 'MFE', 'LRD', 'BRO', 'SAT'],
  SAT: ['AUS', 'GRK', 'CRP', 'LRD'], AUS: ['GRK', 'SAT', 'IAH', 'HOU'], GRK: ['AUS', 'SAT', 'DFW', 'DAL', 'ABI'],
  IAH: ['HOU', 'AUS'], HOU: ['IAH', 'AUS'],
  DFW: ['DAL', 'TYR', 'GRK', 'GGG', 'ABI'], DAL: ['DFW', 'TYR', 'GGG', 'GRK', 'ABI'],
  TYR: ['GGG', 'DAL', 'DFW'], GGG: ['TYR', 'DAL', 'DFW'],
  ABI: ['GRK', 'LBB', 'MAF', 'DFW', 'DAL'], LBB: ['AMA', 'MAF', 'ABI'], AMA: ['LBB'], MAF: ['LBB', 'ABI'],
  ELP: [],
};

/** This airport and the ones near it. This powers the 'Regional' alert scope. */
export function getClusterAirports(origin: string): string[] {
  const code = origin.toUpperCase();
  return [code, ...(NEARBY[code] ?? [])];
}

/** The name people use for an airport. Dallas and Houston have two, so those say which. */
export function shortName(code: string): string {
  const pairs: Record<string, string> = { IAH: 'Houston Bush', HOU: 'Houston Hobby', DFW: 'DFW', DAL: 'Dallas Love Field' };
  return pairs[code] ?? AIRPORT_NAMES[code] ?? code;
}

/** "McAllen, Harlingen and Laredo": every airport this person's emails cover, theirs first. */
export function coveredNames(origin: string): string {
  const names = getClusterAirports(origin).map(shortName);
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
}

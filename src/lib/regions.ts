export const AIRPORT_NAMES: Record<string, string> = {
  MFE: 'McAllen', HRL: 'Harlingen', BRO: 'Brownsville', LRD: 'Laredo', CRP: 'Corpus Christi',
  SAT: 'San Antonio', AUS: 'Austin', IAH: 'Houston (IAH)', HOU: 'Houston (Hobby)',
  DFW: 'Dallas (DFW)', DAL: 'Dallas (Love)', ELP: 'El Paso', LBB: 'Lubbock',
  AMA: 'Amarillo', MAF: 'Midland', GRK: 'Killeen', TYR: 'Tyler', GGG: 'Longview', ABI: 'Abilene'
};

const REGIONAL_CLUSTERS: Record<string, string[]> = {
  'RGV': ['MFE', 'HRL', 'BRO', 'CRP'],
  'CENTRAL': ['SAT', 'AUS', 'LRD', 'GRK', 'ABI'],
  'HOUSTON': ['IAH', 'HOU', 'CRP'],
  'DALLAS': ['DFW', 'DAL', 'TYR', 'GGG'],
  'WEST': ['ELP', 'MAF', 'LBB', 'AMA']
};

/**
 * Returns a list of airports that should be considered "nearby" for a given origin.
 * This powers the 'Regional' alert scope.
 */
export function getClusterAirports(origin: string): string[] {
  const originUpper = origin.toUpperCase();
  const clusters = Object.values(REGIONAL_CLUSTERS).filter(c => c.includes(originUpper));
  // Flatten and unique
  const nearby = Array.from(new Set(clusters.flat()));
  return nearby.length > 0 ? nearby : [originUpper];
}

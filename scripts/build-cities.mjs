import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const cities = require('all-the-cities');

// Region names for the countries where GeoNames codes are verified against their largest cities.
const US = { AL:'Alabama',AK:'Alaska',AZ:'Arizona',AR:'Arkansas',CA:'California',CO:'Colorado',CT:'Connecticut',DE:'Delaware',DC:'District of Columbia',FL:'Florida',GA:'Georgia',HI:'Hawaii',ID:'Idaho',IL:'Illinois',IN:'Indiana',IA:'Iowa',KS:'Kansas',KY:'Kentucky',LA:'Louisiana',ME:'Maine',MD:'Maryland',MA:'Massachusetts',MI:'Michigan',MN:'Minnesota',MS:'Mississippi',MO:'Missouri',MT:'Montana',NE:'Nebraska',NV:'Nevada',NH:'New Hampshire',NJ:'New Jersey',NM:'New Mexico',NY:'New York',NC:'North Carolina',ND:'North Dakota',OH:'Ohio',OK:'Oklahoma',OR:'Oregon',PA:'Pennsylvania',RI:'Rhode Island',SC:'South Carolina',SD:'South Dakota',TN:'Tennessee',TX:'Texas',UT:'Utah',VT:'Vermont',VA:'Virginia',WA:'Washington',WV:'West Virginia',WI:'Wisconsin',WY:'Wyoming' };
const CA = { '01':'Alberta','02':'British Columbia','03':'Manitoba','04':'New Brunswick','05':'Newfoundland and Labrador','07':'Nova Scotia','08':'Ontario','09':'Prince Edward Island','10':'Quebec','11':'Saskatchewan','12':'Yukon','13':'Northwest Territories','14':'Nunavut' };
const AU = { '01':'Australian Capital Territory','02':'New South Wales','03':'Northern Territory','04':'Queensland','05':'South Australia','06':'Tasmania','07':'Victoria','08':'Western Australia' };
const GB = { ENG:'England', SCT:'Scotland', WLS:'Wales', NIR:'Northern Ireland' };
const PK = { '02':'Balochistan','03':'Khyber Pakhtunkhwa','04':'Punjab','05':'Sindh','06':'Azad Kashmir','07':'Gilgit-Baltistan','08':'Islamabad Capital Territory' };
const REGIONS = { US, CA, AU, GB, PK };
const regionOf = (c) => REGIONS[c.country]?.[c.adminCode] || '';

const rows = cities
  .map((c) => [c.name, c.country, +c.loc.coordinates[1].toFixed(3), +c.loc.coordinates[0].toFixed(3), c.population, regionOf(c)])
  .sort((a, b) => b[4] - a[4]);
fs.writeFileSync('site/data/cities.json', JSON.stringify(rows));
console.log(rows.length, 'cities', (fs.statSync('site/data/cities.json').size / 1e6).toFixed(1) + 'MB');

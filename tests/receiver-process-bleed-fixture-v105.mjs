import {fixtureV104,stockV104} from './receiver-bleed-fixture-v104.mjs';
import {fixtureV102} from './receiver-fixture-v102.mjs';
export {stockV104 as stockV105};
export function fixtureV105(){const s=fixtureV104(),pair=fixtureV102().elements.find(e=>e.id==='pair');s.elements.push({...pair,x:40,y:90,w:200,h:64,zIndex:4});return s;}

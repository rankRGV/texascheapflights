import sharp from 'sharp';
import {writeFileSync} from 'node:fs';
const navy='#03142c',gold='#d4a843';
const mark=`<path fill="${gold}" d="M245 295H342V356L348 364L362 365L368 371L388 372L398 379L405 377L419 383L426 379L441 384Q470 371 479 375L512 389Q518 390 517 397V438L533 459Q536 464 534 477L535 498L526 519L507 537L493 543L487 551L479 552L476 560L460 565L448 581L435 585L432 592L424 596L420 610L413 614L406 625L403 647L410 677L404 688L397 687L384 673L365 670L344 660L339 649L333 644L328 619L317 609L298 576L287 564L265 560L257 563L250 576L242 582L206 559Q194 552 189 529L183 510L136 453Q132 442 139 441H245Z"/><path fill="${navy}" d="M310 438L322 430L412 442Q469 399 481 412Q491 423 436 465L406 562L395 570L391 568L394 491Q301 539 293 538L278 533L303 517L281 502L290 496L322 502L377 467Z"/>`;
const texas=`<path fill-rule="evenodd" d="M573 361H723V405H673V543H624V405H573ZM740 361H867V404H789V431H860V472H789V500H869V543H740ZM878 361H939L975 412L1012 361H1072L1004 451L1064 543H1012L974 490L937 543H877L945 451ZM1071 543L1137 361H1190L1258 543H1211L1200 516H1128L1118 543ZM1142 476H1185L1163 418ZM1260 517L1287 482Q1314 506 1342 503Q1365 500 1346 485C1321 473 1264 474 1264 418C1264 355 1345 340 1399 385L1373 418Q1343 397 1321 403Q1308 410 1323 420C1343 430 1404 432 1404 488C1404 551 1325 565 1260 517Z"/>`;
const letters={
 C:'M48 11L38 21C26 6 14 17 14 28S26 50 38 35L48 45C31 66 0 56 0 28S31 -10 48 11Z',
 H:'M0 0H14V21H34V0H48V56H34V35H14V56H0Z',
 E:'M0 0H41V13H14V22H38V34H14V43H42V56H0Z',
 A:'M0 56L22 0H37L59 56H43L40 47H19L16 56ZM23 35H36L29 17Z',
 P:'M0 0H25C55 0 55 39 25 39H14V56H0ZM14 13V26H24C35 26 35 13 24 13Z',
 F:'M0 0H42V13H14V23H39V36H14V56H0Z',
 L:'M0 0H14V43H40V56H0Z',I:'M0 0H14V56H0Z',
 G:'M49 9L40 20C26 7 14 16 14 28S26 48 38 41V34H27V23H51V48C31 65 0 56 0 28S32 -8 49 9Z',
 T:'M0 0H47V13H31V56H16V13H0Z',
 S:'M0 48L8 37Q21 47 29 43C41 36 1 40 2 17C3 0 25 -7 45 8L37 18Q23 9 18 14C9 22 48 19 47 39C47 57 22 63 0 48Z'};
const sub=[...'CHEAPFLIGHTS'].map((c,i)=>`<path transform="translate(${[573,648,724,785,865,963,1031,1091,1133,1214,1287,1355][i]} 571)" fill-rule="evenodd" d="${letters[c]}"/>`).join('');
const svg=(light,icon=false)=>Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${icon?512:1280}" height="${icon?512:400}" viewBox="${icon?'79 235 512 512':'130 291 1280 400'}">${icon?'<rect x="79" y="235" width="512" height="512" rx="110" fill="'+navy+'"/>':''}${mark}${icon?'':`<g fill="${light?navy:'#fff'}">${texas}</g><g fill="${light?'#92400e':gold}">${sub}</g>`}</svg>`);
for(const light of [true,false]){
 const src=svg(light);
 writeFileSync(light?'public/logo-light.svg':'public/logo.svg',src);
 await sharp(src).png().toFile(light?'public/logo-light.png':'public/logo.png');
}
await sharp(svg(false)).webp({lossless:true}).toFile('public/logo.webp');
await sharp(svg(false)).png().toFile('public/logo-dark.png');
await sharp(svg(false,true)).png().toFile('public/favicon.png');
const icon=await sharp(svg(false,true)).resize(64).png().toBuffer();
const header=Buffer.from('00000100010040400000010020000000000016000000','hex');
header.writeUInt32LE(icon.length,14);
writeFileSync('public/favicon.ico',Buffer.concat([header,icon]));
const small=await sharp(svg(false)).resize(480).png().toBuffer();
const lightSmall=await sharp(svg(true)).resize(480).png().toBuffer();
writeFileSync('src/lib/trip-logo.mjs',`export const tripLogo = 'data:image/png;base64,${small.toString('base64')}';\nexport const lightLogo = 'data:image/png;base64,${lightSmall.toString('base64')}';\n`);

if (process.argv.includes('--profile')) await sharp(svg(false,true)).flatten({background:navy}).resize(1080).png().toFile('private-reels/TCF-Gold.png');

// Run with node scripts/app-icons.mjs after updating the brand mark.
import sharp from "sharp";
import {writeFile} from "node:fs/promises";

function icon(radius,scale=1){
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="clay" x2=".65" y2="1">
      <stop stop-color="#ce6844"/><stop offset=".55" stop-color="#a1442b"/><stop offset="1" stop-color="#73291f"/>
    </linearGradient>
    <linearGradient id="paper" x2="0" y2="1">
      <stop stop-color="#fffef6"/><stop offset="1" stop-color="#ffead0"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="${radius}" fill="url(#clay)"/>
  <g transform="translate(256 256) scale(${scale}) translate(-256 -256)">
    <circle cx="256" cy="157" r="55" fill="#ffbf62"/>
    <path fill="#ffcf94" d="M71 215Q71 204 82 204H94V339Q94 351 106 352Q192 356 232 393Q169 372 84 378Q71 379 71 365Z"/>
    <path fill="#ffcf94" transform="translate(512 0) scale(-1 1)" d="M71 215Q71 204 82 204H94V339Q94 351 106 352Q192 356 232 393Q169 372 84 378Q71 379 71 365Z"/>
    <path fill="url(#paper)" d="M115 169Q115 156 129 159Q197 172 245 235V373Q191 334 125 331Q115 331 115 320Z"/>
    <path fill="url(#paper)" transform="translate(512 0) scale(-1 1)" d="M115 169Q115 156 129 159Q197 172 245 235V373Q191 334 125 331Q115 331 115 320Z"/>
  </g>
</svg>`;
}

await writeFile("app/icon.svg",icon(114)+"\n");
for(const [name,size,radius,scale] of [
  ["apple",180,0,1],["192",192,114,1],["512",512,114,1],["maskable",512,0,.88]
]){
  await sharp(Buffer.from(icon(radius,scale)),{density:288}).resize(size).png().toFile("public/gather-sun-"+name+".png");
}

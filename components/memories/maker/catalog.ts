import type {Design} from "./model";

export const categories=["Photo Books","Calendars","Hats","Duvets & Bedding","Mugs, Totes & Decor","Mats","Shirts"] as const;
type Mode="flipbook"|"calendar_flip"|"textile_bleed"|"zone_embroidery"|"wrap_3d"|"flat_print";
const families={
  shirt:[6,"textile_bleed","Heavyweight cotton",400],
  book:[0,"flipbook","Gift box",500],calendar:[1,"calendar_flip","Heavy stock",350],
  mat:[5,"textile_bleed","Bound edges",350],
  hat:[2,"zone_embroidery","Raised stitching",400],bedding:[3,"textile_bleed","Premium fabric",1200],
  mug:[4,"wrap_3d","Gift box",250],tote:[4,"textile_bleed","Lined",450],decor:[4,"flat_print","Large",1500]
} as const satisfies Record<string,readonly [number,Mode,string,number]>;
export type Product=keyof typeof families;
export const productIds=Object.keys(families) as Product[];
const sides=["Front","Back"];
function spec<T extends string>(typeId:T,product:Product,label:string,basePrice:number,height:number,
  allowedZones=["Front"],includedUnits=1,extraUnitPrice=0){
  const [category,mode,upgrade,delta]=families[product];
  const editorMode:Mode=typeId==="poster"?"flat_print":mode;
  return {typeId,product,label,basePrice,height,allowedZones,includedUnits,extraUnitPrice,editorMode,upgrade,delta,category:categories[category]};
}
const book=["Cover","Page"];
const month=["Month"];
export const materials=[
  spec("neoprene","mat","Neoprene desk mat",1999,444),
  spec("coir","mat","Coir doormat",2499,625),
  spec("rubber","mat","Rubber entrance mat",2999,667),
  spec("microfiber","mat","Microfiber floor mat",2299,600)
];
export type Material=typeof materials[number]["typeId"];
export const dimensions:Record<Material,string>={
  neoprene:"90 × 40 cm",coir:"80 × 50 cm",rubber:"90 × 60 cm",microfiber:"100 × 60 cm"
};
export const catalog=[
  spec("hardcover","book","Hardcover Lay-Flat",3499,1200,book,20,125),
  spec("linen","book","Linen Keepsake Book",4999,1000,book,20,175),
  spec("softcover","book","Softcover Photobook",2299,780,book,16,95),
  spec("pocket","book","Pocket Brag Book",1299,1400,book,10,65),
  spec("wall","calendar","Spiral Wall Calendar",2499,1200,month,12,150),
  spec("desk","calendar","Standing Desk Easel",1999,730,month,12,125),
  spec("fridge","calendar","Magnetic Fridge Calendar",1499,1500,month,12,100),
  spec("poster","calendar","Year-at-a-Glance Poster",1299,1414,["Year"],12),
  spec("dad","hat","Dad Hat",2099,510,sides),
  spec("cap","hat","Structured Baseball Cap",2399,590,["Front","Side","Back"]),
  spec("trucker","hat","Trucker Hat",2199,620,["Front","Side"]),
  spec("bucket","hat","Bucket Hat",2599,440,sides),
  spec("beanie","hat","Knit Beanie",1899,400),
  spec("visor","hat","Sun Visor",1699,310),
  spec("duvet","bedding","Duvet Cover",7999,1100,sides),
  spec("comforter","bedding","Comforter",9999,1050),
  spec("shams","bedding","Sham/Pillowcase Set",2999,680,["Left","Right"]),
  spec("throw","bedding","Throw Blanket",4499,1350),
  spec("classic","mug","Classic Mug",1699,880,sides),
  spec("latte","mug","Latte Mug",2099,1150,sides),
  spec("camp","mug","Enamel Camp Mug",1899,740,sides),
  spec("gusset","tote","Gusseted Tote",2199,1200,sides),
  spec("crossbody","tote","Crossbody Bag",3499,800,sides),
  spec("framed","decor","Framed Print",2999,1250),
  spec("canvas","decor","Canvas Wrap",3999,1000),
  spec("crew","shirt","Crew neck T-shirt",1999,1200,sides),
  spec("longsleeve","shirt","Long sleeve T-shirt",2499,1200,sides),
  ...materials
];
export type Spec=typeof catalog[number];
export type TypeId=Spec["typeId"];
export const lookup=(id:TypeId)=>catalog.find(t=>t.typeId===id)!;
export const defaultSpec=(product:Product)=>catalog.find(t=>t.product===product)!;
export const bookSizes=[25,50,100];
export const maxPages=100;
export function bookPrice(spec:Spec,units:number){
  return spec.basePrice+Math.max(0,units-spec.includedUnits)*spec.extraUnitPrice;
}
export function quote(design:Design){
  const t=lookup(design.typeId);
  const units=t.product==="book"?design.pages.length-1:t.typeId==="poster"?12:t.product==="calendar"?design.pages.length:1;
  const extras=Math.max(0,units-t.includedUnits);
  const surcharge=extras*t.extraUnitPrice;
  const price=t.basePrice+surcharge+(design.upgraded?t.delta:0);
  return {units,extras,surcharge,price};
}

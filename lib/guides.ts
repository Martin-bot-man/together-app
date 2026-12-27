export const guides = [
  {place:"Diani Beach, KE", photo:"coast.webp", title:"A slower stretch of coast",
   ideas:["Start with a barefoot walk along Diani Beach.", "Meet for a seafood lunch and watch the dhows from shore."],
   tags:/beach|ocean|seafood|relax|swim|coast|water|snorkel/i},
  {place:"Nairobi, KE", photo:"nairobi.jpg", title:"Forest trails and city lights",
   ideas:["Ride the designated cycling paths in Karura Forest.", "Spend the afternoon exploring Nairobi National Museum."],
   tags:/nairobi|wildlife|museum|safari|bik|cycl|nightlife/i},
  {place:"Nyeri, KE", photo:"forest.webp", title:"A highland weekend",
   ideas:["Plan a guided walk in the Aberdares.", "Leave an afternoon free for a coffee farm visit near Nyeri."],
   tags:/walk|hik|mountain|forest|camp|nature|trek|coffee/i},
  {place:"Barcelona, ES", photo:"barcelona.webp", title:"A table in the old town",
   ideas:["Follow the Gothic Quarter’s lanes to Plaça de Sant Jaume.", "Share tapas in El Born and walk to the waterfront."],
   tags:/art\b|architect|histor|food|culture|music|europe|tapas|barcelona/i},
  {place:"Mombasa, KE", photo:"sailing.webp", title:"Old Town to the ocean",
   ideas:["Start at Fort Jesus and explore the streets of Old Town.", "Try Swahili dishes together before a walk on Nyali Beach."],
   tags:/mombasa|sail|swahili|old town|fort jesus/i},
];

export function recommendations(bio: string) {
  return [...guides].sort((a,b) => Number(b.tags.test(bio))-Number(a.tags.test(bio)));
}

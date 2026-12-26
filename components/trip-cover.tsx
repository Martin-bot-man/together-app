import Image from "next/image";

const covers: Record<string, string> = {
  barcelona: "Friends walking beneath a stone bridge in Barcelona’s Gothic Quarter",
  forest: "Two travelers beside a campfire outside a wooden cabin in Nyeri",
  coast: "A dhow sailing past palm trees on Diani Beach",
};

export function TripCover({ id, hero = false }: { id: string; hero?: boolean }) {
  if (!Object.hasOwn(covers, id)) return null;
  return (
    <Image
      className={"trip-cover cover-" + id}
      src={"/trips/" + id + ".webp"}
      alt={covers[id]}
      fill
      sizes={hero
        ? "(max-width: 720px) 100vw, (max-width: 1400px) 80vw, 1048px"
        : "(max-width: 720px) 100vw, (max-width: 1100px) 44vw, 340px"}
      loading={hero ? "eager" : "lazy"}
    />
  );
}

import Match from "../components/match/game";
import { ArrowUpRight, MapPinned } from "lucide-react";
import Link from "next/link";
import CityFinder from "../components/city-finder";
import s from "./welcome.module.css";

const steps = [
  ["/anywhere", "Compare routes", "See sample costs from different starting cities.", "forest"],
  ["/demo", "Put it to a vote", "Try a group poll your friends can join as guests.", "barcelona"],
  ["/my-trips", "Open My Trips", "Keep the winning destination and your plans together.", "coast"],
];

export default function Home() {
  return <main>
    <Match hosted={false} home>
      <section className={s.plan} id="plan" aria-label="Plan your trip">
        <div id="cities" className={s.cities}>
          <small><MapPinned/> City finder</small>
          <h2>Where will you meet?</h2>
          <p>Look up a city or explore nearby. Your coordinates stay on this device.</p>
          <CityFinder/>
        </div>
        <div className={s.steps}>
          {steps.map(([href,title,body,photo])=>
            <Link href={href} key={href}>
              <span className={s.thumb} style={{backgroundImage:"url(/trips/"+photo+".webp)"}}/>
              <span><b>{title}</b>{body}</span><ArrowUpRight/>
            </Link>)}
        </div>
      </section>
    </Match>
  </main>;
}

import Match from "../components/match/game";
import { Vote, LockKeyhole, Compass } from "lucide-react";
import Link from "next/link";
import CityFinder from "../components/city-finder";
import s from "./welcome.module.css";

export default function Home() {
  return <main className={s.root}>
    <Match hosted={false} home/>
    <div className={s.page}>
    <section className={s.steps} id="plan" aria-label="How it works">
      <article><Compass/><h2>Find common ground</h2><p>Compare sample travel costs from different starting cities.</p><Link href="/anywhere">Try Gather Anywhere →</Link></article>
      <article><Vote/><h2>Give everyone a vote</h2><p>Share a poll link with your group. Friends can vote without creating an account.</p><Link href="/demo">Try the group poll →</Link></article>
      <article><LockKeyhole/><h2>Keep plans private</h2><p>Save the winner to My Trips. Your private trip details stay out of the shared poll.</p></article>
    </section>
    <section id="cities" className={s.cities}>
      <small>Explore cities</small>
      <h2>Where will you meet?</h2>
      <p>Search the city directory or find nearby cities. Your coordinates stay in this browser.</p>
      <CityFinder/>
    </section>
    </div>
  </main>;
}

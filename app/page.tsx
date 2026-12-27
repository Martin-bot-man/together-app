import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Vote, LockKeyhole, Compass } from "lucide-react";
import { Brand } from "../components/ui";
import CityFinder from "../components/city-finder";
import s from "./welcome.module.css";

export default function Home() {
  return <main className={s.page}>
    <nav aria-label="Main">
      <Brand />
      <a href="#plan">How it works</a>
      <a href="#cities">Explore cities</a>
      <Link href="/account">Sign in</Link>
      <Link className={s.button} href="/register">Create account</Link>
    </nav>
    <section className={s.hero}>
      <div>
        <small>Group travel planning</small>
        <h1>Different cities.<br/><em>One trip.</em></h1>
        <p>Find a place to meet, vote with friends and turn the winning destination into a trip you can actually plan.</p>
        <div className={s.actions}>
          <Link className={s.button} href="/register">Start planning <ArrowRight size={18}/></Link>
          <Link href="/match">Play Trip Match</Link>
        </div>
      </div>
      <figure><Image src="/trips/sailing.webp" alt="Friends sailing together beside a palm-lined coast" fill preload sizes="(max-width: 720px) 92vw, 48vw"/></figure>
    </section>
    <section className={s.steps} id="plan" aria-label="How it works">
      <article><Compass/><h2>Find common ground</h2><p>Compare sample travel costs from different starting cities.</p><Link href="/anywhere">Try Gather Anywhere →</Link></article>
      <article><Vote/><h2>Give everyone a vote</h2><p>Share a poll link with your group. Friends can vote without creating an account.</p><Link href="/match?dna">Find your Travel DNA →</Link></article>
      <article><LockKeyhole/><h2>Keep plans private</h2><p>Save the winner to My Trips. Your private trip details stay out of the shared poll.</p></article>
    </section>
    <section id="cities" className={s.cities}>
      <small>Explore cities</small>
      <h2>Where will you meet?</h2>
      <p>Search the city directory or find nearby cities. Your coordinates stay in this browser.</p>
      <CityFinder/>
    </section>
  </main>;
}

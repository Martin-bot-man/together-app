/* eslint-disable @next/next/no-img-element, @next/next/no-html-link-for-pages -- Also served by the standalone preview. */
import {Brand} from "./brand";
import Install from "./install";
import Waitlist from "./insights/waitlist";
import PublicTotals from "./insights/public-totals";
import styles from "./account.module.css";

export function Introduction(){
  return <>
    <h1>What could you make with one photo?</h1>
    <p>Try your favourite picture on a cap, a mug or the cover of a family photo book. Preview all nine gifts for free.</p>
    <a className={styles.create} href="/">Try my photo</a>
    <small className={styles.note}>No sign-in needed. Designs stay in this browser.</small>
  </>;
}

export function Welcome({hosted=false}:{hosted?:boolean}){
  return <main className={styles.page}>
    <img src="/trips/family.webp" alt="Family enjoying a photo book" className={styles.photo}/>
    <section>
      <a href="/" aria-label="Gather home"><Brand/></a>
      <Introduction/>
      <div className={styles.early}><Waitlist/><PublicTotals/></div>
      {!hosted&&<a className={styles.offer} href="/account">My account</a>}
    </section>
    <Install/>
  </main>;
}

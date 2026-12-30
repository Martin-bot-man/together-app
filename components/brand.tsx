import styles from "./brand.module.css";

export function Brand(){
  return <span className={styles.logo} aria-label="Gather">
    <span className={styles.book} aria-hidden="true"/>
    <span className={styles.name}>gather<span>.</span></span>
  </span>;
}

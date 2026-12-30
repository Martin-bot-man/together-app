import {createContext} from "react";
import {money} from "./model";

// Illustrative conversion only. Cart lines remain in USD cents.
export const shillings=(cents:number)=>"KSh "+Math.round(cents*1.3).toLocaleString("en-US");
export const PriceFormat=createContext(money);

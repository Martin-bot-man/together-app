import {Community,WaitlistCount} from "./community";
import {Brand} from "../brand";
import {useRef,useState,type FormEvent} from "react";
import {X} from "lucide-react";
import {fallbackReport,interests,register} from "./visitor";
import "./insights.css";

export default function Waitlist(){
  const ref=useRef<HTMLDialogElement>(null);
  const [status,setStatus]=useState<"open"|"sending"|"saved"|"local"|"failed">("open");
  const [pending,setPending]=useState(false);
  function open(){
    setStatus("open");
    setPending(!!fallbackReport().signups?.length);
    ref.current?.showModal();
  }
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    const form=e.currentTarget;
    const fields=new FormData(form);
    setStatus("sending");
    try{
      const shared=await register(String(fields.get("name")),String(fields.get("email")),String(fields.get("interest")));
      if(shared)form.reset();
      setStatus(shared?"saved":"local");
    }catch{setStatus("failed")}
  }
  return <>
    <button type="button" data-event="waitlist" onClick={open}>Join the Waitlist</button>
    <dialog ref={ref} className="gi-join" aria-label="Join the Waitlist" onClose={()=>ref.current?.querySelector("form")?.reset()}>
      <button className="gi-x" type="button" aria-label="Close waitlist" onClick={()=>ref.current?.close()}><X size={18}/></button>
      <Brand/>
      {status==="saved"?<div role="status">
        <h2>You’re on the list</h2>
        <p>Thanks for joining. We’ll email you when early access opens.</p>
      </div>:<>
        <h2>Join the Waitlist</h2>
        <div className="gi-community"><Community/><WaitlistCount/></div>
        <p>Get early access to print offers, bulk gifts and mobile updates.</p>
        {pending&&status==="open"&&<p role="status">This browser has a pending signup. To retry yours, enter your details using the same email address.</p>}
        <form onSubmit={submit}>
          <label>Name<input name="name" required maxLength={100} pattern=".*\S.*" autoComplete="name"/></label>
          <label>Email<input name="email" type="email" required maxLength={254} autoComplete="email" pattern=".+@.+\..+"/></label>
          <label>Interest<select name="interest">{interests.map(t=><option key={t}>{t}</option>)}</select></label>
          <small>By joining, you agree to email updates. Your interest and approximate country are saved with your contact details.</small>
          {status==="local"&&<div role="alert"><strong>Saved on this device</strong><p>Gather hasn’t received your signup yet. Your details are only in this browser. Please retry when the service is available.</p></div>}
          {status==="failed"&&<p role="alert">Check your details and browser storage, then try again.</p>}
          <button disabled={status==="sending"} className="gi-primary">{status==="sending"?"Joining…":status==="local"?"Retry signup":"Join now"}</button>
        </form>
      </>}
    </dialog>
  </>;
}

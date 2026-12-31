import OrderPolicy from "../order-policy";
import {HatView} from "./hat";
import {lookup,quote} from "./catalog";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {Minus,Plus,Trash2,Pencil,CheckCircle} from "lucide-react";
import {fabric,Variants} from "./shirt";
import {uid,copyDesign,type Item} from "./model";
import {render} from "./artwork";
import {useMaker} from "./project";
import {Overlay} from "./stage";
import {eventCount} from "../../insights/visitor";

function CartItem({item,editable}:{item:Item;editable:boolean}){
  const m=useMaker();
  const ref=useRef<HTMLCanvasElement>(null);
  const {product,title,quantity,design,unitPrice}=item;
  const meta=lookup(design.typeId);
  const {ensure}=m;
  useEffect(()=>{
    let live=true;
    ensure([design.pages[0]]).then(images=>{
      if(live&&ref.current)render(ref.current,design.pages[0],design.typeId,images,design.year,0);
    });
    return ()=>{live=false};
  },[design,product,ensure]);
  function change(quantity:number){
    m.edit({cart:m.project.cart.map(it=>it.itemId===item.itemId?{...it,quantity}:it).filter(it=>it.quantity>0)});
  }
  const [another,setAnother]=useState(design);
  const art=<canvas ref={ref} aria-label={title+" cover"}/>;
  return <article className="flex">
    {product==="shirt"?<div className="mm-garment" style={fabric(design)}>{art}</div>:
      <HatView page={design.pages[0]} spec={meta} index={0}>{art}</HatView>}
    <div className="grow min-w-0">
      <strong>{title||"Untitled"}</strong>
      <p>{meta.label} · {product==="book"?"Cover + "+(design.pages.length-1)+" pages":product==="calendar"?design.year+" · "+quote(design).units+" months":meta.allowedZones.join(" / ")}</p>
      {m.stock.sold.includes(meta.typeId)&&<strong role="alert">Out of stock</strong>}
      {product==="shirt"&&<p>{design.shirtColor??"White"} · {design.shirtSize??"M"}</p>}
      <p>{design.upgraded?meta.upgrade:"Standard"}</p>
      <p>{quantity} × {m.money(unitPrice)} each</p>
      {editable&&<>
        <div className="flex items-center">
          <button aria-label="Decrease quantity" disabled={quantity===1} onClick={()=>change(quantity-1)}><Minus/></button>
          {quantity}
          <button aria-label="Increase quantity" disabled={quantity>=99} onClick={()=>change(quantity+1)}><Plus/></button>
          <button aria-label="Remove item" onClick={()=>change(0)}><Trash2/></button>
        </div>
        {product==="shirt"&&<details className="mm-extra" onToggle={e=>{if(!e.currentTarget.open)setAnother(design)}}>
          <summary>Add another size or colour</summary>
          <div className="mm-options">
            <Variants design={another} onChange={setAnother}/>
            <button disabled={m.stock.sold.includes(meta.typeId)} onClick={e=>{
              const variant={...design,shirtSize:another.shirtSize,shirtColor:another.shirtColor};
              m.edit({cart:[...m.project.cart,{...item,itemId:uid(),quantity:1,design:copyDesign(variant)}]});
              e.currentTarget.closest("details")!.open=false;
            }}>Add matching shirt</button>
          </div>
        </details>}
        {product==="hat"&&<button onClick={()=>change(2)}>Matching pair</button>}
        <button onClick={()=>m.editItem(item)}><Pencil/>Edit project</button>
      </>}
    </div>
    <strong>{m.money(unitPrice*quantity)}</strong>
  </article>;
}

export function CartDrawer(){
  const [checkout,setCheckout]=useState(false);
  const [receipt,setReceipt]=useState<{code:string;count:number;total:number}>();
  const m=useMaker(),cart=m.project.cart;
  const count=cart.reduce((sum,item)=>sum+item.quantity,0);
  const subtotal=cart.reduce((sum,it)=>sum+it.quantity*it.unitPrice,0);
  const [pickup,setPickup]=useState(false);
  const [people,setPeople]=useState(2);
  const shipping=count&&!pickup?599+150*(count-1):0;
  const total=subtotal+shipping;
  const blocked=cart.some(item=>m.stock.sold.includes(item.design.typeId));
  const [checking,setChecking]=useState(false);
  const [warning,setWarning]=useState("");
  async function confirmOrder(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!count||blocked||checking)return;
    setChecking(true);setWarning("");
    try{
      const sold=await m.stock.refresh();
      if(cart.some(item=>sold.includes(item.design.typeId)))return;
    }catch{setWarning("Could not verify availability. Please retry.");return}
    finally{setChecking(false)}
    setReceipt({code:uid().split("-")[0],count,total});
    eventCount("confirmed");
    m.completeOrder();
  }
  if(receipt)return <Overlay cart title="Order confirmation">
    <section className="mm-confirm">
      <CheckCircle size={44}/><h2>Demo order confirmed</h2>
      <p>Reference #{receipt.code} · {receipt.count} items · {m.money(receipt.total)}</p>
      <p>No payment was taken or shipment booked. Delivery details were discarded.</p>
      <button className="mm-action" onClick={()=>m.setModal(null)}>Back to studio</button>
    </section>
  </Overlay>;
  return <Overlay cart title={checkout?"Checkout":"Your cart"}>
    {!cart.length&&<p role="status">Your cart is empty.</p>}
    {blocked&&<p role="alert">Edit or remove unavailable items before checkout.</p>}
    {warning&&<p role="alert">{warning}</p>}
    {cart.map(item=><CartItem item={item} key={item.itemId} editable={!checkout}/>)}
    <div className="mm-total">
      <div className="flex justify-between">Subtotal <span>{m.money(subtotal)}</span></div>
      <div className="flex justify-between">Shipping estimate <span>{m.money(shipping)}</span></div>
      <strong className="flex justify-between">Total <span>{m.money(total)}</span></strong>
      {!!count&&<>
        <label><input type="checkbox" checked={pickup} onChange={e=>setPickup(e.target.checked)}/> Nairobi pickup · free</label>
        <details className="mm-extra"><summary>Gift together · Kenya estimate</summary>
          <p>Example rate of KSh 130 per USD · KSh {Math.round(total*1.3).toLocaleString("en-US")} total</p>
          <label>Split between <select value={people} onChange={e=>setPeople(+e.target.value)}>{Array.from({length:19},(_,i)=><option key={i}>{i+2}</option>)}</select></label>
          <p>About KSh {Math.round(total*1.3/people)} each. Planning only. No payments collected.</p>
          <a target="_blank" rel="noreferrer" href={"https://wa.me/?text="+encodeURIComponent("Could we split a Gather gift between "+people+" people? Estimated KSh "+Math.round(total*1.3/people)+" each.")}>Discuss on WhatsApp</a>
        </details>
      </>}
      <p>Demo prices · Standard shipping is {m.money(599)} for the first item and {m.money(150)} per additional item.</p>
      <OrderPolicy/>
      {checkout?<form className="mm-checkout" onSubmit={confirmOrder}>
        <h3>Delivery details</h3>
        <p>Use sample details for this demo. Nothing is submitted to a printer or payment service.</p>
        <label>Name<input required name="name" autoComplete="name" maxLength={100} pattern=".*\S.*"/></label>
        <label>Email<input required name="email" type="email" autoComplete="email" maxLength={254}/></label>
        <label>Phone / WhatsApp<input required name="phone" type="tel" autoComplete="tel" pattern="(?=.*[0-9]).{7,25}" minLength={7}/></label>
        <label>{pickup?"Pickup contact":"Delivery location"}<textarea required name="address" autoComplete="street-address" rows={2} maxLength={300} onChange={e=>e.target.setCustomValidity(e.target.value.trim()?"":"Enter a location")}/></label>
        <label>Payment preview<select><option>M-Pesa (demo)</option><option>Card from abroad (demo)</option></select></label>
        <button className="mm-action w-full" disabled={blocked||checking} type="submit">Confirm demo order</button>
        <button className="mm-outline w-full" type="button" onClick={()=>setCheckout(false)}>Back to cart</button>
      </form>:<>
        {!!cart.length&&<button className="mm-action w-full" disabled={blocked} data-event="checkout" onClick={()=>setCheckout(true)}>Proceed to Checkout</button>}
        <button className="mm-outline w-full" onClick={()=>m.setModal(null)}>Continue designing</button>
      </>}
    </div>
  </Overlay>;
}

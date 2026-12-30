import {HatView} from "./hat";
import {lookup,quote} from "./catalog";
import {useEffect,useRef,useState,type FormEvent} from "react";
import {Minus,Plus,Trash2,Pencil,CheckCircle} from "lucide-react";
import {money,uid,type Item} from "./model";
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
  return <article className="flex">
    <HatView page={design.pages[0]} spec={meta} index={0}><canvas ref={ref} aria-label={title+" cover"}/></HatView>
    <div className="grow min-w-0">
      <strong>{title||"Untitled"}</strong>
      <p>{meta.label} · {product==="book"?"Cover + "+(design.pages.length-1)+" pages":product==="calendar"?design.year+" · "+quote(design).units+" months":meta.allowedZones.join(" / ")}</p>
      <p>{design.upgraded?meta.upgrade:"Standard"}</p>
      <p>{quantity} × {money(unitPrice)} each</p>
      {editable&&<>
        <div className="flex items-center">
          <button aria-label="Decrease quantity" disabled={quantity===1} onClick={()=>change(quantity-1)}><Minus/></button>
          {quantity}
          <button aria-label="Increase quantity" disabled={quantity>=99} onClick={()=>change(quantity+1)}><Plus/></button>
          <button aria-label="Remove item" onClick={()=>change(0)}><Trash2/></button>
        </div>
        <button onClick={()=>m.editItem(item)}><Pencil/>Edit project</button>
      </>}
    </div>
    <strong>{money(unitPrice*quantity)}</strong>
  </article>;
}

export function CartDrawer(){
  const [checkout,setCheckout]=useState(false);
  const [receipt,setReceipt]=useState<{code:string;count:number;total:number}>();
  const m=useMaker(),cart=m.project.cart;
  const count=cart.reduce((sum,item)=>sum+item.quantity,0);
  const subtotal=cart.reduce((sum,it)=>sum+it.quantity*it.unitPrice,0);
  const shipping=count?599+150*(count-1):0;
  const total=subtotal+shipping;
  function confirmOrder(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!count)return;
    setReceipt({code:uid().split("-")[0],count,total});
    eventCount("confirmed");
    m.completeOrder();
  }
  if(receipt)return <Overlay cart title="Order confirmation">
    <section className="mm-confirm">
      <CheckCircle size={44}/><h2>Demo order confirmed</h2>
      <p>Reference #{receipt.code} · {receipt.count} items · {money(receipt.total)}</p>
      <p>No payment was taken or shipment booked. Delivery details were discarded.</p>
      <button className="mm-action" onClick={()=>m.setModal(null)}>Back to studio</button>
    </section>
  </Overlay>;
  return <Overlay cart title={checkout?"Checkout":"Your cart"}>
    {!cart.length&&<p role="status">Your cart is empty.</p>}
    {cart.map(item=><CartItem item={item} key={item.itemId} editable={!checkout}/>)}
    <div className="mm-total">
      <div className="flex justify-between">Subtotal <span>{money(subtotal)}</span></div>
      <div className="flex justify-between">Shipping estimate <span>{money(shipping)}</span></div>
      <strong className="flex justify-between">Total <span>{money(total)}</span></strong>
      <p>Demo pricing in USD. Shipping is $5.99 for the first item and $1.50 per additional item.</p>
      {checkout?<form className="mm-checkout" onSubmit={confirmOrder}>
        <h3>Delivery details</h3>
        <p>Use sample details for this demo. Nothing is submitted to a printer or payment service.</p>
        <label>Name<input required name="name" autoComplete="name" maxLength={100} pattern=".*\S.*"/></label>
        <label>Email<input required name="email" type="email" autoComplete="email" maxLength={254}/></label>
        <label>Phone / WhatsApp<input required name="phone" type="tel" autoComplete="tel" pattern="(?=.*[0-9]).{7,25}" minLength={7}/></label>
        <label>Delivery location<textarea required name="address" autoComplete="street-address" rows={2} maxLength={300} onChange={e=>e.target.setCustomValidity(e.target.value.trim()?"":"Enter a location")}/></label>
        <button className="mm-action w-full" type="submit">Confirm demo order</button>
        <button className="mm-outline w-full" type="button" onClick={()=>setCheckout(false)}>Back to cart</button>
      </form>:<>
        {!!cart.length&&<button className="mm-action w-full" data-event="checkout" onClick={()=>setCheckout(true)}>Proceed to Checkout</button>}
        <button className="mm-outline w-full" onClick={()=>m.setModal(null)}>Continue designing</button>
      </>}
    </div>
  </Overlay>;
}

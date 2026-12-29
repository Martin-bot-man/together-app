import {useEffect,useRef,useState} from "react";
import {Minus,Plus,Trash2} from "lucide-react";
import {products,money,type Item} from "./model";
import {render} from "./artwork";
import {useMaker} from "./project";
import {Overlay} from "./stage";

function CartItem({item,index}:{item:Item;index:number}){
  const m=useMaker();
  const ref=useRef<HTMLCanvasElement>(null);
  const {product,title,quantity,design}=item;
  const meta=products[product];
  useEffect(()=>render(ref.current!,design.pages[0],product,m.images,design.year,0),[design,product,m.images]);
  function change(quantity:number){
    m.edit({cart:m.project.cart.map((it,i)=>index===i?{...it,quantity}:it).filter(it=>it.quantity>0)});
  }
  return <article className="flex">
    <canvas ref={ref}/>
    <div className="grow min-w-0">
      <strong>{title||"Untitled"}</strong>
      <p>{meta.name} · {design.pages.length} {product==="calendar"?"months":product==="book"?"pages":"sides"}</p>
      <p>{meta.info}</p>
      <div className="flex items-center">
        <button aria-label="Decrease quantity" disabled={quantity===1} onClick={()=>change(quantity-1)}><Minus/></button>
        {quantity}
        <button aria-label="Increase quantity" onClick={()=>change(quantity+1)}><Plus/></button>
        <button aria-label="Remove item" onClick={()=>change(0)}><Trash2/></button>
      </div>
    </div>
    <strong>{money(meta.price*quantity)}</strong>
  </article>;
}

export function CartDrawer(){
  const [complete,setComplete]=useState(false);
  const m=useMaker(),cart=m.project.cart;
  const total=cart.reduce((sum,it)=>sum+it.quantity*products[it.product].price,0);
  return <Overlay cart title="Your cart">
    {!cart.length&&<p role="status">{complete?"Demo checkout complete. No charge or shipment.":"Your cart is empty."}</p>}
    {cart.map((item,i)=><CartItem item={item} index={i} key={i}/>)}
    <div className="mm-total">
      <strong className="flex justify-between">Subtotal <span>{money(total)}</span></strong>
      <p>Demo prices in USD. No orders or payments are processed.</p>
      {!!cart.length&&<button className="mm-action w-full" onClick={()=>{m.edit({cart:[]});setComplete(true)}}>Simulate checkout</button>}
      <button className="mm-outline w-full" onClick={()=>m.setModal(null)}>Continue designing</button>
    </div>
  </Overlay>;
}

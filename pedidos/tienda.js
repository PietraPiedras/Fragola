const el=id=>document.getElementById(id);
const demo=typeof sampleMenu!=="undefined";
const money=n=>n.toLocaleString("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:0});
let menu,items=[],requestId=null;
const demoRows=()=>JSON.parse(localStorage.getItem("fragola.demo.orders")||"[]");
const saveRows=rows=>localStorage.setItem("fragola.demo.orders",JSON.stringify(rows));
async function api(action,data){
 const r=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action,data})});
 const result=await r.json();if(!r.ok)throw Error(result.error||"Reintentá en un momento.");return result;
}
function choices(){
 const s=menu.sizes[el("size").selectedIndex];el("choices").replaceChildren();
 if(!s)return;
 el("limit").textContent="Elegí hasta "+s.max+" gustos.";
 for(const f of menu.flavors){
  const l=document.createElement("label"),c=document.createElement("input");c.type="checkbox";c.value=f;
  c.onchange=()=>{const all=[...el("choices").querySelectorAll("input")];for(const box of all)box.disabled=!box.checked&&all.filter(x=>x.checked).length>=s.max};
  l.append(c," "+f);el("choices").append(l);
 }
}
function cart(){
 const root=el("cart");root.replaceChildren();
 items.forEach((i,k)=>{const p=document.createElement("p"),b=document.createElement("button");b.textContent="Quitar";b.onclick=()=>{items.splice(k,1);requestId=null;cart()};p.append(i.size+" · "+i.flavors.join(", ")+" · "+money(i.price)+" ",b);root.append(p)});
 root.append(items.length?"Total de potes · "+money(items.reduce((n,i)=>n+i.price,0)):"Todavía no agregaste potes.");el("send").disabled=!items.length;
}
function display(view){for(const id of ["shop","receipt","tablet"])el(id).hidden=id!==view;el("status").textContent=""}
el("mode").onchange=()=>{const d=el("mode").value==="Delivery";el("addressLabel").hidden=!d;el("address").required=d};
el("size").onchange=choices;
for(const stepper of document.querySelectorAll(".stepper")){
 const input=stepper.querySelector("input");
 for(const button of stepper.querySelectorAll("button")){
  button.onclick=()=>{
   const current=Math.max(0,Math.floor(Number(input.value)||0));
   input.value=Math.max(0,current+Number(button.dataset.step));
  };
 }
}
el("add").onclick=()=>{
 const flavors=[...el("choices").querySelectorAll(":checked")].map(c=>c.value);
 if(!flavors.length||items.length>=20){el("status").textContent="Elegí al menos un gusto. El máximo es de 20 potes.";return}
 const s=menu.sizes[el("size").selectedIndex];items.push({size:s.label,price:s.price,flavors});requestId=null;choices();cart();el("status").textContent="Pote agregado.";
};
el("checkout").onsubmit=async e=>{
 e.preventDefault();if(!items.length||el("send").disabled)return;el("send").disabled=true;
 try{
  requestId??=crypto.randomUUID();
  const extras=Object.fromEntries([...el("checkout").querySelectorAll("[type=number]")].map(input=>[input.name,Number(input.value)]).filter(([,qty])=>qty>0));
  const order={id:requestId,items,extras,payment:el("payment").value,name:el("name").value.trim(),contact:el("contact").value.trim(),mode:el("mode").value,address:el("mode").value==="Delivery"?el("address").value.trim():""};
  let total=items.reduce((n,i)=>n+i.price,0);
  if(demo){const rows=demoRows();if(!rows.some(o=>o.id===requestId))saveRows([{...order,state:"Pendiente",total},...rows])}
  else total=(await api("order",order)).total;
  const msg="Pedido #"+requestId.slice(0,8)+" · "+order.name+" · "+order.mode+" · Pago con "+order.payment+" "+order.address+" · "+items.map(i=>i.size+" ("+i.flavors.join(", ")+")").join(" + ")+extraLines(extras).map(line=>" · "+line).join("")+" · "+money(total);
  display("receipt");el("detail").textContent=msg;el("wa").hidden=!menu.phone;
  if(menu.phone)el("wa").href="https://wa.me/"+menu.phone+"?text="+encodeURIComponent(msg);
  items=[];requestId=null;el("checkout").reset();el("mode").onchange();cart();
 }catch{el("status").textContent="No pudimos confirmar el pedido. Revisá la conexión y reintentá.";el("send").disabled=false}
};
el("again").onclick=()=>display("shop");
function previewTablet(){display("tablet");showOrders(el("rows"),demoRows(),(id,state)=>{saveRows(demoRows().map(o=>o.id===id?{...o,state}:o));previewTablet()})}
async function init(){
 cart();el("add").disabled=true;
 try{menu=demo?sampleMenu:await api("menu");if(!menu.sizes.length||!menu.flavors.length)throw Error();
 menu.sizes.forEach(s=>el("size").add(new Option(s.label+" · "+money(s.price))));choices();el("add").disabled=false;
 }catch{el("status").textContent="La carta está cerrada por el momento."}
 if(demo){el("demoNav").hidden=false;el("customer").onclick=()=>display("shop");el("staff").onclick=previewTablet}
}
init();

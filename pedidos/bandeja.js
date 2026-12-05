function extraLines(extras={}){
 return Object.entries(extras).filter(([,qty])=>qty>0).map(([name,qty])=>name+" × "+qty);
}
function showOrders(root, rows, update){
 root.replaceChildren();
 const money=n=>n.toLocaleString("es-AR",{style:"currency",currency:"ARS",maximumFractionDigits:0});
 const paid=rows.filter(o=>o.state==="Entregado");
 const summary=document.createElement("p");
 summary.textContent=["Retiro","Delivery"].map(m=>{
  const part=paid.filter(o=>o.mode===m);
  return m+" · "+part.length+" entregados · "+money(part.reduce((n,o)=>n+o.total,0));
 }).join("   /   ");
 root.append(summary);
 if(!rows.length)root.append("Todavía no hay pedidos.");
 for(const o of rows){
  const card=document.createElement("article");
  if(o.mode==="Delivery"&&o.payment==="Tarjeta"){const alert=document.createElement("strong");alert.textContent="Llevar POSNET";alert.style.cssText="display:inline-block;background:#ffdc86;color:#472c00;padding:6px 12px;border-radius:6px";card.append(alert)}
  for(const line of [o.name+" · "+o.state,"Pago: "+(o.payment||"Sin especificar"),o.mode+" · "+o.contact+(o.address?" · "+o.address:""),...o.items.map(i=>i.size+" · "+i.flavors.join(", ")),...extraLines(o.extras),money(o.total)+" · #"+o.id.slice(0,8)]){
   const p=document.createElement("p");p.textContent=line;card.append(p);
  }
  const states=o.state==="Pendiente"?["En preparación","Cancelado"]:o.state==="En preparación"?["Entregado","Cancelado"]:[];
  for(const state of states){
   const btn=document.createElement("button");btn.textContent=state;
   btn.onclick=async()=>{if(state==="Cancelado"&&!confirm("¿Cancelar este pedido?"))return;btn.disabled=true;try{await update(o.id,state)}finally{btn.disabled=false}};
   card.append(btn);
  }
  root.append(card);
 }
}

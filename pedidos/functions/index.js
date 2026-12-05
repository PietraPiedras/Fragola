const {onRequest}=require("firebase-functions/v2/https");
const {initializeApp}=require("firebase-admin/app");
const {getAuth}=require("firebase-admin/auth");
const {getFirestore,FieldValue}=require("firebase-admin/firestore");
initializeApp();
const db=getFirestore();
const orders=db.collection("pedidosWeb");
const menu=db.doc("tiendaPublica/menu");
const stamp=()=>FieldValue.serverTimestamp();
const day=()=>new Intl.DateTimeFormat("sv-SE",{timeZone:"America/Argentina/Buenos_Aires"}).format(new Date());
function check(ok,msg){if(!ok)throw Object.assign(new Error(msg),{status:400})}
function short(value,max){return typeof value==="string" && value.trim().length>0 && value.length<=max}
exports.fragolaPedidos=onRequest({cors:true,maxInstances:4},async(req,res)=>{
 res.set("Cache-Control","no-store");
 try{
  if(req.method!=="POST")return res.sendStatus(405);
  const {action,data={}}=req.body;
  if(action==="menu"){
   const m=await menu.get(); return res.json(m.data()||{sizes:[],flavors:[],phone:""});
  }
  if(action==="order"){
   check(/^[a-f0-9-]{36}$/.test(data.id),"Pedido inválido");
   check(["Tarjeta","Efectivo","Transferencia"].includes(data.payment),"Elegí la forma de pago");
   check(short(data.name,80)&&short(data.contact,30),"Revisá nombre y teléfono");
   check(["Retiro","Delivery"].includes(data.mode),"Elegí la entrega");
   check(data.mode!=="Delivery"||short(data.address,180),"Falta el domicilio");
   check(Array.isArray(data.items)&&data.items.length>0&&data.items.length<=20,"Revisá los potes");
   const extras=data.extras??{};
   check(typeof extras==="object"&&!Array.isArray(extras)&&Object.entries(extras).every(([name,qty])=>["Cucuruchos","Vasitos","Tacitas plásticas"].includes(name)&&Number.isSafeInteger(qty)&&qty>=0),"Revisá los extras");
   const ref=orders.doc(data.id);
   const receipt=await db.runTransaction(async tx=>{
    const prior=await tx.get(ref);
    if(prior.exists)return {id:ref.id,total:prior.get("total")};
    const m=(await tx.get(menu)).data();
    check(m&&Array.isArray(m.sizes)&&Array.isArray(m.flavors),"La carta todavía está cerrada");
    const items=data.items.map(item=>{
     const size=m.sizes.find(s=>s.label===item.size);
     check(size&&Number.isSafeInteger(size.price)&&size.price>0,"Tamaño sin precio");
     check(Array.isArray(item.flavors)&&item.flavors.length>=1&&item.flavors.length<=size.max&&new Set(item.flavors).size===item.flavors.length&&item.flavors.every(f=>m.flavors.includes(f)),"Actualizá los gustos");
     check(item.price===size.price,"Cambió el precio. Volvé a abrir la carta.");
     return {size:size.label,price:size.price,flavors:item.flavors};
    });
    const total=items.reduce((sum,i)=>sum+i.price,0);
    tx.create(ref,{items,total,extras,payment:data.payment,name:data.name.trim(),contact:data.contact.trim(),mode:data.mode,address:data.mode==="Delivery"?data.address.trim():"",state:"Pendiente",createdAt:stamp()});
    return {id:ref.id,total};
   });
   return res.json(receipt);
  }
  let token;
  try{token=await getAuth().verifyIdToken((req.get("Authorization")||"").replace(/^Bearer /,""))}catch{return res.sendStatus(401)}
  const role=(await db.doc("users/"+token.uid).get()).get("role");
  if(!["admin","empleado"].includes(role))return res.sendStatus(403);
  if(action==="list"){
   const live=await orders.where("state","in",["Pendiente","En preparación"]).get();
   const closed=await orders.where("closedDay","==",day()).get();
   return res.json([...live.docs,...closed.docs].map(d=>({...d.data(),id:d.id,time:d.get("createdAt").toMillis()})).sort((a,b)=>b.time-a.time));
  }
  check(action==="state"&&/^[a-f0-9-]{36}$/.test(data.id),"Pedido inválido");
  await db.runTransaction(async tx=>{
   const ref=orders.doc(data.id),record=await tx.get(ref);
   const transitions={"Pendiente":["En preparación","Cancelado"],"En preparación":["Entregado","Cancelado"]};
   check(record.exists&&transitions[record.get("state")]?.includes(data.state),"El pedido cambió. Actualizá la bandeja.");
   const change={state:data.state,updatedAt:stamp(),operator:token.uid};
   if(["Entregado","Cancelado"].includes(data.state))change.closedDay=day();
   tx.update(ref,change);
  });
  res.json({ok:true});
 }catch(e){res.status(e.status||500).json({error:e.status?e.message:"No se pudo completar la operación"})}
});

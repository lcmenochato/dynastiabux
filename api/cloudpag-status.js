import { getApiKey, readBody, send, STATUS_URL } from "./cloudpag-common.js";
export default async function handler(req,res){
 if(req.method!=="POST"&&req.method!=="GET")return send(res,405,{success:false,message:"Método não permitido."});
 const key=getApiKey();if(!key)return send(res,500,{success:false,message:"CLOUDPAG_SECRET_KEY não configurada na Vercel."});
 const b=req.method==="POST"?readBody(req):{},raw=b.paymentId||b.transaction_id||req.query?.id||"",id=Array.isArray(raw)?String(raw[0]||"").trim():String(raw).trim();
 if(!id||id.length>128)return send(res,400,{success:false,message:"ID da transação inválido."});
 try{const up=await fetch(STATUS_URL+"/"+encodeURIComponent(id),{headers:{Accept:"application/json","X-API-Key":key},cache:"no-store"});const rawBody=await up.text();let d={};try{d=rawBody?JSON.parse(rawBody):{}}catch{}const t=d.transaction||d.data?.transaction||d.data||d,status=String(t.status||"").toUpperCase();if(!up.ok)return send(res,up.status,{success:false,message:typeof d.message==="string"?d.message:"Não foi possível consultar o Pix."});return send(res,200,{success:true,paymentId:id,status,paid:status==="APPROVED"||status==="PAID"});}catch{return send(res,502,{success:false,message:"Falha ao consultar o pagamento na CloudPag."});}
}

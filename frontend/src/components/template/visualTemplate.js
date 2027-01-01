// Versioned, deterministic visual format. Arbitrary HTML is never parsed into blocks.
// Identical frontend/backend copies are verified by the regression suite.
export const VISUAL_PREFIX="<!doctype html><!--vsph-visual-v1:";
export const BLOCK_TYPES=Object.freeze([["header","Header"],["heading","Heading"],["paragraph","Paragraph"],["image","Image"],["cta","CTA button"],["divider","Divider"],["signature","Signature"],["footer","Footer"]]);
const defaults={header:{text:"{{company_name}}"},heading:{text:"Your heading"},paragraph:{text:"Hello {{contact_firstname}},"},image:{url:"https://app.vsph.in/crm/vsph-logo-email.png",text:"VSPH"},cta:{url:"https://vsph.in/",text:"Visit website"},divider:{},signature:{text:"Kind regards,\n{{employee_name}}\n{{employee_email}}"},footer:{text:"{{company_name}}"}};
const keys=new Set(BLOCK_TYPES.map(([key])=>key));
const allowedVars=new Set(["contact_firstname","contact_lastname","contact_name","contact_email","employee_name","employee_email","company_name","company_tagline","company_website","current_date"]);
const bytes=value=>new TextEncoder().encode(value).byteLength;
const esc=value=>value.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
const lines=value=>esc(value).replace(/\r\n|\r|\n/g,"<br>");
export function newVisualBlock(type){if(!keys.has(type))throw Error("Unsupported block.");return {type,...defaults[type]};}
export function initialVisualBlocks(text=""){
 const paragraphs=String(text??"").trim().split(/\n\s*\n/).filter(Boolean);
 return paragraphs.length?paragraphs.slice(0,38).map(text=>({type:"paragraph",text})): [newVisualBlock("heading"),newVisualBlock("paragraph")];
}
function checkText(text,allowVariables=true){
 if(typeof text!=="string"||bytes(text)>16000)throw Error("Block text exceeds the supported size.");
 for(const [,key] of text.matchAll(/\{\{(\w+)\}\}/g))if(!allowVariables||!allowedVars.has(key))throw Error("Unsupported personalization in this block.");
 return text;
}
function safeUrl(url){
 if(typeof url!=="string"||url.length>2048||/[\s{}<>"'\\]/u.test(url))throw Error("Enter a fixed HTTPS URL without variables.");
 let parsed;try{parsed=new URL(url);}catch{throw Error("Enter a fixed HTTPS URL.");}
 if(parsed.protocol!=="https:"||parsed.username||parsed.password||!parsed.hostname)throw Error("Enter a fixed HTTPS URL without credentials.");
 return url;
}
function encode(value){return btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)),n=>String.fromCharCode(n)).join(""));}
function decode(value){return JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Uint8Array.from(atob(value),ch=>ch.charCodeAt(0))));}
export function renderVisualBlocks(blocks){
 if(!Array.isArray(blocks)||blocks.length>40)throw Error("Use up to 40 content blocks.");
 const normalized=[],html=[],plain=[];
 const row=(content,style="padding:8px 24px;color:#334155;font:16px/1.6 Arial,sans-serif")=>'<tr><td style="'+style+'">'+content+'</td></tr>';
 for(const block of blocks){
  if(!block||!keys.has(block.type))throw Error("Unsupported block.");
  const type=block.type;
  if(type==="divider"){normalized.push({type});html.push(row('<div style="border-top:1px solid #cbd5e1;height:1px;line-height:1px">&nbsp;</div>'));plain.push("---");continue;}
  const text=checkText(block.text,type!=="image");const clean={type,text};
  if(type==="image"||type==="cta")clean.url=safeUrl(block.url);
  normalized.push(clean);
  switch(type){
   case "header":html.push(row('<strong style="font-size:18px;color:#ffffff">'+lines(text)+'</strong>',"padding:22px 24px;background:#00255A;border-bottom:4px solid #50C0E8"));plain.push(text);break;
   case "heading":html.push(row('<h1 style="margin:0;color:#00255A;font:700 28px/1.25 Arial,sans-serif">'+lines(text)+'</h1>'));plain.push(text);break;
   case "paragraph":html.push(row('<p style="margin:0;overflow-wrap:break-word">'+lines(text)+'</p>'));plain.push(text);break;
   case "image":if(!text.trim())throw Error("Image alternative text is required.");html.push(row('<img src="'+esc(clean.url)+'" alt="'+esc(text)+'" width="320" style="display:block;width:320px;max-width:100%;height:auto;border:0">'));plain.push(text+" ("+clean.url+")");break;
   case "cta":if(!text.trim())throw Error("Button label is required.");html.push(row('<table role="presentation" cellpadding="0" cellspacing="0"><tr><td bgcolor="#00255A"><a href="'+esc(clean.url)+'" style="display:inline-block;padding:12px 18px;color:#fff;font:600 16px/1.4 Arial,sans-serif;text-decoration:none">'+lines(text)+'</a></td></tr></table>'));plain.push(text+": "+clean.url);break;
   case "signature":html.push(row('<p style="margin:0;border-top:1px solid #cbd5e1;padding-top:14px">'+lines(text)+'</p>'));plain.push(text);break;
   case "footer":html.push(row(lines(text),"padding:20px 24px;background:#F1F2F2;color:#334155;font:14px/1.6 Arial,sans-serif"));plain.push(text);break;
  }
 }
 const body_html=VISUAL_PREFIX+encode(normalized)+'--><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Email</title></head><body style="margin:0;padding:0;background:#fff"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;border-collapse:collapse">'+html.join("")+'</table></body></html>';
 const body_text=plain.join("\n\n");
 if(bytes(body_html)>65535||bytes(body_text)>65535)throw Error("Generated HTML or plain text exceeds 65,535 bytes.");
 return {body_html,body_text};
}
export function readVisualBlocks(record,{htmlOnly=false}={}){
 const html=record?.body_html??"";
 if(typeof html!=="string"||!html.startsWith(VISUAL_PREFIX)||bytes(html)>65535)return null;
 const end=html.indexOf("-->",VISUAL_PREFIX.length);if(end<0)return null;
 try{const blocks=decode(html.slice(VISUAL_PREFIX.length,end));const generated=renderVisualBlocks(blocks);return generated.body_html===html&&(htmlOnly||generated.body_text===(record.body_text??""))?blocks:null;}catch{return null;}
}
export function hasVisualContent(blocks){return Array.isArray(blocks)&&blocks.some(b=>b.type!=="divider"&&typeof b.text==="string"&&b.text.trim());}
export function templateSnapshot(record){
 if(!record?.updated_at)return undefined;
 return Object.fromEntries(["name","subject","body_html","body_text","status","category","is_default","updated_at"].map(key=>[key,record[key]??null]));
}

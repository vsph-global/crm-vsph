export const TEMPLATE_CATEGORIES=Object.freeze([["UNCATEGORIZED","Uncategorized"],["ONBOARDING","Onboarding"],["SALES_OUTREACH","Sales & Outreach"],["CLIENT_RELATIONS","Client Relations"],["FINANCE","Finance"],["OPERATIONS","Operations"],["MARKETING","Marketing"],["ACCOUNT_SECURITY","Account & Security"]]);
export const categoryLabel=key=>TEMPLATE_CATEGORIES.find(([value])=>value===key)?.[1]??"Uncategorized";
// MySQL TEXT is limited to 65,535 bytes. Keep imports lossless and bounded.
export const MAX_HTML_BYTES=65535;
export async function readTemplateHtml(file){
 if(!file||!/\.html?$/i.test(file.name))throw new Error("Choose an .html or .htm file.");
 if(file.size>MAX_HTML_BYTES)throw new Error("HTML file exceeds 65,535 bytes.");
 const bytes=await file.arrayBuffer();
 if(bytes.byteLength>MAX_HTML_BYTES)throw new Error("HTML file exceeds 65,535 bytes.");
 try{return new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(bytes);}
 catch{throw new Error("HTML file must use valid UTF-8 encoding.");}
}
export function templateExportName(name){
 const safe=String(name??"").replace(/[^\p{L}\p{N}_. -]/gu,"_").replace(/^\.+/,"").trim().slice(0,100);
 return (safe||"email-template")+".html";
}
export function downloadTemplateHtml(record){
 const url=URL.createObjectURL(new Blob([record.body_html??""],{type:"text/html;charset=utf-8"}));
 const anchor=document.createElement("a");
 anchor.href=url;anchor.download=templateExportName(record.name);
 document.body.appendChild(anchor);
 try{anchor.click();}finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
}

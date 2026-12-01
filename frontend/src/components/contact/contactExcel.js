// Narrow OOXML writer for bounded Contacts, Accounts and Opportunities list exports.
// Stored ZIP entries keep this small workbook dependency-free. No formulas,
// macros, external relationships, automatic hyperlinks or customer data fetches.
const XML='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const NS="http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL="http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG="http://schemas.openxmlformats.org/package/2006/relationships";
const MIME="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const contactWidths=[18,22,24,36,45,24];
const accountWidths=[18,38,20,28,22,22,24,18,16];
const opportunityWidths=[38,20,30,22,24,32,30,42];
const projectWidths=[40,20,36,22,18];
const emailHistoryWidths=[42,28,38,24,18,14,14,18,30];
const campaignColumnWidths={Name:40,Owner:28,Created:20,Contacts:20,"Open opportunities":24};
const encoder=new TextEncoder();
const crcTable=Uint32Array.from({length:256},(_,index)=>{
  let c=index;
  for(let bit=0;bit<8;bit++)c=(c>>>1)^((c&1)?0xedb88320:0);
  return c>>>0;
});
function crc32(bytes){
  let c=0xffffffff;
  for(const byte of bytes)c=(c>>>8)^crcTable[(c^byte)&255];
  return (c^0xffffffff)>>>0;
}
function header(size,fields){
  const bytes=new Uint8Array(size),view=new DataView(bytes.buffer);
  for(const [offset,value,length] of fields){
    if(length===2)view.setUint16(offset,value,true);
    else view.setUint32(offset,value,true);
  }
  return bytes;
}
function join(parts){
  const output=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));
  let offset=0;
  for(const part of parts){output.set(part,offset);offset+=part.length;}
  return output;
}
function storedZip(entries){
  const local=[],central=[];
  let offset=0;
  for(const [path,xml] of Object.entries(entries)){
    const name=encoder.encode(path),data=encoder.encode(xml),crc=crc32(data);
    // ZIP v2.0, UTF-8 names, no compression, fixed valid DOS date (1980-01-01).
    const h=header(30,[[0,0x04034b50,4],[4,20,2],[6,0x800,2],[12,33,2],[14,crc,4],[18,data.length,4],[22,data.length,4],[26,name.length,2]]);
    local.push(h,name,data);
    central.push(header(46,[[0,0x02014b50,4],[4,20,2],[6,20,2],[8,0x800,2],[14,33,2],[16,crc,4],[20,data.length,4],[24,data.length,4],[28,name.length,2],[42,offset,4]]),name);
    offset+=h.length+name.length+data.length;
  }
  const directory=join(central),count=Object.keys(entries).length;
  return join([...local,directory,header(22,[[0,0x06054b50,4],[8,count,2],[10,count,2],[12,directory.length,4],[16,offset,4]])]);
}
function cleanText(value){
  const text=String(value??"");
  if(text.length>32767)throw new Error("A field exceeds Excel's cell limit.");
  // Replace XML-invalid characters; preserve valid Unicode and literal OOXML escape patterns.
  return Array.from(text,character=>{
    const code=character.codePointAt(0);
    return code===9||code===10||code===13||
      (code>=32&&code<=0xd7ff)||(code>=0xe000&&code<=0xfffd)||
      (code>=0x10000&&code<=0x10ffff)?character:"\uFFFD";
  }).join("");
}
function xmlText(text){
  return text.replace(/_x[0-9a-f]{4}_/gi,match=>"_x005F_"+match.slice(1))
    .replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")
    .replace(/\r/g,"&#13;");
}
function cell(ref,value,style){
  return '<c r="'+ref+'" s="'+style+'" t="inlineStr"><is><t xml:space="preserve">'+xmlText(value)+'</t></is></c>';
}
const styles=XML+'<styleSheet xmlns="'+NS+'">'+
  '<fonts count="4">'+
  '<font><sz val="11"/><color rgb="FF00255A"/><name val="Inter"/></font>'+
  '<font><b/><sz val="18"/><color rgb="FFFFFFFF"/><name val="Inter"/></font>'+
  '<font><sz val="11"/><color rgb="FF00255A"/><name val="Inter"/></font>'+
  '<font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Inter"/></font></fonts>'+
  '<fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
  '<fill><patternFill patternType="solid"><fgColor rgb="FF00255A"/><bgColor indexed="64"/></patternFill></fill>'+
  '<fill><patternFill patternType="solid"><fgColor rgb="FF0069C8"/><bgColor indexed="64"/></patternFill></fill>'+
  '<fill><patternFill patternType="solid"><fgColor rgb="FFF1F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>'+
  '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border>'+
  '<border><left/><right/><top/><bottom style="thin"><color rgb="FFF1F2F2"/></bottom><diagonal/></border></borders>'+
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'+
  '<cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'+
  '<xf numFmtId="49" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>'+
  '<xf numFmtId="49" fontId="2" fillId="4" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="center" indent="1"/></xf>'+
  '<xf numFmtId="49" fontId="3" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>'+
  '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="left" vertical="center" wrapText="1" indent="1"/></xf>'+
  '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

function buildListExcel(rows,columns,{selected=false,page=1,now=new Date()}={},resource){
  const accounts=resource==="Accounts",opportunities=resource==="Opportunities",projects=resource==="Projects",campaigns=resource==="Campaigns",emailHistory=resource==="Email history";
  const widths=emailHistory?emailHistoryWidths:campaigns?(Array.isArray(columns)?columns.map(column=>Object.hasOwn(campaignColumnWidths,column.label)?campaignColumnWidths[column.label]:0):[]):projects?projectWidths:opportunities?opportunityWidths:accounts?accountWidths:contactWidths;
  if(campaigns){const labels=columns?.map(column=>column.label)||[];const extras=labels.slice(3);if(labels.slice(0,3).join("|")!=="Name|Owner|Created"||!["","Contacts","Open opportunities","Contacts|Open opportunities"].includes(extras.join("|")))throw new Error("Invalid list export scope.");}
  const noun=emailHistory?"email":campaigns?"campaign":projects?"project":opportunities?"opportunity":accounts?"account":"contact",plural=opportunities?"opportunities":noun+"s",lastCol=String.fromCharCode(64+widths.length);
  if(!Array.isArray(rows)||rows.length<1||rows.length>20||!Array.isArray(columns)||columns.length!==widths.length)throw new Error("Invalid list export scope.");
  const scope=selected?"Selected "+plural:"Current page "+page;
  const metadata=scope+" | "+rows.length+" "+(rows.length===1?noun:plural)+" | Exported "+now.toISOString().slice(0,10)+" UTC";
  const letter=i=>String.fromCharCode(65+i);
  const row=(number,values,style,height)=>'<row r="'+number+'" ht="'+height+'" customHeight="1">'+values.map((value,i)=>cell(letter(i)+number,value,style)).join("")+'</row>';
  const data=rows.map((record,index)=>{
    const values=columns.map(column=>cleanText(column.value(record)));
    const lines=Math.max(...values.map((value,i)=>value.split(/\r\n|\r|\n/).reduce((sum,line)=>sum+Math.max(1,Math.ceil(Array.from(line).length/(widths[i]-4))),0)));
    return row(index+5,values,4,Math.min(300,Math.max(23,lines*15+8)));
  }).join("");
  const last=rows.length+4;
  const worksheet=XML+'<worksheet xmlns="'+NS+'"><dimension ref="A1:'+lastCol+last+'"/>'+
    '<sheetViews><sheetView showGridLines="0" workbookViewId="0"><pane ySplit="4" topLeftCell="A5" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A5" sqref="A5"/></sheetView></sheetViews>'+
    '<sheetFormatPr defaultRowHeight="18"/><cols>'+widths.map((width,i)=>'<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+width+'" customWidth="1"/>').join("")+'</cols><sheetData>'+
    row(1,["VSPH | "+resource,...Array(widths.length-1).fill("")],1,36)+row(2,[metadata,...Array(widths.length-1).fill("")],2,24)+
    '<row r="3" ht="8" customHeight="1"/>'+row(4,columns.map(c=>cleanText(c.label)),3,28)+data+
    '</sheetData><autoFilter ref="A4:'+lastCol+last+'"/><mergeCells count="2"><mergeCell ref="A1:'+lastCol+'1"/><mergeCell ref="A2:'+lastCol+'2"/></mergeCells>'+
    '<pageMargins left="0.3" right="0.3" top="0.5" bottom="0.5" header="0.2" footer="0.2"/></worksheet>';
  return storedZip({
    "[Content_Types].xml":XML+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>',
    "_rels/.rels":XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml":XML+'<workbook xmlns="'+NS+'" xmlns:r="'+REL+'"><bookViews><workbookView/></bookViews><sheets><sheet name="'+resource+'" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels":XML+'<Relationships xmlns="'+PKG+'"><Relationship Id="rId1" Type="'+REL+'/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="'+REL+'/styles" Target="styles.xml"/></Relationships>',
    "xl/styles.xml":styles,
    "xl/worksheets/sheet1.xml":worksheet,
  });
}
export function buildContactExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Contacts");}
export function buildAccountExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Accounts");}
export function exportContactExcel(filename,rows,columns,options){downloadExcel(filename,buildContactExcel(rows,columns,options));}
export function exportAccountExcel(filename,rows,columns,options){downloadExcel(filename,buildAccountExcel(rows,columns,options));}
export function buildOpportunityExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Opportunities");}
export function exportOpportunityExcel(filename,rows,columns,options){downloadExcel(filename,buildOpportunityExcel(rows,columns,options));}
function downloadExcel(filename,bytes){
  const blob=new Blob([bytes],{type:MIME});
  const url=URL.createObjectURL(blob),link=document.createElement("a");
  link.href=url;link.download=filename;link.click();
  // Give browsers time to acquire the download before revoking the object URL.
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function buildProjectExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Projects");}
export function exportProjectExcel(filename,rows,columns,options){downloadExcel(filename,buildProjectExcel(rows,columns,options));}

export function buildCampaignExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Campaigns");}
export function exportCampaignExcel(filename,rows,columns,options){downloadExcel(filename,buildCampaignExcel(rows,columns,options));}

export function buildEmailHistoryExcel(rows,columns,options){return buildListExcel(rows,columns,options,"Email history");}
export function exportEmailHistoryExcel(filename,rows,columns,options){downloadExcel(filename,buildEmailHistoryExcel(rows,columns,options));}

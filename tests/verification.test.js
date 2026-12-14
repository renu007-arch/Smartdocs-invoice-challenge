const test = require("node:test");
const assert = require("node:assert/strict");
function normalize(v){return String(v||"").toLowerCase().replace(/[^a-z0-9]/g,"");}
function verify(data, hash, existing){
  const alerts=[];
  if(!data.vendorName) alerts.push("Vendor name is missing.");
  if(!data.invoiceNumber) alerts.push("Invoice number is missing.");
  if(!data.invoiceDate) alerts.push("Invoice date is missing.");
  if(data.total == null) alerts.push("Invoice total is missing.");
  if(data.subtotal!=null && data.tax!=null && data.total!=null && Math.abs(data.subtotal+data.tax-data.total)>.02) alerts.push("Subtotal + tax does not match total.");
  const duplicate=existing.some(x=>x.fileHash===hash||(normalize(x.vendorName)===normalize(data.vendorName)&&normalize(x.invoiceNumber)===normalize(data.invoiceNumber)&&!!data.invoiceNumber));
  if(duplicate) alerts.push("Possible duplicate invoice");
  return duplicate?"Duplicate":alerts.length?"Review":"Verified";
}
const sample=[
 {vendorName:"Apex Supplies",invoiceNumber:"AP-1001",invoiceDate:"2026-01-05",subtotal:1000,tax:180,total:1180},
 {vendorName:"Bright Office",invoiceNumber:"BO-204",invoiceDate:"2026-01-07",subtotal:500,tax:90,total:590},
 {vendorName:"City Networks",invoiceNumber:"CN-882",invoiceDate:"2026-01-09",subtotal:2500,tax:450,total:2950},
 {vendorName:"Delta Systems",invoiceNumber:"DS-51",invoiceDate:"2026-01-11",subtotal:800,tax:144,total:944},
 {vendorName:"Evergreen Traders",invoiceNumber:"ET-77",invoiceDate:"2026-01-13",subtotal:1200,tax:216,total:1416}
];
test("5 invoice samples pass subtotal + tax checks",()=>{
  for(const row of sample) assert.equal(verify(row,"hash-"+row.invoiceNumber,[]),"Verified");
});
test("same vendor and invoice number is flagged as duplicate",()=>{
  assert.equal(verify(sample[0],"different-hash",[ {...sample[0],fileHash:"old"} ]),"Duplicate");
});
test("same file hash is flagged as duplicate",()=>{
  assert.equal(verify(sample[1],"same-hash",[ {...sample[1],fileHash:"same-hash"} ]),"Duplicate");
});
test("math mismatch is sent for review",()=>{
  assert.equal(verify({...sample[2],total:3000},"unique",[]),"Review");
});
test("missing invoice number is sent for review",()=>{
  assert.equal(verify({...sample[3],invoiceNumber:""},"unique-2",[]),"Review");
});

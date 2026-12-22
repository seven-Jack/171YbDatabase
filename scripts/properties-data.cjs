const fs = require('node:fs');
const path = require('node:path');

const rootDirectory = path.resolve(__dirname, '..');
const ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,95}$/;
const VERSION = /^\d+\.\d+\.\d+(?:\.\d+)?$/;
const EVIDENCE = ['theory','compilation-of-measurements','model-benchmarked-by-measurement'];
const STATUSES = ['reference-only','reference-compilation','specific-state-reference','pending'];

/** Validate the public properties reference dataset without evaluating a physics model. */
function validateProperties(data, {levels} = {}) {
  const errors=[];
  const error=(at,message)=>errors.push(`${at}: ${message}`);
  const plain=(value,at)=>{
    if (!value || typeof value!=='object' || Array.isArray(value) || Object.getPrototypeOf(value)!==Object.prototype) {
      error(at,'expected plain object');return false;
    }
    return true;
  };
  const exact=(value,keys,at)=>{
    if (!plain(value,at)) return false;
    for (const key of keys) if (!Object.hasOwn(value,key)) error(`${at}.${key}`,'required field');
    for (const key of Object.keys(value)) if (!keys.includes(key)) error(`${at}.${key}`,'unknown public field');
    return true;
  };
  const text=(value,at,pattern)=>{
    if (typeof value!=='string'||!value.trim()||value.length>1800) {error(at,'expected nonempty bounded text');return;}
    if (/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(value)||/(?:file:\/\/|\/Users\/|\/private\/|references\/papers|data\/literature)/i.test(value)) error(at,'unsafe public metadata');
    if (pattern&&!pattern.test(value)) error(at,'invalid format');
  };
  const number=(value,at,{min=-Infinity,max=Infinity,nullable=false}={})=>{
    if (nullable&&value===null) return;
    if (typeof value!=='number'||!Number.isFinite(value)||value<min||value>max) error(at,'invalid finite number');
  };
  const list=(value,at,visit,min=0,max=100)=>{
    if (!Array.isArray(value)||value.length<min||value.length>max) {error(at,'invalid bounded array');return;}
    value.forEach((item,index)=>visit(item,`${at}[${index}]`));
  };
  const texts=(value,at,min=1)=>list(value,at,(item,key)=>text(item,key),min);
  const enumeration=(value,allowed,at)=>{if(!allowed.includes(value))error(at,'invalid classification');};
  const unique=(rows,at)=>{
    if (Array.isArray(rows)&&new Set(rows.map(row=>row?.id)).size!==rows.length) error(at,'duplicate identity');
  };
  const sourceIds=new Set();
  const levelIds=new Set();
  try {
    levels ||= JSON.parse(fs.readFileSync(path.join(rootDirectory,'data/levels.json'),'utf8'));
    for (const row of levels.records) levelIds.add(row.id);
  } catch { error('levels','canonical level registry unavailable'); }

  if (!exact(data,['schemaVersion','propertiesVersion','reviewedAt','definition','sources','staticPolarizabilities','magicWavelengths','interactionAnchors','missingQuantities'],'properties')) return {valid:false,errors};
  if (data.schemaVersion!==1) error('schemaVersion','unsupported properties schema');
  text(data.propertiesVersion,'propertiesVersion',VERSION);
  text(data.reviewedAt,'reviewedAt',/^\d{4}-\d{2}-\d{2}$/);
  if (typeof data.reviewedAt==='string'&&(!Number.isFinite(Date.parse(`${data.reviewedAt}T00:00:00Z`))||new Date(`${data.reviewedAt}T00:00:00Z`).toISOString().slice(0,10)!==data.reviewedAt)) error('reviewedAt','invalid calendar date');
  text(data.definition,'definition');
  list(data.sources,'sources',(source,at)=>{
    if (!exact(source,['id','title','doi','url','locations'],at)) return;
    text(source.id,`${at}.id`,ID);if(sourceIds.has(source.id))error(`${at}.id`,'duplicate source');sourceIds.add(source.id);
    text(source.title,`${at}.title`);text(source.doi,`${at}.doi`,/^10\.\d{4,9}\/[\S]+$/);text(source.url,`${at}.url`);texts(source.locations,`${at}.locations`);
    try {const url=new URL(source.url);if(url.protocol!=='https:'||url.username||url.password||!url.hostname.includes('.'))throw Error();}catch{error(`${at}.url`,'expected public HTTPS URL without credentials');}
  },1);
  const refs=(value,at)=>{list(value,at,(id,key)=>{text(id,key,ID);if(!sourceIds.has(id))error(key,'unknown source');},1);};
  const measurement=(value,at,{allowNull=false,approximate=false}={})=>{
    const keys=['value','uncertainty','unit'];
    if(allowNull&&value?.value===null)keys.push('missingReason');
    else if(value&&Object.hasOwn(value,'missingReason'))keys.push('missingReason');
    if(approximate)keys.push('approximate');
    // Optional explanatory fields are explicit and bounded.
    if (value&&Object.hasOwn(value,'uncertaintyNote'))keys.push('uncertaintyNote');
    if (!exact(value,keys,at)) return;
    number(value.value,`${at}.value`,{nullable:allowNull});number(value.uncertainty,`${at}.uncertainty`,{min:0,nullable:true});text(value.unit,`${at}.unit`);
    if(value.value===null){text(value.missingReason,`${at}.missingReason`);if(value.uncertainty!==null)error(`${at}.uncertainty`,'missing value cannot have uncertainty');}
    if(value.uncertainty===null&&value.value!==null&&!value.uncertaintyNote&&!approximate)error(`${at}.uncertaintyNote`,'unknown uncertainty needs a note');
    if(Object.hasOwn(value,'uncertaintyNote'))text(value.uncertaintyNote,`${at}.uncertaintyNote`);
    if(approximate&&typeof value.approximate!=='boolean')error(`${at}.approximate`,'expected boolean');
  };
  const provenance=(row,at)=>{
    enumeration(row.evidenceKind,EVIDENCE,`${at}.evidenceKind`);enumeration(row.reviewStatus,STATUSES,`${at}.reviewStatus`);refs(row.sourceIds,`${at}.sourceIds`);
    text(row.sourceLocator,`${at}.sourceLocator`);texts(row.conditions,`${at}.conditions`);text(row.boundary,`${at}.boundary`);
  };
  list(data.staticPolarizabilities,'staticPolarizabilities',(row,at)=>{
    if(!exact(row,['id','stateId','stateLabel','alpha0','alpha2','evidenceKind','reviewStatus','sourceIds','sourceLocator','conditions','boundary'],at))return;
    text(row.id,`${at}.id`,ID);text(row.stateId,`${at}.stateId`,ID);if(!levelIds.has(row.stateId))error(`${at}.stateId`,'unknown canonical level');text(row.stateLabel,`${at}.stateLabel`);
    measurement(row.alpha0,`${at}.alpha0`);measurement(row.alpha2,`${at}.alpha2`,{allowNull:true});provenance(row,at);
    if(row.evidenceKind!=='theory'||row.reviewStatus!=='reference-only')error(at,'static reference must remain theory-only');
  });
  unique(data.staticPolarizabilities,'staticPolarizabilities');
  list(data.magicWavelengths,'magicWavelengths',(row,at)=>{
    if(!exact(row,['id','transitionLabel','state','specialType','wavelength','frequency','alpha1S0','polarizationAngle','evidenceKind','reviewStatus','sourceIds','sourceLocator','conditions','boundary'],at))return;
    text(row.id,`${at}.id`,ID);for(const key of ['transitionLabel','state','specialType'])text(row[key],`${at}.${key}`);
    measurement(row.wavelength,`${at}.wavelength`,{approximate:true});measurement(row.frequency,`${at}.frequency`,{approximate:true});measurement(row.alpha1S0,`${at}.alpha1S0`);
    if(!exact(row.polarizationAngle,['value','uncertainty','unit','label'],`${at}.polarizationAngle`))return;
    number(row.polarizationAngle.value,`${at}.polarizationAngle.value`,{nullable:true});number(row.polarizationAngle.uncertainty,`${at}.polarizationAngle.uncertainty`,{min:0,nullable:true});text(row.polarizationAngle.unit,`${at}.polarizationAngle.unit`);text(row.polarizationAngle.label,`${at}.polarizationAngle.label`);
    provenance(row,at);if(row.evidenceKind!=='compilation-of-measurements'||row.reviewStatus!=='reference-compilation')error(at,'magic point must remain a reference compilation');
  });
  unique(data.magicWavelengths,'magicWavelengths');
  list(data.interactionAnchors,'interactionAnchors',(row,at)=>{
    if(!exact(row,['id','isotope','pairState','nu','n','magneticField','theta','c6OverH','distanceRange','evidenceKind','reviewStatus','sourceIds','sourceLocator','conditions','boundary'],at))return;
    text(row.id,`${at}.id`,ID);if(row.isotope!==171)error(`${at}.isotope`,'only 171Yb may be published here');text(row.pairState,`${at}.pairState`);number(row.nu,`${at}.nu`,{min:0});if(row.n!==null)error(`${at}.n`,'integer n mapping is intentionally unknown');text(row.theta,`${at}.theta`);
    measurement(row.magneticField,`${at}.magneticField`);measurement(row.c6OverH,`${at}.c6OverH`,{approximate:true});
    if(row.c6OverH.uncertainty!==null)error(`${at}.c6OverH.uncertainty`,'source does not report a numeric C6 uncertainty; retain null');
    if(!exact(row.distanceRange,['min','max','unit'],`${at}.distanceRange`))return;number(row.distanceRange.min,`${at}.distanceRange.min`,{min:0});number(row.distanceRange.max,`${at}.distanceRange.max`,{min:row.distanceRange.min});text(row.distanceRange.unit,`${at}.distanceRange.unit`);
    provenance(row,at);if(row.evidenceKind!=='model-benchmarked-by-measurement'||row.reviewStatus!=='specific-state-reference')error(at,'interaction anchor classification changed');
  });
  unique(data.interactionAnchors,'interactionAnchors');
  list(data.missingQuantities,'missingQuantities',(row,at)=>{
    if(!exact(row,['quantity','status','reason'],at))return;text(row.quantity,`${at}.quantity`);enumeration(row.status,['pending'],`${at}.status`);text(row.reason,`${at}.reason`);
  },1);
  return {valid:errors.length===0,errors};
}

function prepareProperties(data,options={}) {
  const validation=validateProperties(data,options);
  if(!validation.valid)throw new Error(`Invalid public properties data:\n${validation.errors.join('\n')}`);
  return '// GENERATED from data/properties.json by scripts/properties-data.cjs. Do not edit.\n// Reference records retain evidence and applicability boundaries.\nexport const propertiesData = '+JSON.stringify(data,null,2)+';\n';
}

function exportProperties({root=rootDirectory,check=false}={}) {
  const input=JSON.parse(fs.readFileSync(path.join(root,'data/properties.json'),'utf8'));
  const levels=JSON.parse(fs.readFileSync(path.join(root,'data/levels.json'),'utf8'));
  const output=prepareProperties(input,{levels});
  const target=path.join(root,'src/data/generated-properties.js');
  const changed=!fs.existsSync(target)||fs.readFileSync(target,'utf8')!==output;
  if(changed&&check)throw new Error('src/data/generated-properties.js is stale; run node scripts/properties-data.cjs');
  if(changed){fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,output);}
  return {changed,version:input.propertiesVersion,staticRecords:input.staticPolarizabilities.length,magicRecords:input.magicWavelengths.length,interactionRecords:input.interactionAnchors.length};
}

module.exports={validateProperties,prepareProperties,exportProperties};
if(require.main===module){try{console.log(process.argv.includes('--check')?'Public properties data and generated module are current:':'Generated public properties module:',JSON.stringify(exportProperties({check:process.argv.includes('--check')})));}catch(error){console.error(error.message);process.exitCode=1;}}

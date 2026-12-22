import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createRequire} from 'node:module';
import {PROPERTIES,PROPERTIES_VERSION,getInteractionAnchor,getPropertySource,getStaticPolarizability} from '../../src/data/properties.js';

const require=createRequire(import.meta.url);
const {validateProperties,prepareProperties,exportProperties}=require('../../scripts/properties-data.cjs');
const input=JSON.parse(fs.readFileSync(new URL('../../data/properties.json',import.meta.url),'utf8'));
const clone=()=>structuredClone(input);

test('properties references are independently versioned, immutable and generated deterministically',()=>{
  assert.deepEqual(validateProperties(input),{valid:true,errors:[]});
  assert.equal(PROPERTIES_VERSION,'2026.12.20.1');
  assert.deepEqual(PROPERTIES,input);
  assert.equal(prepareProperties(input),fs.readFileSync(new URL('../../src/data/generated-properties.js',import.meta.url),'utf8'));
  assert.equal(exportProperties({check:true}).changed,false);
  assert.throws(()=>{PROPERTIES.staticPolarizabilities[0].alpha0.value=0;},TypeError);
  assert.equal(getPropertySource('missing'),null);
  assert.equal(getStaticPolarizability('missing'),null);
  assert.equal(getInteractionAnchor('missing'),null);
});

test('static polarizabilities preserve component type, uncertainty and electronic-state boundary',()=>{
  const ground=getStaticPolarizability('yb171-6s2-1s0');
  assert.deepEqual(ground.alpha0,{value:118,uncertainty:45,unit:'a.u.'});
  assert.equal(ground.alpha2.value,null);
  assert.match(ground.alpha2.missingReason,/J = 0/);
  const p1=getStaticPolarizability('yb171-6s6p-3p1');
  assert.deepEqual(p1.alpha0,{value:278,uncertainty:15,unit:'a.u.'});
  assert.deepEqual(p1.alpha2,{value:24.3,uncertainty:1.5,unit:'a.u.'});
  const s=getStaticPolarizability('yb171-6s7s-3s1');
  assert.equal(s.alpha0.value,2030);
  assert.equal(s.alpha0.uncertainty,null);
  assert.match(s.alpha0.uncertaintyNote,/不能解释为零/);
  assert.match(s.boundary,/不得.*外推.*65S/);
  for(const row of PROPERTIES.staticPolarizabilities){
    assert.equal(row.evidenceKind,'theory');
    assert.equal(row.reviewStatus,'reference-only');
    assert.match(row.conditions.join(' '),/静态极化率/);
  }
});

test('magic points retain isotope, hyperfine, polarization and model-polarizability boundaries',()=>{
  const triple=PROPERTIES.magicWavelengths.find(row=>row.id==='triple-magic-759');
  assert.equal(triple.wavelength.value,759.3560633);
  assert.equal(triple.wavelength.uncertainty,.0000031);
  assert.equal(triple.frequency.value,394.7982672);
  assert.equal(triple.polarizationAngle.value,17);
  assert.match(triple.state,/F=3\/2, mF=−1\/2/);
  assert.match(triple.boundary,/188 a\.u\..*¹S₀/);
  const operational=PROPERTIES.magicWavelengths.find(row=>row.id==='operational-magic-1036');
  assert.match(operational.conditions.join(' '),/宽带/);
  assert.equal(operational.polarizationAngle.value,null);
  assert.equal(operational.polarizationAngle.label,'未报告');
  assert.ok(PROPERTIES.magicWavelengths.every(row=>row.evidenceKind==='compilation-of-measurements'&&row.reviewStatus==='reference-compilation'));
});

test('C6 is a single conditional literature anchor and cannot become an n-scaling prediction',()=>{
  const anchor=getInteractionAnchor('peper-34-c6');
  assert.equal(anchor.nu,54.28);
  assert.equal(anchor.n,null);
  assert.equal(anchor.c6OverH.value,34);
  assert.equal(anchor.c6OverH.approximate,true);
  assert.equal(anchor.c6OverH.uncertainty,null);
  assert.equal(anchor.magneticField.value,4.88);
  assert.equal(anchor.theta,'π/2');
  assert.deepEqual(anchor.distanceRange,{min:3.3,max:4.5,unit:'µm'});
  assert.match(anchor.boundary,/不得映射成 n=57/);
  assert.match(anchor.boundary,/不得用于 n¹¹ 外推/);
  assert.ok(PROPERTIES.missingQuantities.some(row=>/阻塞半径/.test(row.quantity)&&row.status==='pending'));
});

test('public validator rejects unsafe provenance, false evidence upgrades and lost applicability conditions',()=>{
  const mutations=[
    data=>{data.originalPDF='/Users/seven/private.pdf';},
    data=>{data.sources[0].url='file:///Users/seven/private.pdf';},
    data=>{data.staticPolarizabilities[0].sourceIds=['missing-source'];},
    data=>{data.staticPolarizabilities[0].stateId='missing-level';},
    data=>{data.staticPolarizabilities[0].evidenceKind='experiment';},
    data=>{data.magicWavelengths[0].reviewStatus='verified';},
    data=>{data.magicWavelengths[0].polarizationAngle={value:0,uncertainty:null,unit:'deg'};},
    data=>{data.interactionAnchors[0].n=57;},
    data=>{data.interactionAnchors[0].c6OverH.uncertainty=0;},
    data=>{data.interactionAnchors[0].boundary='';},
    data=>{data.staticPolarizabilities.push(structuredClone(data.staticPolarizabilities[0]));},
  ];
  for(const mutate of mutations){const data=clone();mutate(data);assert.equal(validateProperties(data).valid,false);assert.throws(()=>prepareProperties(data),/Invalid public properties data/);}
});

test('build-style export refuses stale generated properties and publishes no audit-directory dependency',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'yb171-properties-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  fs.mkdirSync(path.join(root,'data'),{recursive:true});
  fs.mkdirSync(path.join(root,'src/data'),{recursive:true});
  fs.copyFileSync(new URL('../../data/levels.json',import.meta.url),path.join(root,'data/levels.json'));
  fs.writeFileSync(path.join(root,'data/properties.json'),JSON.stringify(input));
  exportProperties({root});
  assert.equal(exportProperties({root,check:true}).changed,false);
  const changed=clone();changed.propertiesVersion='2026.12.20.2';
  fs.writeFileSync(path.join(root,'data/properties.json'),JSON.stringify(changed));
  assert.throws(()=>exportProperties({root,check:true}),/stale/);
  assert.doesNotMatch(fs.readFileSync(path.join(root,'src/data/generated-properties.js'),'utf8'),/data\/literature|\/Users\//);
});

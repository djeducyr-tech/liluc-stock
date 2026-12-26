'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {isTrusted, normalize, AlertState, WEB_URL} = require('../state.cjs');
const message=(key='one',urgent=false)=>({visible:true,key,name:'Ricardo',urgent});
test('only exact LiLuc test origin and directory accepted',()=>{
  assert(isTrusted(WEB_URL));assert(!isTrusted('https://djeducyr-tech.github.io.evil.test/liluc-stock/pruebas-v63/'));assert(!isTrusted('https://djeducyr-tech.github.io/liluc-stock/pruebas-v63/evil'));assert(!isTrusted('https://djeducyr-tech.github.io:444/liluc-stock/pruebas-v63/'));assert(!isTrusted('file:///tmp/test'));
});
test('snapshot rejects invalid identity and never forwards chat body',()=>{
  assert.equal(normalize({visible:true,key:'<script>'}),null);
  const a=normalize({...message(),name:'Ricardo\u0000',body:'private text'});
  assert.deepEqual(a,{key:'one',name:'Ricardo',urgent:false});
});
test('show in background only and preserve dismissal on heartbeat',()=>{
  const s=new AlertState();s.receive(message(),1000);
  assert(s.candidate({now:1001}));assert.equal(s.candidate({focused:true,now:1001}),null);
  assert.equal(s.candidate({locked:true,now:1001}),null);assert.equal(s.candidate({paused:true,now:1001}),null);s.dismiss();
  s.receive(message(),2000);assert.equal(s.candidate({now:2001}),null);
  s.receive(message('two',true),3000);assert.equal(s.candidate({now:3001}).urgent,true);
});
test('hide expired or invalidated state, including logout',()=>{
  const s=new AlertState();s.receive(message(),1000);
  assert.equal(s.candidate({now:21000}),null);
  s.receive(null,21001);assert.equal(s.candidate({now:21002}),null);
  s.receive(message(),22000);s.clear();assert.equal(s.candidate(),null);
});

(() => {
  'use strict';
  const fields = ['done','activity','finishedAt','solved9','mistakes9'];
  const KEY = 'barskov-learning-map-v1';
  const isRecord = value => Boolean(value && typeof value==='object' && !Array.isArray(value));
  const read = () => {
    try { return JSON.parse(localStorage.getItem(KEY)||'{}') || {}; } catch { return {}; }
  };
  const project = state => ({
    ...Object.fromEntries(fields.map(key=>[key,key==='done'
      ? [...new Set((Array.isArray(state.done)?state.done:[]).filter(value=>typeof value==='string'))].sort()
      : Object.fromEntries(Object.entries(isRecord(state[key])?state[key]:{}).sort(([a],[b])=>a.localeCompare(b))) ])),
    resetAt:Number(state.resetAt)||0
  });
  const latest = (a,b) => Object.fromEntries([...new Set(Object.keys(a).concat(Object.keys(b)))].map(id=>[id,Math.max(Number(a[id])||0,Number(b[id])||0)]));
  const merge = (a,b) => {
    const activity=Object.fromEntries([...new Set(Object.keys(a.activity).concat(Object.keys(b.activity)))].map(id=>[id,{
      theory:Boolean(a.activity[id]?.theory||b.activity[id]?.theory), task:Boolean(a.activity[id]?.task||b.activity[id]?.task)
    }]));
    const solved9=latest(a.solved9,b.solved9);
    const mistakes9=latest(a.mistakes9,b.mistakes9);
    for(const id of Object.keys(solved9))delete mistakes9[id];
    const done=a.done.concat(b.done,Object.keys(activity).filter(id=>activity[id].theory&&activity[id].task));
    return project({done,activity,resetAt:a.resetAt,finishedAt:latest(a.finishedAt,b.finishedAt),solved9,mistakes9});
  };
  const snapshot = () => project(read());
  const apply = (incoming,restore=false) => {
    const before=read();
    const local=project(before);
    const cloud=project(isRecord(incoming)?incoming:{});
    const result=restore || cloud.resetAt>local.resetAt ? cloud
      : local.resetAt>cloud.resetAt ? local : merge(local,cloud);
    const equal = (a,b) => JSON.stringify(a)===JSON.stringify(b);
    if(!equal(result,local)){
      localStorage.setItem(KEY,JSON.stringify({...before,...result}));
      window.dispatchEvent(new Event('barskov:map-synced'));
    }
    return !equal(result,cloud);
  };
  window.BarskovMapCloud = {snapshot,apply};
})();

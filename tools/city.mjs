import {bundle} from '../build.mjs';import {open,save} from './shot.mjs';import fs from 'fs';
fs.writeFileSync('shots/city_t.html','<!doctype html><body style="margin:0;background:#000"><canvas id=c></canvas><script>/*BUNDLE*/</script>');await bundle('tools/city.js',['shots/city.html'],'shots/city_t.html');
const {b,p}=await open(process.cwd()+'/shots/city.html');await p.waitForFunction('window.ready');
const jobs=JSON.parse(process.argv[2]);for(const [n,l,o] of jobs){save(`shots/${n}.png`,await p.evaluate(([l,o])=>window.shot(l,o),[l,o||{}]))}await b.close();

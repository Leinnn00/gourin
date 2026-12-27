import * as T from 'three';import {View,U,mat,LAYER} from '../src/gfx/render.js';import {CarMesh} from '../src/gfx/carmesh.js';
const lm=new T.DataTexture(new Uint8Array(4*4*4).fill(30),4,4);lm.needsUpdate=true;U.uLM.value=lm;
const v=new View(document.getElementById('c'));v.resize(1280,720,1);
const gg=new T.PlaneGeometry(200,200);gg.rotateX(-Math.PI/2);const n=gg.attributes.position.count,c=new Uint8Array(n*4);for(let i=0;i<n;i++){c.set([52,50,70,0],i*4)}gg.setAttribute('acol',new T.BufferAttribute(c,4,true));const g=new T.Mesh(gg,mat());g.layers.set(LAYER.GROUND);v.scene.add(g);
window.shot=(list,o={})=>{for(const m of window.__m||[])v.scene.remove(m.root);window.__m=list.map(([k,p,x,z,ry],i)=>{const m=new CarMesh(k,p||{},.3+i*.1);m.root.position.set(x,0,z);m.root.rotation.y=ry;v.scene.add(m.root);return m});
 U.uLP.value[0].set(6,5,8,26);U.uLC.value[0].set(1.6,.5,1.5);U.uLP.value[1].set(-9,4,2,26);U.uLC.value[1].set(.3,1.0,1.8);
 v.cam.fov=o.fov||32;v.cam.updateProjectionMatrix();v.cam.position.set(...(o.cam||[9,6,12]));v.cam.lookAt(...(o.at||[0,1,0]));v.render();return document.getElementById('c').toDataURL('image/png')};window.ready=1;

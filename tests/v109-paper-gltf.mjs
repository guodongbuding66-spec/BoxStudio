import {readFile,writeFile} from 'node:fs/promises';import{resolve}from'node:path';import assert from'node:assert/strict';import validator from'gltf-validator';
const dir=resolve(process.argv[2]||'artifacts/v109-paper-native'),files=[];
for(const p of ['small','velvet','tea'])for(const k of ['base','adopted']){const file=p+'/'+k+'.glb',bytes=await readFile(dir+'/'+file),v=await validator.validateBytes(new Uint8Array(bytes));assert.equal(v.issues.numErrors,0);files.push({file,bytes:bytes.length,errors:v.issues.numErrors,warnings:v.issues.numWarnings,triangles:v.info.totalTriangleCount,materials:v.info.materialCount});}
await writeFile(dir+'/khronos.json',JSON.stringify(files,null,2));console.log(files);

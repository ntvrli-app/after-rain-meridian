// Meridian Causeway. Resample a closed centripetal spline at 1 m intervals.
// Runtime sampling uses distance, so physics is independent of spline knot density.
import {CatmullRomCurve3,Vector3} from 'three';
const path=new CatmullRomCurve3([
 [0,8,0],[0,13,-170],[0,15,-335],[24,13,-446],[124,7,-541],[260,6,-528],[355,8,-429],
 [479,11,-403],[624,10,-429],[733,7,-343],[719,6,-211],[602,7,-119],[571,8,14],[650,12,137],
 [666,16,273],[588,18,389],[424,13,448],[302,7,398],[196,7,266],[109,10,255],[12,12,299],
 [-91,14,290],[-150,13,206],[-123,12,116],[-32,9,70]
].map(p=>new Vector3(...p)),true);
path.arcLengthDivisions=8000;
const N=Math.round(path.getLength()), p=path.getSpacedPoints(N);
const at=i=>p[(i+N)%N], angle=i=>Math.atan2(at(i-2).x-at(i+2).x,at(i-2).z-at(i+2).z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const table=p.map((v,i)=>({...v,angle:angle(i),curve:wrap(angle(i+6)-angle(i-6))/12,pitch:Math.atan2(at(i+3).y-at(i-3).y,6)}));
export function route(s){
 const u=((s%N)+N)%N,i=u|0,t=u-i,b=table[i+1],a=table[i];
 return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,angle:a.angle+wrap(b.angle-a.angle)*t,curve:a.curve+(b.curve-a.curve)*t,pitch:a.pitch+(b.pitch-a.pitch)*t};
}
route.lengthM=N;
export default route;

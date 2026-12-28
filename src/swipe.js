/* ---- reads a finger as up, right, down or left. No page needed, so it can be tested ----
   A real swipe bends, wobbles and hooks at the end. The first clear lean decides the direction. After that the finger has to
   really turn a corner to change it, so a curl at the end of a swipe right isn't taken for down */
function swipeReader(first=12,next=30){
  let a=null,p=null,last=null;
  const D=[[0,-1],[1,0],[0,1],[-1,0]];
  return {
    start(x,y){a=[x,y];p=[x,y];last=null},
    end(){const n=last===null;a=null;return n}, // true if it never moved far enough to be a swipe
    move(x,y){
      if(!a)return null;
      const sx=x-p[0],sy=y-p[1];p=[x,y];
      if(last!==null){const[u,v]=D[last],on=sx*u+sy*v,off=Math.abs(sx*v)+Math.abs(sy*u);
        if(on>0&&on>=off){a=[x,y];return null}                 // still going the same way
        if(on>0)a=[a[0]+on*Math.abs(u)*u,a[1]+on*Math.abs(v)*v]} // bending: only the sideways part builds up
      const dx=x-a[0],dy=y-a[1],ax=Math.abs(dx),ay=Math.abs(dy),big=Math.max(ax,ay),far=last===null?first:next;
      if(big<far||(big<Math.min(ax,ay)*1.25&&big<far*2.5))return null; // too short, or too close to diagonal to call yet
      const d=ax>ay?(dx>0?1:3):(dy>0?2:0);a=[x,y];
      return d===last?null:last=d;
    }
  };
}

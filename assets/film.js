// A night drive in the rain, drawn live. It stands in for whatever is playing on the PC.
const VERTEX = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
const FRAGMENT = `precision highp float;
uniform vec2 size; uniform float time; uniform float tone;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}

// Rain on the glass: beads that sit still, and drops that run down and leave a trail.
float beads(vec2 u,float t){
  u*=22.; vec2 c=floor(u),f=fract(u)-.5,r=h2(c);
  float d=length(f-(r-.5)*.6);
  return smoothstep(.26*r.x+.04,0.,d)*fract(r.y*13.)*smoothstep(1.,.2,fract(t*.12+r.x*9.));
}
vec2 runner(vec2 u,float t){
  vec2 g=vec2(9.,1.6),q=u; u.y+=t*.35; float id=floor(u.x*g.x); u.y+=h1(id)*7.;
  vec2 c=floor(u*g),f=fract(u*g)-vec2(.5,0.); vec2 r=h2(c+3.);
  float x=(r.x-.5)*.7+sin(q.y*18.+r.y*6.)*.07;
  float k=fract(t*.55+r.y),y=(smoothstep(0.,.86,k)*smoothstep(1.,.86,k)-.5)*.86+.5;
  float drop=smoothstep(.34,0.,length((f-vec2(x,y))*g.yx*vec2(1.,.62)/1.6));
  float w=sqrt(smoothstep(1.,y,f.y)),dx=abs(f.x-x);
  float trail=smoothstep(.2*w,.06*w*w,dx)*smoothstep(-.02,.02,f.y-y)*w;
  float dots=smoothstep(.3,0.,length(vec2(f.x-x,(fract(q.y*14.)-.5)*.6)))*trail*r.x;
  return vec2(drop+dots,trail);
}
float water(vec2 u,float t){return beads(u,t)*.7+runner(u,t).x+runner(u*1.7+4.3,t*.8).x*.8;}

float disc(vec2 u,vec2 c,float r){
  float d=length(u-c)/r; return smoothstep(1.,.86,d)*mix(.62,1.,smoothstep(.55,.97,d));
}
// One light and its reflection on the wet road, 1.15 below the camera.
vec3 light(vec2 u,vec3 at,vec3 colour,float r){
  if(at.z<.35)return vec3(0.);
  vec2 c=at.xy/at.z; float s=r*(.5+.9/at.z);
  float fade=smoothstep(26.,12.,at.z)*smoothstep(.35,1.4,at.z);
  float l=disc(u,c,s)*.95+exp(-dot(u-c,u-c)/(s*s*7.))*.2;
  vec2 m=vec2(at.x,-2.3-at.y)/at.z; vec2 d=(u-m)/vec2(s*1.15,s*6.+.05);
  l+=exp(-dot(d,d)*1.5)*.5*step(u.y,.02);
  return colour*l*fade;
}
vec3 street(vec2 u,float t){
  float y=u.y; vec3 night=mix(vec3(.018,.028,.052),vec3(.075,.07,.115),tone);
  vec3 glow=mix(vec3(.23,.095,.05),vec3(.42,.17,.12),tone);
  vec3 c=night+glow*exp(-abs(y-.03)*5.)+vec3(.02,.04,.07)*smoothstep(.0,.9,y);
  c*=mix(.55,1.,smoothstep(-.02,.02,y));
  float go=t*.42;
  for(int i=0;i<9;i++){
    float n=float(i),k=n-fract(go),id=n+floor(go),z=k*3.+.6;
    c+=light(u,vec3(-3.1,2.35,z),vec3(1.,.55,.22),.05);
    c+=light(u,vec3(3.1,2.35,z+1.5),vec3(1.,.55,.22),.05);
    for(int j=0;j<2;j++){
      float q=id*7.+float(j)*3.7,side=float(j)*2.-1.,a=h1(q);
      vec3 hue=a<.3?vec3(1.,.30,.16):a<.55?vec3(.16,.62,.78):a<.8?vec3(1.,.76,.42):vec3(.42,.36,.95);
      c+=light(u,vec3(side*(3.7+h1(q+1.)*3.2),-.2+h1(q+2.)*2.4,z+h1(q+3.)*2.),hue*(.55+.45*h1(q+4.)),.055+.03*h1(q+5.));
    }
  }
  for(int i=0;i<3;i++){
    float n=float(i),z=24.-fract(t*.105+n/3.+h1(n)*.12)*24.;
    vec3 w=vec3(.86,.92,1.)*1.15;
    c+=light(u,vec3(-1.75,-.62,z),w,.042)+light(u,vec3(-1.15,-.62,z),w,.042);
    float b=5.5+n*4.5+sin(t*.23+n*2.1)*1.6,x=.75+.55*sin(n*2.4+t*.05);
    vec3 red=vec3(1.,.09,.06)*(1.+.5*smoothstep(.6,.9,sin(t*.4+n*2.)));
    c+=light(u,vec3(x,-.6,b),red,.036)+light(u,vec3(x+.62,-.6,b),red,.036);
  }
  return c;
}
void main(){
  vec2 q=gl_FragCoord.xy/size,u=(gl_FragCoord.xy-.5*size)/size.y; float t=time+40.;
  vec2 g=u*vec2(1.,1.)+vec2(0.,.0),e=vec2(.0016,0.);
  float w=water(g,t); vec2 n=vec2(water(g+e,t)-w,water(g+e.yx,t)-w);
  vec2 v=u*.98+vec2(sin(t*.31)*.006,sin(t*.9)*.003+.02);
  vec3 c=street(v-n*.55,t);
  c+=pow(max(0.,n.y-n.x),2.)*vec3(.5,.6,.7);
  c*=1.-.55*dot(q-.5,q-.5)*1.7;
  c=c/(1.+c*.35); c=pow(c,vec3(.82));
  c+=(h1(dot(gl_FragCoord.xy,vec2(.013,.71))+fract(time)*9.)-.5)*.028;
  gl_FragColor=vec4(c,1.);
}`;

/** Starts the film on a canvas. Returns play(on), or null when the browser cannot draw it and the still picture stays. */
export function film(canvas, { tone = 0, still = false, width = 1280 } = {}) {
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const program = gl.createProgram();
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.bindAttribLocation(program, 0, "p");
  gl.vertexAttribPointer(gl.getAttribLocation(program, "p"), 2, gl.FLOAT, false, 0, 0);
  const at = (name) => gl.getUniformLocation(program, name);
  const size = at("size"), time = at("time");
  gl.uniform1f(at("tone"), tone);
  let clock = 0, last = 0, frame = 0;
  const draw = () => {
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, clock);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const fit = () => {
    const scale = Math.min(1, width / canvas.clientWidth);
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale));
    canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    draw();
  };
  new ResizeObserver(fit).observe(canvas);
  fit();
  canvas.classList.add("ready");
  const step = (now) => {
    frame = requestAnimationFrame(step);
    if (now - last < 30) return; // about 30 pictures a second is plenty for a film
    clock += Math.min(now - last, 100) / 1000;
    last = now;
    draw();
  };
  return (on) => {
    cancelAnimationFrame(frame);
    if (on && !still) { last = performance.now(); frame = requestAnimationFrame(step); }
  };
}

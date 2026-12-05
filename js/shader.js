// 演出モードの背景を描くフラグメントシェーダー(WebGL 1)
// T 時刻 / P 拍の脈動 / K 操作の勢い / H,Q 衝撃波の経過と強さ / X,Y,M 切り替え前後の背景と混ぜ具合 / A,B,G レベルの色
// 背景は 0 オーロラ、1 星雲、2 光の波紋、3 月夜の海
export const FRAG = `precision highp float;
uniform vec2 R;uniform float T,P,K,H,Q,X,Y,M;uniform vec3 A,B,G;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(p);p=p*2.03+17.;a*=.5;}return v;}
vec3 stars(vec2 p,float v){vec3 c=vec3(0);for(int i=0;i<6;i++){float z=fract(float(i)/6.+T*v);vec2 u=p*mix(11.,1.,z)+float(i)*31.;vec2 g=floor(u);float r=h(g);float d=length(fract(u)-.5-.35*vec2(r-.5,h(g+7.)-.5));c+=mix(A,vec3(1),r)*smoothstep(.09,0.,d)*step(.55,r)*z*(1.-z)*4.;}return c;}
vec3 aurora(vec2 p){vec3 c=G*.14+stars(p,.008)*.7;for(int i=0;i<3;i++){float f=float(i),y=p.y+.55-.42*f+.9*(fbm(vec2(p.x*1.1+f*4.,T*.1+f))-.5);float s=exp(-abs(y)*(y>0.?2.6:14.));c+=mix(A,B,f*.5)*s*(.25+.75*n(vec2(p.x*13.+f*9.,T*.6)))*.75;}return c;}
vec3 warp(vec2 p){float f=fbm(p*1.5+T*.05);float g=fbm(p*1.8+f*2.2-T*.04);return mix(G*.15,A,g*g*f*1.8)+B*pow(g,4.)*1.6+stars(p,.07)*1.4;}
vec3 bloom(vec2 p){float r=length(p),a=atan(p.y,p.x);vec3 c=G*.12+stars(p,.015)*.6;for(int i=0;i<6;i++){float f=float(i),s=mod(f,2.)*2.-1.;float q=abs(r-.3-.28*f-.04*P-.09*cos(a*(6.+f*2.)+s*T*.35));c+=mix(A,B,f/5.)*(.014/(q+.012))*.5;}return c;}
vec3 ocean(vec2 p){vec3 c=G*.12+mix(A,B,.3)*exp(-abs(p.y)*5.)*.5;vec2 m=p-vec2(1.15,.5);c+=mix(B,vec3(1),.5)*(smoothstep(.27,.26,length(m))*.75+.05/(length(m)+.08));if(p.y<0.){float z=.4/(.03-p.y);vec2 u=vec2(p.x*z*5.,z*5.+T*1.2);float w=n(u*.22+T*.3);float d=length(fract(u)-.5);c+=mix(A,B,w)*smoothstep(.42,.05,d)*(.3+w*1.5)*exp(-z*.22);}else c+=stars(p,.005);return c;}
vec3 scene(float i,vec2 p){if(i<.5)return aurora(p);if(i<1.5)return warp(p);if(i<2.5)return bloom(p);return ocean(p);}
void main(){vec2 p=(gl_FragCoord.xy*2.-R)/R.y;float r=length(p),s=(r-H*1.7)*5.,w=exp(-s*s)*Q;p-=p/(r+.01)*w*.16;
vec3 c=scene(Y,p);if(M<1.)c=mix(scene(X,p),c,M);
c*=.72+.22*P+.5*K;c+=mix(A,B,.5)*w*.55;gl_FragColor=vec4(1.-exp(-c*1.15),1);}`;

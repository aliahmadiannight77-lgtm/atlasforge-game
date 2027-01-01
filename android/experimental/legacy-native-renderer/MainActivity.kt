package com.atlasforge.prism

import android.app.Activity
import android.os.Bundle
import android.graphics.*
import android.opengl.GLES30.*
import android.opengl.GLSurfaceView
import android.opengl.Matrix
import android.view.*
import android.widget.FrameLayout
import javax.microedition.khronos.egl.EGLConfig
import javax.microedition.khronos.opengles.GL10
import kotlin.math.*

/** Kotlin native Android entry point. No WebView. The GLB reader only draws visual artwork. */
class MainActivity: Activity() {
 private lateinit var surface: GLSurfaceView
 override fun onCreate(savedInstanceState: Bundle?) {
  super.onCreate(savedInstanceState)
  window.decorView.systemUiVisibility=(View.SYSTEM_UI_FLAG_FULLSCREEN or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY)
  val render=PrismRenderer(this);surface=GLSurfaceView(this)
  surface.setEGLContextClientVersion(3);surface.setRenderer(render);surface.renderMode=GLSurfaceView.RENDERMODE_CONTINUOUSLY
  val frame=FrameLayout(this);frame.addView(surface);frame.addView(PrismHud(this,render,surface));setContentView(frame)
 }
 override fun onPause(){super.onPause();surface.onPause()}
 override fun onResume(){super.onResume();surface.onResume()}
}

private data class Sector(val name:String,val cores:Int,val hold:Float,val limit:Float)
private data class Orb(val x:Float,val z:Float,var done:Boolean=false)
private val sectors=listOf(Sector("شهر",3,0f,150f),Sector("صنعتی",2,20f,165f),Sector("ترمینال",4,0f,180f),Sector("غار کریستالی",3,25f,190f))
internal class PrismRenderer(private val activity:Activity):GLSurfaceView.Renderer{
 @Volatile var stateText="آماده‌سازی مدل‌ها";@Volatile var menu=true;@Volatile var level=0;@Volatile var score=0
 @Volatile var shield=100f;@Volatile var energy=100f;@Volatile var remaining=150f;@Volatile var collected=0
 @Volatile var result="";@Volatile var paused=false;@Volatile var dx=0f;@Volatile var dz=0f;@Volatile var pulseRequested=false
 private var x=0f;private var z=36f;private var heading=0f;private var hold=0f;private var cooldown=0f;private var last=0L
 private var program=0;private var aPos=0;private var aCol=0;private var uMvp=0;private val vp=FloatArray(16)
 private val projection=FloatArray(16);private val view=FloatArray(16);private val model=FloatArray(16);private val mvp=FloatArray(16)
 private val cache=mutableMapOf<String,GlbArt.Art>();private val orbs=mutableListOf<Orb>();private val hazards=mutableListOf<Orb>();private var effect=0f
 private lateinit var cube:GlbArt.Art
 private val places=listOf(Triple("civic",-25f,-28f),Triple("terminal",30f,-30f),Triple("warehouse",-28f,27f),Triple("medic",30f,27f),Triple("industry",-77f,-27f),Triple("warehouse",76f,25f))
 override fun onSurfaceCreated(gl:GL10?,cfg:EGLConfig?){
  glEnable(GL_DEPTH_TEST);glClearColor(.11f,.20f,.28f,1f)
  val vert=shader(GL_VERTEX_SHADER,"#version 300 es\nin vec3 aPos;in vec3 aCol;uniform mat4 uMvp;out vec3 c;void main(){c=aCol;gl_Position=uMvp*vec4(aPos,1.0);}")
  val frag=shader(GL_FRAGMENT_SHADER,"#version 300 es\nprecision mediump float;in vec3 c;out vec4 color;void main(){color=vec4(c,1.0);}")
  program=glCreateProgram();glAttachShader(program,vert);glAttachShader(program,frag);glLinkProgram(program);val ok=IntArray(1);glGetProgramiv(program,GL_LINK_STATUS,ok,0);check(ok[0]==1){glGetProgramInfoLog(program)}
  aPos=glGetAttribLocation(program,"aPos");aCol=glGetAttribLocation(program,"aCol");uMvp=glGetUniformLocation(program,"uMvp")
  cube=unitCube(.67f,.79f,.85f)
  for(n in listOf("rover","engineer","warehouse","industry","civic","medic","terminal"))try{cache[n]=GlbArt.read(activity.assets,"$n.glb")}catch(_:Exception){}
  stateText="مدل آماده: ${cache.size} از 7";reset(0);menu=true;last=0
 }
 private fun shader(type:Int,src:String):Int {val s=glCreateShader(type);glShaderSource(s,src);glCompileShader(s);val ok=IntArray(1);glGetShaderiv(s,GL_COMPILE_STATUS,ok,0);check(ok[0]==1){glGetShaderInfoLog(s)};return s}
 private fun unitCube(r:Float,g:Float,b:Float):GlbArt.Art{
  val verts=arrayOf(floatArrayOf(-.5f,0f,-.5f),floatArrayOf(.5f,0f,-.5f),floatArrayOf(.5f,1f,-.5f),floatArrayOf(-.5f,1f,-.5f),floatArrayOf(-.5f,0f,.5f),floatArrayOf(.5f,0f,.5f),floatArrayOf(.5f,1f,.5f),floatArrayOf(-.5f,1f,.5f))
  val faces=arrayOf(intArrayOf(0,1,2,0,2,3),intArrayOf(4,6,5,4,7,6),intArrayOf(0,3,7,0,7,4),intArrayOf(1,5,6,1,6,2),intArrayOf(3,2,6,3,6,7),intArrayOf(0,4,5,0,5,1))
  val out=FloatArray(216);var i=0;for((j,face)in faces.withIndex())for(k in face){for(v in verts[k])out[i++]=v;val shade=if(j==4)1f else .78f;out[i++]=r*shade;out[i++]=g*shade;out[i++]=b*shade};return GlbArt.Art(out)
 }
 private val terrain by lazy{unitCube(.40f,.46f,.41f)};private val street by lazy{unitCube(.24f,.30f,.35f)};private val energyOrb by lazy{unitCube(.17f,.95f,.87f)};private val hazardOrb by lazy{unitCube(.99f,.57f,.24f)};private val exitOrb by lazy{unitCube(.25f,.90f,.55f)}
 override fun onSurfaceChanged(gl:GL10?,w:Int,h:Int){glViewport(0,0,w,h);Matrix.perspectiveM(projection,0,53f,w.toFloat()/h.coerceAtLeast(1),.15f,350f)}
 fun reset(l:Int){level=l.coerceIn(0,sectors.lastIndex);x=0f;z=36f;heading=0f;shield=100f;energy=100f;collected=0;hold=0f;cooldown=0f;remaining=sectors[level].limit;result="";paused=false;dx=0f;dz=0f;orbs.clear();hazards.clear();val points=listOf(-48f to -47f,48f to -47f,0f to -75f,74f to 0f);for(p in points.take(sectors[level].cores))orbs.add(Orb(p.first,p.second));for(p in listOf(-48f to 2f,48f to 2f,0f to -50f,-48f to 65f,48f to 65f))hazards.add(Orb(p.first,p.second));last=0}
 private fun dist(a:Float,b:Float,c:Float,d:Float)=sqrt((a-c)*(a-c)+(b-d)*(b-d))
 private fun ready():Boolean=collected==sectors[level].cores&&hold>=sectors[level].hold
 private fun step(dt:Float){
  if(menu||paused||result.isNotEmpty())return
  val d=sqrt(dx*dx+dz*dz).coerceAtLeast(1f);x=(x+dx/d*13f*dt).coerceIn(-104f,104f);z=(z+dz/d*13f*dt).coerceIn(-104f,104f);if(abs(dx)+abs(dz)>.02f)heading=atan2(dx,dz)*180f/PI.toFloat()
  energy=(energy+15*dt).coerceAtMost(100f);cooldown=(cooldown-dt).coerceAtLeast(0f);effect=(effect-dt).coerceAtLeast(0f)
  if(pulseRequested){pulseRequested=false;if(energy>=25&&cooldown<=0){energy-=25;cooldown=2.8f;effect=.5f;for(o in hazards)if(!o.done&&dist(x,z,o.x,o.z)<12f){o.done=true;score+=25}}}
  for(o in orbs)if(!o.done&&dist(x,z,o.x,o.z)<4f){o.done=true;collected++;score+=100}
  val near=hazards.count{!it.done&&dist(x,z,it.x,it.z)<5f}
  shield=(shield+(if(near>0)-6f*near else 3f)*dt).coerceIn(0f,100f)
  if(collected==sectors[level].cores&&dist(x,z,48f,47f)<7f)hold=(hold+dt).coerceAtMost(sectors[level].hold)
  remaining=(remaining-dt).coerceAtLeast(0f)
  if(shield<=0||remaining<=0)result="عملیات متوقف شد"
  else if(ready()&&dist(x,z,0f,-97f)<8f){score+=remaining.toInt()*2+shield.toInt();result=if(level==3)"عملیات کامل شد" else "مرحله موفق"}
 }
 override fun onDrawFrame(gl:GL10?){
  val now=System.nanoTime();val dt=if(last==0L)0f else ((now-last)/1e9).toFloat().coerceIn(0f,.05f);last=now;step(dt)
  glClearColor(if(level>=2).06f else .37f,if(level>=2).12f else .49f,if(level>=2).22f else .60f,1f);glClear(GL_COLOR_BUFFER_BIT or GL_DEPTH_BUFFER_BIT);glUseProgram(program)
  val cx=if(menu)36f else x;val cz=if(menu)18f else z;Matrix.setLookAtM(view,0,cx+if(menu)20f else 0f,if(menu)35f else 25f,cz+32f,cx,0f,cz-5f,0f,1f,0f);Matrix.multiplyMM(vp,0,projection,0,view,0)
  draw(terrain,0f,-.6f,0f,0f,232f,.6f,232f);draw(street,0f,0f,0f,0f,18f,.03f,220f);draw(street,0f,0f,0f,0f,220f,.03f,18f)
  for((name,px,pz)in places)draw(cache[name]?:cube,px,.05f,pz,0f,20f,20f,20f)
  for(o in orbs)if(!o.done)draw(energyOrb,o.x,.3f,o.z,(now/1e7%360).toFloat(),2f,2f,2f)
  for(o in hazards)if(!o.done)draw(hazardOrb,o.x,.7f,o.z,(now/1e7%360).toFloat(),1.8f,1.8f,1.8f)
  if(sectors[level].hold>0)draw(energyOrb,48f,.04f,47f,0f,12f,.07f,12f)
  if(ready())draw(exitOrb,0f,.04f,-97f,0f,13f,.1f,13f)
  draw(cache["rover"]?:cube,x,.04f,z,heading,6f,6f,6f)
 }
 private fun draw(art:GlbArt.Art,x:Float,y:Float,z:Float,yaw:Float,sx:Float,sy:Float,sz:Float){
  Matrix.setIdentityM(model,0);Matrix.translateM(model,0,x,y,z);Matrix.rotateM(model,0,yaw,0f,1f,0f);Matrix.scaleM(model,0,sx,sy,sz);Matrix.multiplyMM(mvp,0,vp,0,model,0);glUniformMatrix4fv(uMvp,1,false,mvp,0)
  art.vertices.position(0);glVertexAttribPointer(aPos,3,GL_FLOAT,false,24,art.vertices);art.vertices.position(3);glVertexAttribPointer(aCol,3,GL_FLOAT,false,24,art.vertices);glEnableVertexAttribArray(aPos);glEnableVertexAttribArray(aCol);glDrawArrays(GL_TRIANGLES,0,art.vertexCount)
 }
 fun next(){if(result=="مرحله موفق"){reset(level+1)}else{score=0;reset(0)};menu=false}
}

internal class PrismHud(ctx:Activity,private val game:PrismRenderer,private val surface:GLSurfaceView):View(ctx){
 private val p=Paint(3);private var moveId=-1;private var centerX=0f;private var centerY=0f;init{isFocusable=true}
 private fun rect(c:Canvas,l:Float,t:Float,r:Float,b:Float,color:Int){p.color=color;c.drawRoundRect(l,t,r,b,15f,15f,p)}
 private fun text(c:Canvas,s:String,x:Float,y:Float,size:Float,color:Int=Color.WHITE){p.color=color;p.textSize=size;p.typeface=Typeface.create("sans-serif-medium",Typeface.BOLD);c.drawText(s,x,y,p)}
 override fun onDraw(c:Canvas){super.onDraw(c);val w=width.toFloat();val h=height.toFloat();val k=(h/420f).coerceAtLeast(.65f)
  if(game.menu||game.result.isNotEmpty()||game.paused){rect(c,0f,0f,w,h,0xBF071723.toInt());text(c,"ATLASFORGE / OPERATION PRISM",w*.12f,h*.24f,23*k,0xFF4DE9DC.toInt());text(c,if(game.menu)"بازی آرکید بومی" else if(game.paused)"توقف" else game.result,w*.12f,h*.4f,34*k);text(c,if(game.menu)game.stateText else "امتیاز: ${game.score}",w*.12f,h*.49f,18*k);rect(c,w*.12f,h*.58f,w*.46f,h*.74f,0xFF257D87.toInt());text(c,if(game.menu)"شروع بازی" else if(game.paused)"ادامه" else "ادامه عملیات",w*.15f,h*.68f,24*k);text(c,"مدل‌های هنری AtlasForge · بدون WebView",w*.12f,h*.87f,13*k);postInvalidateDelayed(45);return}
  rect(c,12f,12f,w*.42f,94*k,0xCF091C2C.toInt());text(c,"ATLASFORGE · ${sectors[game.level].name}",22f,34*k,17*k,0xFF4DE9DC.toInt());text(c,"هسته‌ ${game.collected}/${sectors[game.level].cores}   امتیاز ${game.score}   ${game.remaining.toInt()} s",22f,60*k,14*k)
  rect(c,w*.7f,10f,w-12f,81*k,0xCF091C2C.toInt());text(c,"SHIELD ${game.shield.toInt()}%",w*.72f,31*k,14*k);rect(c,w*.72f,43*k,w*.72f+(w*.25f)*(game.shield/100),51*k,0xFF4DE9DC.toInt());text(c,"ENERGY ${game.energy.toInt()}%",w*.72f,71*k,13*k)
  p.color=0x90314560.toInt();c.drawCircle(w*.14f,h*.76f,54*k,p);p.color=0xB34DE9DC.toInt();c.drawCircle(w*.14f+game.dx*35*k,h*.76f+game.dz*35*k,19*k,p)
  rect(c,w*.80f,h*.65f,w*.96f,h*.87f,0xBB317C86.toInt());text(c,"PULSE",w*.825f,h*.77f,18*k);rect(c,w*.49f,10f,w*.64f,44*k,0xC425425C.toInt());text(c,"PAUSE",w*.51f,32*k,13*k);postInvalidateDelayed(33)
 }
 override fun onTouchEvent(e:MotionEvent):Boolean{val i=e.actionIndex;val x=e.getX(i);val y=e.getY(i);val w=width.toFloat();val h=height.toFloat()
  when(e.actionMasked){
   MotionEvent.ACTION_DOWN,MotionEvent.ACTION_POINTER_DOWN->{
    if(game.menu||game.result.isNotEmpty()||game.paused){if(y>h*.53f){surface.queueEvent{if(game.paused)game.paused=false else if(game.menu){game.menu=false;game.reset(0)}else game.next()}};return true}
    if(y<h*.15f&&x>w*.45f&&x<w*.68f){game.paused=true;return true}
    if(x>w*.74f&&y>h*.46f){game.pulseRequested=true;return true}
    if(x<w*.5f&&y>h*.36f&&moveId==-1){moveId=e.getPointerId(i);centerX=x;centerY=y}
   }
   MotionEvent.ACTION_MOVE->{val j=e.findPointerIndex(moveId);if(j>=0){game.dx=((e.getX(j)-centerX)/60f).coerceIn(-1f,1f);game.dz=((e.getY(j)-centerY)/60f).coerceIn(-1f,1f)}}
   MotionEvent.ACTION_UP,MotionEvent.ACTION_POINTER_UP,MotionEvent.ACTION_CANCEL->{if(e.getPointerId(i)==moveId||e.actionMasked==MotionEvent.ACTION_CANCEL){moveId=-1;game.dx=0f;game.dz=0f}}
  };return true}
}

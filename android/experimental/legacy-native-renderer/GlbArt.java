package com.atlasforge.prism;
import android.content.res.AssetManager;
import android.opengl.Matrix;
import org.json.*;
import java.io.*;
import java.nio.*;
import java.util.*;
/** Native visual-art mesh reader, not a mechanical model importer. Colored triangles only. */
public final class GlbArt {
 public static final class Art {
  public final FloatBuffer vertices;public final int vertexCount;
  public Art(float[] a){vertexCount=a.length/6;vertices=ByteBuffer.allocateDirect(a.length*4).order(ByteOrder.nativeOrder()).asFloatBuffer();vertices.put(a).position(0);}
 }
 private JSONObject root;private ByteBuffer bin;private final ArrayList<Float> out=new ArrayList<>();
 public static Art read(AssetManager assets,String name) throws Exception{
  try(InputStream in=assets.open(name);ByteArrayOutputStream b=new ByteArrayOutputStream()){byte[] buf=new byte[16384];for(int n;(n=in.read(buf))!=-1;)b.write(buf,0,n);return new GlbArt().decode(b.toByteArray());}
 }
 private Art decode(byte[] b)throws Exception{
  ByteBuffer h=ByteBuffer.wrap(b).order(ByteOrder.LITTLE_ENDIAN);if(h.getInt()!=0x46546c67||h.getInt()!=2||h.getInt()!=b.length)throw new IOException("Bad GLB");
  int length=h.getInt();if(h.getInt()!=0x4e4f534a)throw new IOException("JSON required");byte[] js=new byte[length];h.get(js);root=new JSONObject(new String(js,java.nio.charset.StandardCharsets.UTF_8).trim());
  int bl=h.getInt();if(h.getInt()!=0x004e4942||bl>h.remaining())throw new IOException("BIN required");bin=h.slice().order(ByteOrder.LITTLE_ENDIAN);
  JSONArray nodes=root.optJSONArray("nodes");if(nodes==null)throw new IOException("Empty art");JSONArray scenes=root.getJSONArray("scenes"),ids=scenes.getJSONObject(root.optInt("scene",0)).getJSONArray("nodes");float[] identity=new float[16];Matrix.setIdentityM(identity,0);
  for(int i=0;i<ids.length();i++)node(ids.getInt(i),identity,0);
  if(out.isEmpty())throw new IOException("No triangles");
  float[] low={Float.MAX_VALUE,Float.MAX_VALUE,Float.MAX_VALUE},high={-Float.MAX_VALUE,-Float.MAX_VALUE,-Float.MAX_VALUE};for(int i=0;i<out.size();i+=6)for(int a=0;a<3;a++){float v=out.get(i+a);low[a]=Math.min(low[a],v);high[a]=Math.max(high[a],v);}
  float size=Math.max(high[0]-low[0],Math.max(high[1]-low[1],high[2]-low[2]));if(size<=0)size=1;float[] vals=new float[out.size()];for(int i=0;i<vals.length;i++){int a=i%6;float v=out.get(i);vals[i]=a==0?(v-(high[0]+low[0])/2)/size:a==1?(v-low[1])/size:a==2?(v-(high[2]+low[2])/2)/size:v;}return new Art(vals);
 }
 private float[] vec(JSONObject ob,String key,float[] defaults){JSONArray a=ob.optJSONArray(key);if(a==null)return defaults;float[] out=new float[defaults.length];for(int i=0;i<out.length;i++)out[i]=(float)a.optDouble(i,defaults[i]);return out;}
 private void node(int id,float[] parent,int depth)throws Exception{
  if(depth>64)throw new IOException("node depth");JSONObject ob=root.getJSONArray("nodes").getJSONObject(id);float[] local=new float[16];Matrix.setIdentityM(local,0);JSONArray mat=ob.optJSONArray("matrix");
  if(mat!=null){for(int i=0;i<16;i++)local[i]=(float)mat.getDouble(i);}else{float[] t=vec(ob,"translation",new float[]{0,0,0}),q=vec(ob,"rotation",new float[]{0,0,0,1}),s=vec(ob,"scale",new float[]{1,1,1});Matrix.translateM(local,0,t[0],t[1],t[2]);float w=Math.max(-1,Math.min(1,q[3])),angle=(float)Math.toDegrees(2*Math.acos(w));float len=(float)Math.sqrt(q[0]*q[0]+q[1]*q[1]+q[2]*q[2]);if(len>1e-6)Matrix.rotateM(local,0,angle,q[0]/len,q[1]/len,q[2]/len);Matrix.scaleM(local,0,s[0],s[1],s[2]);}
  float[] world=new float[16];Matrix.multiplyMM(world,0,parent,0,local,0);
  if(ob.has("mesh")){JSONArray ps=root.getJSONArray("meshes").getJSONObject(ob.getInt("mesh")).getJSONArray("primitives");for(int i=0;i<ps.length();i++)primitive(ps.getJSONObject(i),world);}
  JSONArray children=ob.optJSONArray("children");if(children!=null)for(int i=0;i<children.length();i++)node(children.getInt(i),world,depth+1);
 }
 private JSONObject accessor(int id)throws Exception{return root.getJSONArray("accessors").getJSONObject(id);}
 private JSONObject view(JSONObject a)throws Exception{return root.getJSONArray("bufferViews").getJSONObject(a.getInt("bufferView"));}
 private int offset(JSONObject a,JSONObject v){return a.optInt("byteOffset")+v.optInt("byteOffset");}
 private float[] point(JSONObject a,JSONObject v,int i,float[] world)throws Exception{
  if(a.getInt("componentType")!=5126)throw new IOException("Float positions only");int at=offset(a,v)+i*v.optInt("byteStride",12);float[] p={bin.getFloat(at),bin.getFloat(at+4),bin.getFloat(at+8),1},r=new float[4];Matrix.multiplyMV(r,0,world,0,p,0);return r;
 }
 private int index(JSONObject a,JSONObject v,int i)throws Exception{int t=a.getInt("componentType"),n=t==5125?4:t==5123?2:1,p=offset(a,v)+i*v.optInt("byteStride",n);if(t==5125)return bin.getInt(p);if(t==5123)return bin.getShort(p)&65535;if(t==5121)return bin.get(p)&255;throw new IOException("Index type");}
 private void primitive(JSONObject p,float[] world)throws Exception{
  if(p.optInt("mode",4)!=4)return;JSONObject a=accessor(p.getJSONObject("attributes").getInt("POSITION")),av=view(a);JSONObject ix=p.has("indices")?accessor(p.getInt("indices")):null,iv=ix==null?null:view(ix);int count=ix==null?a.getInt("count"):ix.getInt("count");float[] color={.45f,.57f,.62f,1};if(p.has("material")){JSONObject m=root.getJSONArray("materials").getJSONObject(p.getInt("material")).optJSONObject("pbrMetallicRoughness");if(m!=null)color=vec(m,"baseColorFactor",color);}
  if(count>3000000)throw new IOException("Mesh exceeds display budget");for(int i=0;i+2<count;i+=3){float[][] v=new float[3][];for(int j=0;j<3;j++)v[j]=point(a,av,ix==null?i+j:index(ix,iv,i+j),world);float ux=v[1][0]-v[0][0],uy=v[1][1]-v[0][1],uz=v[1][2]-v[0][2],vx=v[2][0]-v[0][0],vy=v[2][1]-v[0][1],vz=v[2][2]-v[0][2];float nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,n=(float)Math.sqrt(nx*nx+ny*ny+nz*nz);float light=n>0?.55f+.45f*Math.max(0,(nx*.3f+ny*.85f+nz*.3f)/n):.7f;
   for(float[] pt:v){for(int j=0;j<3;j++)out.add(pt[j]);for(int j=0;j<3;j++)out.add(Math.min(1f,Math.max(.03f,(float)Math.sqrt(Math.max(.003f,color[j])))*light));}
  }
 }
}

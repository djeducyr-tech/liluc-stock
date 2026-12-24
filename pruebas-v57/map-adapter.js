/* DaMi V56 experimental map adapter. No routing or location uploads by this adapter. */
window.DamiMap56 = class {
 constructor(container, geometry, style) {
  if (!window.maplibregl || !Array.isArray(geometry) || geometry.length < 2 || !style) throw new Error('Cartografía no configurada');
  this.map = new maplibregl.Map({container,style,center:geometry[0],zoom:16,pitch:45,attributionControl:true});
  this.geometry=geometry;
  this.map.on('load',()=>{
   this.map.addSource('dami-route',{type:'geojson',data:{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:this.geometry}}});
   this.map.addLayer({id:'dami-route-outline',type:'line',source:'dami-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#ffffff','line-width':10}});
   this.map.addLayer({id:'dami-route-line',type:'line',source:'dami-route',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#287af5','line-width':6}});
  });
  const el=document.createElement('div');el.textContent='▲';el.style.cssText='font-size:30px;color:#1675ed;text-shadow:0 0 3px white;line-height:1';
  this.marker=new maplibregl.Marker({element:el,rotationAlignment:'map'}).setLngLat(geometry[0]).addTo(this.map);
 }
 update(position,follow=true){
  const c=position.coords;if(!Number.isFinite(c.longitude)||!Number.isFinite(c.latitude))return;
  const point=[c.longitude,c.latitude];this.marker.setLngLat(point);
  const heading=Number.isFinite(c.heading)&&c.speed>0.8?c.heading:null;
  if(heading!==null)this.marker.setRotation(heading);
  if(follow)this.map.easeTo({center:point,zoom:17,pitch:45,...(heading===null?{}:{bearing:heading}),padding:{top:0,bottom:0,left:0,right:0},offset:[0,80],duration:450});
 }
 setRoute(geometry){this.geometry=geometry;this.map.getSource('dami-route')?.setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:geometry}});}
 destroy(){this.marker.remove();this.map.remove();}
};

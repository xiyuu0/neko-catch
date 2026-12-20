import * as T from 'three'
import { prizes } from './prizes.js'
import { shelf } from './plush.js'

// One small transparent studio sheet instead of building every toy on boot.
// Keep the printed photograph visible until that shelf's GLB has arrived.
export async function gallery(invalidate) {
  const atlas=await new T.ImageLoader().loadAsync('./art/toys.webp')
  const size=atlas.width/5
  const portraits=prizes.map((_,i)=>{
    const tile=document.createElement('canvas')
    tile.width=tile.height=size
    tile.getContext('2d').drawImage(atlas,(i%5)*size,Math.floor(i/5)*size,size,size,0,0,size,size)
    return tile
  })
  const thumbs=portraits.map(tile=>{
    const thumb=document.createElement('canvas')
    thumb.width=thumb.height=112
    thumb.getContext('2d').drawImage(tile,0,0,112,112)
    return thumb.toDataURL('image/webp',.9)
  })
  const photos=[]
  function photo(i){
    if(!photos[i]){
      const map=new T.CanvasTexture(portraits[i])
      map.colorSpace=T.SRGBColorSpace
      const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
      sprite.scale.set(1.15,1.15,1)
      sprite.position.y=.5
      photos[i]=sprite
    }
    return photos[i]
  }
  const waiting=new WeakMap()
  function mount(parent,i,redraw=invalidate) {
    if(parent.userData.prize===i && parent.children.length)return
    parent.userData.prize=i
    const token={}
    waiting.set(parent,token)
    parent.clear().add(photo(i).clone())
    shelf(i).then(model=>{
      if(waiting.get(parent)!==token)return
      model.traverse(node=>{if(node.isMesh)node.castShadow=true})
      parent.clear().add(model)
      redraw?.()
    })
  }
  return {mount,portraits,thumbs,photo}
}

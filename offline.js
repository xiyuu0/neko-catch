const revision = "f3377246909b7b23a53aed92d79082ca27d6a112c407398bcbf5f188859a7f2b"
const resources = {"/":"sha256-V0L3f4qyEZf4dfzdK0rVfDCgUYG20DC2sNfrkeWXMUs=","/app.webmanifest":"sha256-H/87v0fzdT5V4bfaU/CfLZeCU62LHRhVQImomHU5DPk=","/icon.svg":"sha256-ZWef3SK7sV0UK7Fy/kgiYjAFfIa2JbYz/fuCd3vtBs4=","/logo.svg":"sha256-x3AUFm0q8SVgKTprgzO85WwDEagBTJO70tjaKQBKtis=","/style.css":"sha256-QaePhXikQh2sT1Gs1HT2ihDQHcJA7pdeDBi/ygvYHi0=","/hall.css":"sha256-N10fIoFWiwCdy2L2AKvSAU5waEZRw/AVPDGvGfQWTF8=","/studio.css":"sha256-vzvFbdXw1QqQf7uwc8phYyY9qZZvskTVPU/OCwrauCE=","/arcade.css":"sha256-Olfx9k+Th0ONb3XRBD2vGfteWzeQ0a1UfNgCRCOv+Bo=","/libs/three.module.min.js":"sha256-4rXua8zTj9bYokKFRrg8XyQm2EsVLvgr6AVVVuO0DrY=","/libs/three.core.min.js":"sha256-YboN8AWwWZE2HQQNj/Zw4arf0M567r0f2wcllXqJV94=","/libs/loaders/GLTFLoader.js":"sha256-Z6xVUf2vpuNJvYDI+OXjnBNtay+xrWR9uauyHchvnko=","/libs/geometries/RoundedBoxGeometry.js":"sha256-wbfJvSzd/y4/Ogcj9hij02SkdFDj0ldx0h+u2IQQvsg=","/libs/utils/BufferGeometryUtils.js":"sha256-/afpRrjgtas5t3kgZYnnoQeaIusk77idciPgP9+x91E=","/libs/rapier.js":"sha256-vOLHYrRAEB6/jL/wOKcf4YhEiL7NClO5p8Cn49rxOis=","/art/arcade.jpg":"sha256-IAXOHdQ/ldST4NJvKhSWyJjC1JTTmWqXuhcXv2ga5r8=","/art/store.jpg":"sha256-z4mIr5gkzrzO2igU9wm01Yvdg13i9pEbw2V7u/DR0+k=","/art/store-tall.jpg":"sha256-wMcMeAPJNdKXHSOqphpwI1w7kaAesvGrjSEa6dLxm6U=","/art/toys.webp":"sha256-loxFNO0PHdVOw30+iAxPolejDoG6E8YKw4oQUh0u/n4=","/models/carriage.glb":"sha256-FhvUa3Sn+Osx+indc7QNeT0hvyBz2ioxl9lgCEvesc8=","/models/shark-shelf.glb":"sha256-8r82MkgLVEv1806w9pVUF9Hf5d+aer84l/ydnNNG/H0=","/models/shark-detail.glb":"sha256-0DoAnALdeWTxzSQ46H8D3hEnkUk65qSyQqOP7z/HdHM=","/models/duck-shelf.glb":"sha256-B3RoL5F/PomuGYadR5Ydyw2vV9YlKXIN6IK+3vTP3Do=","/models/duck-detail.glb":"sha256-AdBEbgqvrWq/fdeZzRX5iaRU+Sx7RoqraLv1ilTZ2yc=","/models/bear-shelf.glb":"sha256-/wmVEfVGE4cKQ0C7VsaTepyOVF5lZkg78A1CqrwlWZ8=","/models/bear-detail.glb":"sha256-YSUMsvlQ5UhcZnM0Xo8QkWRBS+F4hEYWtAmC2zHkfDo=","/models/bunny-shelf.glb":"sha256-l77/PgStNIGL6YCKSbgIsC9pyZGlCgolB7lM9eQL96k=","/models/bunny-detail.glb":"sha256-VX2ch89VfUdAEJXg2u4pxTw6DzfOgT2XNPjOo0YWgsE=","/models/panda-shelf.glb":"sha256-KvJ+luJ23gm+OD7Ort6pTXl/5QB7K1ZL91YL/hA4Ywo=","/models/panda-detail.glb":"sha256-TiNkHQ3xlDkDACr9my47d/NYb3tDag9bUnZJQVfWJd8=","/models/ebi-shelf.glb":"sha256-kD1sg3DeSFHz2VNIhsUN00tdGg7JWf4vip9hU8dr4S4=","/models/ebi-detail.glb":"sha256-v6Vn1dPec36LdTujY9L+/79/08TrzsMhPYZUkGWDbfs=","/models/sushi-shelf.glb":"sha256-fNtE8QfojZ4LAH+4/xnquW46bbmEsTXSM1FoIaZWU7c=","/models/sushi-detail.glb":"sha256-NLNJotZD+TiwcZJG681rW923N/OLPhTVu9NEt7Qcw/k=","/models/dango-shelf.glb":"sha256-Pvg2zlO0ZdXiimZk05mHyBZDmx+sfHVFwbbbnNXdWpY=","/models/dango-detail.glb":"sha256-lRCUITS88lcGN9SdHLl0Z1c3l/mxbRjmDaRqP+OcU8c=","/models/matcha-shelf.glb":"sha256-EKJA9aHs4Rej2MAMOOIAjPP+8521W4UTWxtOz8b953g=","/models/matcha-detail.glb":"sha256-Ts0lVRqaeEYy7B7RLf/heWnz7iP58QTiES8YxqNFcXo=","/models/taiyaki-shelf.glb":"sha256-zr4eHELJRrXRTNcveUP+Ji8YN3vs5pnyRSPNoNLRvbo=","/models/taiyaki-detail.glb":"sha256-2zaVJ3uM/she1ve16N9iy+F2VPYXCKw05Ni+koleohc=","/models/croissant-shelf.glb":"sha256-nmq+1YI42LoIG1TocEgozviInbDnElixPe4KmLhDqOo=","/models/croissant-detail.glb":"sha256-9v4DFhCTbJZOlP9yPY/CRd0oPI1G2wJS6b+Q1eZ94bE=","/models/toast-shelf.glb":"sha256-g/aEI9JKw0dYli60ewhUxMorz7VcM9cn+aInTpQGZ5o=","/models/toast-detail.glb":"sha256-Obb798bjgscAqmGToW7XP0qRxW+uyypM4IsA3WwXvqc=","/models/melon-shelf.glb":"sha256-FbbOcCNovD2paHG437dj6sS3tDjeczkwAwxkwDnch4M=","/models/melon-detail.glb":"sha256-Yyrijet2HwkUO+d56Q0iYp9hXdtuxwPADI7xqQETuM4=","/models/latte-shelf.glb":"sha256-dVwT4ofea9QEALPhJ8/esATdrSp2vnBcJrSCONytk3k=","/models/latte-detail.glb":"sha256-mI/j9IAgx6056zSslOwIChm62vGUJPgOV25zzHSTDrc=","/models/shortcake-shelf.glb":"sha256-xfaw82yazGnGRfjxCSMvi8t/9crx9q1ieW55lv15tWA=","/models/shortcake-detail.glb":"sha256-O9STt7nmNY076a7ypDvzZmQmUIVVrQTIpErSLEEchL0=","/models/yukata-shelf.glb":"sha256-+occ6qhAt9CuNo8SgqdH0/04cXAZ4T6olfIeAQzNR8o=","/models/yukata-detail.glb":"sha256-jYnwfDVaESn0Omt9IIbkGyaL7a7L+GzLSlPMc56wVXo=","/models/miko-shelf.glb":"sha256-OvD9CAIc2wSN6FmB98hxBPXUrK9PtnrUVito4jWno5E=","/models/miko-detail.glb":"sha256-wOXq5p8sUtNKGLAH6VBHfSdP85+ct/e+QUIXeKoMEfM=","/models/ninja-shelf.glb":"sha256-em/2TFhcbPRhJBJ8drTM+F6T/Pk3+R3VH3MoZ0UavxI=","/models/ninja-detail.glb":"sha256-qbWo0vETul1eolfT4qTkJoXwisjDp8THiC0CGOoUadI=","/models/maneki-shelf.glb":"sha256-EeXeU1fVxBDkkpqKyq6w4gX31cVGpPhbiQCHDIVi8Vw=","/models/maneki-detail.glb":"sha256-jTKhjkBfde7yX0/Hmgmx+ra1p98KFfcLxhWRUZNHSlQ=","/models/kitsune-shelf.glb":"sha256-2YDE59vkKSoqeYf4sAckE12PmUvxLoMxihEnHKeA1HI=","/models/kitsune-detail.glb":"sha256-wvwUge8nKOlYZfxozpSfx0At3feIvy3lG9fUSpAb0FI=","/models/lop-shelf.glb":"sha256-h0HBMH9bzNdmfN5QXRtigDj4VzI/Eb8m+W6D2qiy1SE=","/models/lop-detail.glb":"sha256-NDksy24ZUgbcwTj3775kTC3RNVzsgDYLbjovr0sPNDI=","/models/otter-shelf.glb":"sha256-Mc0eDuRrhVCabsO7qtFLLzkNZwX9AxYglgrgIzzQMNs=","/models/otter-detail.glb":"sha256-oaAifoh4hqWN1Dlb5ROdgYKcP8SRm5+SFbsRK1eCDM4=","/models/shiba-shelf.glb":"sha256-vE8RNiJyqfgoYhrbdoglbxlMhEIiZX1AvClJcRCQif8=","/models/shiba-detail.glb":"sha256-VJTV2rxfvybTGfsMvMEeyY7cQdw0FXTpVZiBmUPsUz8=","/models/capy-shelf.glb":"sha256-tGvHZA9RAFZGt7r4zolpTHZAtya3if7Or+UDEw3DQ8A=","/models/capy-detail.glb":"sha256-XieJJBTkgBasl12M+FlZwcPYwz8VrCplsX5kvGi+gB8=","/models/penguin-shelf.glb":"sha256-tmh8kTXuNsBlaMVIVuORDHockWGWUzSGfWQRwfweGaY=","/models/penguin-detail.glb":"sha256-Q8GgCo07EKCWnXH0ot/RCUQALWyvJAZvO5925GMgbCU=","/src/main.js":"sha256-N71IsYK2XsFTaaCm9KsZo+4GVY6WmxXTZyG77CbPn0M=","/src/game.js":"sha256-4G56Mz/iow823QQ23imEuJYFPherQJ0DX4cHN4EI5pI=","/src/bridges.js":"sha256-9D3N8NvWpEyDolhdpyps8Zt48TkPJZ4ehciLohvUgAM=","/src/drive.js":"sha256-m0NtwA619cexcUCIJF2lsdMr5024dYtqCFmK3OULA1w=","/src/hoist.js":"sha256-TFnFpsTD60aDb/FYeR7EIM7q6YEVS83J/Wjsin1/qp4=","/src/boxes.js":"sha256-ZmrDVIH11tFQK4iVFKYR+qZm6dFfJazGUVF3c4cE31E=","/src/contact.js":"sha256-j/E2CHLsnitJgDf2hU5XLaQoN0nUIWBIq3OcbUgut5E=","/src/pad.js":"sha256-JlpKtBM0QQ1AB2+Hw4/gkO88ia5iiPv3KqxdC7dXc1k=","/src/compliance.js":"sha256-xWoqaIckoD/0H3xqsMV4jOYUnQrPlDnRYbQH7vUBt84=","/src/scene.js":"sha256-b5xQRkeEc3cVawle6u1rCL5pSGv8VdJG3u28Xww195Y=","/src/gallery.js":"sha256-L4YIJUTGyRW2iId+RN+2MRhV0llDDYxlYPzvguLqaig=","/src/prizes.js":"sha256-jDSBT0qh7nD4DzCwxOhlbEZkspatrdQhIWMQWqm9Phg=","/src/plush.js":"sha256-xieyzkWByp8ldiGmkRIvBYul1fdC1qcBLIxjqmLQI7A=","/src/kittens.js":"sha256-caHRnKaREqxNPJwb+66ez5WfQOviK+HjfR+NzaW5H+Q=","/src/cuddle-props.js":"sha256-sJuiu3HOQG5NuzKSUyMr+7r65q3SuA7i7D2MqTJW+jY=","/src/cuddle-cape.js":"sha256-F90E/ZKpvyIpYRhfwtxaCCQY8gF9EZ+8Il7TOqD1090=","/src/wardrobe.js":"sha256-dQlZkN2E4a6emX1aMch+q49Sc2cQ3AGWBHxbZfbV9tQ=","/src/friends.js":"sha256-uqj+cPNROQOXcvaU2+HHwkzLcaijEMvpvehud578nzs=","/src/shop.js":"sha256-sJOaOe6O76AOZz1VSbZ/LufXBlh5qakTsNtfZx90Zh0=","/src/room-photo.js":"sha256-VykzI38VcSBUbOl4bdG3pzk0scuUT0oyE8FOh6WNEAk=","/src/art.js":"sha256-7u5xwfF/eVCHriymCf7YFuw9Ywx20LIg/Ooq4rURBZI=","/src/festival.js":"sha256-1RmLiQg2Jcn9NmtBySk7L/kBuV1z9AZ0cfE4laqcrmE=","/src/sakura.js":"sha256-3WohHych/pB+BfR1vG0c7npdQf02Qsl3wL9E5ODZ0Sc=","/src/grounding.js":"sha256-Lqoyi/jN0XR7zLxLYkCa6AcmBuBaSL17GbtRW3tFRqQ=","/src/direction.js":"sha256-NPqDEr6uKtT2ngTrN2xst4vPPtYp3bl6pgtkyucVTTs=","/src/lens.js":"sha256-vFPPhMm+xhCCx1CbISqOaSaMVyhyBRcyPh3cDqNdE0c=","/src/carton-art.js":"sha256-5NwItPaOWDblJq2P1tbks/JmitUEtF1IobuVH8Eo7u4=","/src/models.js":"sha256-Igw1ysgaz/t3qQmDmysVzqsha2R9U9AWj8Zbl4fAwcI=","/src/sole.js":"sha256-EnWhHoCJRCRJSthti9f+y9S7RA9GOYiBnGWSTzRXSFs=","/src/linkage.js":"sha256-ywLwKDYe7VD8lRwkMNBzy6H5BAHciRYhzMfXb0l0tlM=","/src/hardware.js":"sha256-qeopT+2r9MXDpQNXmAHJpp6aekFM2t/OSr1gGgXJeq4=","/src/steel.js":"sha256-QB2q9iq29ZwPyGbhNh/0PEIE4hATv4Y0+d6CWpcZd/E=","/src/season.js":"sha256-sxZrLA0Br3r1X1v3Vbrcf6GPndDLH7zMF/6Yy/m8uKQ=","/src/finale.js":"sha256-dL3vSSW74Z0qbwdLflw4ohxAXgN8DQcLo6ntq7drDYs=","/src/atmosphere.js":"sha256-gkVYNqfl6Oe0PmB0Jm0MGYYhHzYddPSnCPUzMEnq9ME=","/src/responsiveness.js":"sha256-d+5vZxnaBs1byloyUcmYreuRTnQ7VeIeA/bRfINQRwk=","/src/garden.js":"sha256-6OTZWJuALTEA1aUaeu3qNtHpx6M9/06xHo9l415MXZ8=","/src/orchard.js":"sha256-l+TZuA2gv4oLIPtHXQsWA2CZavldrNyrfkptuPraMnM=","/src/sanctuary.js":"sha256-SI5I4JTtO0Vf8ZSK7Xe9pDrD+aXjENMwIcuV7dV7wbk=","/src/yatai.js":"sha256-9G2ByPqbCGVivW2KNhB18y/AxEzXgUhnd38vflecIQs=","/src/river.js":"sha256-0VG2qcTpnWeFYuT+QAAR88ynNYoMdSY2moDKAqKmrYg=","/src/district.js":"sha256-u0Uo/ixGUU63lZAupZdCODQsJnMk1ZBKm4RjUAx/G0s=","/src/bells.js":"sha256-ec/4wbNXng079+LdP+V5/mMHQ3ZDi4hHWSSQMV+vppI=","/src/skiff.js":"sha256-3+YIhXR4O19hX/vE/6qAK+sb7p0Li+X1QDZ05miYX/4=","/src/themes.js":"sha256-SJWgSctYK+wUKmI2H7rHbaZWxAJYBy8lmyh+HR/elG8=","/src/sound.js":"sha256-MrZ+HxLZ84LPC/v8ZEcWVx0ik2gXTmi1hh43UxcHxmg=","/src/acoustics.js":"sha256-ucCnAZyAoaMSC/xrznCysqIhSY0fEYK5fynH/MsXp34=","/src/music.js":"sha256-ZQGV9Lqvnn7Azf7H8ignAA5F0fZ18ZZ7EP4Yv6xN4cw=","/src/announcements.js":"sha256-8c84Tg6nUsGAGQYEewSyt2G6I94ckpJ9KgNZHbof90A=","/src/display.js":"sha256-GG9vdhVcDWfNCnWmWEQa5F1kBiZn+L8MpN6na69FP7I=","/src/unboxing.js":"sha256-o0cR+sGM5LrzX3pEFmEZBKbbDBAYU9VmCmcNii7TYc8=","/src/plinth.js":"sha256-lghZZAlLf/W+PB0g11q01FHQSqXdlOP9W7HvC0rt034=","/src/session.js":"sha256-lcTryzH0+Izx6dJUAE1xZJJfqmFFqPAfwohJdCuekIU=","/src/replay.js":"sha256-SDkKq+IoYmK+COcP9bw5xQiT8URAEzyJdfrmst+kjQo=","/src/moments.js":"sha256-TN6K0NADz+yKQyo8R4QYW9vWQm10xM+AuS6jpsLw5nA=","/src/practice.js":"sha256-4yPsBrdU94J9261yELO6I4p8EotSqC2pDsrw8H0wBAc=","/src/practice-ui.js":"sha256-KArxQUNjfEheSojO1OOlivcSDwEAk74nDhmaqv2juwQ=","/src/guide.js":"sha256-Jp31zYweZwIATCdjUlL3lJ0hDrmMSGE2cTJGOI/Xozg=","/src/lesson.js":"sha256-Mx6sctB67tNw+fdha73RK1o5Y4haKES74awQZ5EOl1w=","/src/language.js":"sha256-i2OCTCRVNes0ozKlt5zCH6SqNLMIGOwhBfa/lo1h+rg=","/src/cinema.js":"sha256-umOjR5LVXQO5jhA0Jwi3uAmhMRwBVLbUSZlJw4zRTHk=","/src/delivery.js":"sha256-2lox7JmCWd+dRPK7OdaeFGFMk1V8MXnsWeDaGEnll/8=","/src/settings.js":"sha256-rBnIzQolbHjd9quoW2Ow+UeMFEcFJk9E6A5gTnkztE0=","/src/offline-ui.js":"sha256-vK3xAr1P0LmbViWviiFbQFtYkUxwEeG4iq4RuqSqQts=","/src/orbit.js":"sha256-HQeqfoU6zJutaeKa5OE1/7CwFffxMbBPWsx9WhkTK6k=","/src/hall.js":"sha256-JaelNFQuxYg/GcCu3zAsAV9y3W1sHAhMuQoqFOOdKFA=","/src/aisle.js":"sha256-5Bh6YbaWGCPczBbnrfLH2HwnJvSdyRZPPWPLfXijIG0=","/src/cabinet-trim.js":"sha256-gtxlw+wa/P18o4/3gMrCtUAXr390/G7zgpwEaUpdmYY=","/src/showroom.js":"sha256-NmCpgKHrcH8nXyU5rhXCuVMNYp26fFH2hCD31vgEcDY=","/src/walk.js":"sha256-cFdeduqY0ryFvyRZsUHj0UZu1hGSGJEeIPgUL+Vl9dc=","/src/promenade.js":"sha256-ipf7TCm9cQUnKYUEhnWnLvBRmPE2eaS/DSAQSGdU6cU=","/src/arcade-layout.js":"sha256-P4AHtvwwiswg41+vjkpOjEXIGxy8+z+MXT279nsgFHY=","/src/promenade-kit.js":"sha256-F9//2xI7hayIenKyYuC9VRInTtxx0RtdLkaKCyFzRKQ=","/src/prize-corner.js":"sha256-gyNarUrPP75nW9L7mrAI5ijll1AupcqlWsMMX8dzE9Q=","/src/arcade-cast.js":"sha256-mtuXL+A6K+ODfNV9bIEBUQuYrJy3QIzfwkcF06Q0aO0=","/src/night-market.js":"sha256-TZKQ1npLtEvhqrK4Zad3AjpcbX5ydyCfNazA/EaxBz0=","/src/service.js":"sha256-jDW4imDBxyTkGaaW+x0YFeHFjcJtHO9pcvHvU4dW/Aw=","/src/visitor-book.js":"sha256-ZGu5Kq6n9dHVJd17J04FEO2ddr9LWBMM2A4k0C+eZi4=","/src/token-deck.js":"sha256-QfawPBTd+BZ9js4V91vHThdp81zQMzsWOMgWvjq2kZ8="}
// server.mjs prepends the revision and the SHA-256 integrity map for this build.
const prefix = 'neko-catch:' + self.registration.scope + ':'
const cacheName = prefix + revision
const assets = Object.entries(resources).map(([path,integrity]) =>
  new Request(new URL('.'+path,self.registration.scope), {
    integrity, mode:'same-origin', cache:'reload', redirect:'error'
  }))
const urls = new Set(assets.map(asset=>asset.url))

// Each revision has its own cache. Keep the active revision until this one
// installs in full, and reuse verified files if a transfer was interrupted.
let saving
function save() {
  return saving ??= download().finally(()=>{ saving = null })
}

async function download() {
  const cache = await caches.open(cacheName)
  const stored = new Set((await cache.keys()).map(key=>key.url))
  const missing = assets.filter(asset=>!stored.has(asset.url))
  let done = assets.length - missing.length, next = 0, failure, last = 0
  async function report() {
    const now = Date.now()
    if (done < assets.length && now - last < 750) return
    last = now
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true})
    for (const tab of tabs) tab.postMessage({type:'neko-download',done,total:assets.length})
  }
  async function lane() {
    while (!failure && next < missing.length) {
      const asset = missing[next++]
      try {
        await cache.add(asset)
        done++
        await report().catch(()=>{})
      } catch (error) {
        failure = error
      }
    }
  }
  await Promise.all(Array.from({length:Math.min(4,missing.length)},lane))
  if (failure) throw failure
  const keys = await cache.keys()
  if (keys.length!==urls.size || keys.some(key=>!urls.has(key.url))) {
    throw new Error('Incomplete offline cache')
  }
}

self.addEventListener('install',event=>{
  event.waitUntil(save().then(()=>self.skipWaiting()))
})

self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for (const key of await caches.keys()) {
      if (key!==cacheName && key.startsWith(prefix) && /^[a-f0-9]{64}$/.test(key.slice(prefix.length))) {
        await caches.delete(key)
      }
    }
    await self.clients.claim()
  })())
})

self.addEventListener('fetch',event=>{
  const request = event.request
  if (request.method!=='GET' || !urls.has(request.url)) return
  event.respondWith(fetch(request).catch(async error=>{
    const fallback = await caches.match(request,{cacheName})
    if (fallback) return fallback
    throw error
  }))
})

// Storage can be evicted independently of registration. Repair only on request.
self.addEventListener('message',event=>{
  const port = event.ports[0]
  if (!port || event.data?.type!=='neko-status') return
  event.waitUntil((async()=>{
    const cache = await caches.open(cacheName)
    const keys = await cache.keys()
    const complete = keys.length===urls.size && keys.every(key=>urls.has(key.url))
    if (!complete && event.data.repair) await save()
    port.postMessage(complete || event.data.repair)
  })().catch(()=>port.postMessage(false)))
})

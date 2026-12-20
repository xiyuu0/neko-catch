// Small stuffed toys stitched between the mittens. All coordinates are
// relative to the seated figure, before the hood height is normalised.
export function cuddleProps(index, { oval, cord, turned }) {
  const z = .327, cocoa = 0x603637, milk = 0xfffbec
  const sides = [-1, 1]

  if (index === 1) {
    // Butter-yellow two-handled mug. The toes and pad follow the curved front.
    turned(0xffdf84, [[0, 0], [.048, 0], [.075, .006], [.09, .019],
      [.098, .042], [.104, .083], [.107, .135], [.11, .148], [.109, .159],
      [.102, .166], [.094, .164], [.09, .155], [.089, .138], [0, .138]], 0, .207, z)
    for (const s of sides) {
      cord(0xffd46c, .014, [[.087*s, .345, z+.037], [.128*s, .347, z+.04],
        [.145*s, .319, z+.04], [.135*s, .286, z+.04], [.085*s, .267, z+.033]])
    }
    oval(0xbd7144, 0, .357, z, .093, .008, .093, 0, null, 20)
    for (const s of sides) {
      oval(milk, s*.012, .365, z, .017, .002, .033, 0,
        (u,v,w) => [u-s*w*.7,v,w], 12)
    }
    const caramel = 0xa55538
    oval(caramel, 0, .273, z+.099, .03, .021, .006, 0,
      (u,v,w) => [u*(1-.21*v),v+.18*Math.cos(5*u),w-u*u*.75+.42*v], 18)
    for (const i of [-1.5,-.5,.5,1.5]) {
      const x = i*.024
      oval(caramel, x, .318-.008*i*i, z+Math.sqrt(.105**2-x*x),
        .009, .013, .005, -i*.26, (u,v,w) => [u,v,w-u*i*.44], 12)
    }
  } else if (index === 2) {
    // A rounded milk bottle with a sky-blue fabric collar and soft teat.
    const r = .094
    turned(milk, [[0,0],[.064,0],[.084,.006],[.092,.018],[r,.036],
      [r,.055],[r,.115],[r,.137],[.091,.149],[.081,.16],[.065,.166],[0,.166]], 0, .187, z)
    turned(0xfde2a3, [[0,0],[.059,0],[.052,.014],[.034,.022],
      [.029,.038],[.024,.052],[.014,.06],[0,.062]], 0, .36, z)
    turned(0xb9dce9, [[0,0],[.073,0],[.084,.003],[.087,.011],[.084,.02],
      [.078,.025],[.063,.028],[0,.028]], 0, .344, z)

    // Wrap the hand-lettering in arc lengths around the cylinder. The ends
    // of each stitch disappear below the surface instead of leaving open tubes.
    function stitch(points, width = .0035) {
      const wrap = ([x,y], radius) => [radius*Math.sin(x/r), .274+y, z+radius*Math.cos(x/r)]
      const ends = p => wrap(p, r-.005)
      cord(0xe7788c, width, [ends(points[0]), ...points.map(p=>wrap(p,r+.001)), ends(points.at(-1))])
    }
    stitch([[-.075,-.02],[-.075,.002],[-.074,.021],[-.066,.011],[-.058,-.003],
      [-.05,.011],[-.042,.021],[-.041,.002],[-.041,-.02]])
    stitch([[-.025,.021],[-.025,-.02]])
    stitch([[-.009,.021],[-.009,-.002],[-.009,-.019],[0,-.02],[.011,-.02]])
    stitch([[.024,.021],[.024,-.02]])
    stitch([[.049,.022],[.036,.01],[.024,-.001],[.036,-.011],[.05,-.02]])
    stitch([[.082,.046],[.082,-.046]], .0024)
    for (let j=-3;j<=3;j++) stitch([[.082,.014*j],[j%2?.094:.102,.014*j]], .0024)
  } else if (index === 0) {
    // A very plump fish with a forked tail, scalloped scales and a tiny smile.
    const rose = 0xf28b94
    for (const s of sides) {
      oval(rose, .111, .296+s*.029, z+.019, .035, .056, .031, -s*.57,
        (u,v,w)=>[u*(1+.3*s*v),v,w], 14)
    }
    oval(rose, -.006, .363, z, .049, .036, .022, -.38, null, 14)
    oval(0xffb6b5, -.022, .295, z, .113, .089, .082, 0,
      (u,v,w)=>[u,v*(1-.25*u),w*(1-.25*u)], 22)
    const surface = (x,y) => {
      const u = (x+.022)/.113, k = 1-.25*u
      return z+.082*k*Math.sqrt(Math.max(0,1-u*u-((y-.295)/(.089*k))**2))
    }
    for (const s of sides) {
      const side = (x,y) => z+s*(surface(x,y)-z)
      oval(cocoa, -.078, .312, side(-.078,.312), .011, .012, .008, 0, null, 12)
      oval(milk, -.081, .316, side(-.078,.312)+s*.007, .003, .003, .002, 0, null, 8)
      oval(0xef757e, -.061, .29, side(-.061,.29), .015, .007, .004, 0, null, 10)
      cord(cocoa,.0026,[[-.122,.293],[-.115,.283],[-.103,.285]].map(([x,y])=>[x,y,side(x,y)]))
      oval(rose, -.005, .281, side(-.005,.281), .03, .017, .013, -.39, null, 14)
      for (const [x,y] of [[.012,.33],[.041,.307],[.035,.267]]) {
        cord(0xffebcc,.0033,[[x,y+.013],[x-.008,y],[x,y-.013]].map(([u,v])=>[u,v,side(u,v)]))
      }
    }
  } else if (index === 3) {
    // Embroidered seeds are placed in rings on the tapered berry.
    oval(0xf66f7e, 0, .299, z, .106, .109, .094, 0,
      (u,v,w)=>[u*(1+.35*v),v,w*(1+.35*v)], 24)
    for (const [v,n] of [[-.65,5],[-.29,7],[.1,9],[.46,8]]) {
      const radius = Math.sqrt(1-v*v)*(1+.35*v)
      for (let i=0;i<n;i++) {
        const a = 2*Math.PI*(i+(n%2?0:.5))/n
        oval(0xffdfab, .105*radius*Math.sin(a), .299+.109*v, z+.093*radius*Math.cos(a),
          .005, .009, .005, -.24*Math.sin(a), null, 8)
      }
    }
    for (let i=0;i<5;i++) {
      const a = 2*Math.PI*i/5
      oval(i%2?0x93bf79:0xabc979, 0, 0, 0,
        .025,.012,.055,0,(u,v,w)=>[u*(1-.4*w),v-1.6*w-.62*w*w,w],14)
        .rotateY(a).translate(.045*Math.sin(a),.392,z+.045*Math.cos(a))
    }
    oval(0x82b471, 0,.402,z,.014,.024,.012,-.28,null,12)
  } else {
    // A smiling onigiri with a dark green, softly padded nori patch.
    oval(milk,0,.301,z,.104,.103,.084,0,(u,v,w)=>[
      u*(1-.48*v),v+.08*u*u,w*(1-.27*v)
    ],26)
    oval(0x355f55,0,.23,z+.05,.047,.032,.027,0,(u,v,w)=>{
      const round = a=>Math.sign(a)*Math.pow(Math.abs(a),.45)
      return [round(u),round(v),round(w)+.52*round(v)-.32*u*u]
    },20)
    for (const s of sides) {
      oval(cocoa,s*.043,.311,z+.073,.008,.012,.006,0,null,12)
      oval(0xffacac,s*.064,.29,z+.069,.013,.007,.005,0,(u,v,w)=>[u,v,w-1.34*s*u-.47*v],12)
    }
    cord(cocoa,.0028,[[-.011,.302,z+.083],[0,.296,z+.084],[.011,.302,z+.083]])
    for (const [x,y,a] of [[-.018,.369,.35],[.007,.36,-.52],[.022,.374,-.25]]) {
      const v = (y-.301)/.103, u = x/(.104*(1-.48*v))
      const front = z+.084*(1-.27*v)*Math.sqrt(1-v*v-u*u)
      oval(0xd0ab73,x,y,front,.004,.008,.004,a,(u,v,w)=>[u,v,w-2*v],10)
    }
  }
}

// Indices are stable keys in the machine journal, never shuffle on load.
// One catalogue drives the Blender exporter, package printing and UI.
export const collections=[
  ['披肩','おめかし'], ['屋台','屋台めぐり'], ['喫茶店','喫茶とパン'],
  ['夏祭','夏まつり'], ['動物','小さな仲間']
]
const stock=[
  ['shark','鯊魚貓','SHARK','1754aa','1398de','7ceafa','ffd558'],
  ['duck','小鴨貓','DUCK','d45126','ff9f17','fff09a','89ece9'],
  ['bear','小熊貓','BEAR','ae3268','fa6293','ffcfc2','ffe478'],
  ['bunny','藤花兔貓','BUNNY','6837a6','a274e7','f6caff','ffea8b'],
  ['panda','薄荷熊貓','PANDA','006e69','17b797','abffdf','ffbe90'],

  ['ebi','炸蝦貓','EBI','b64624','fd9048','ffe384','fff3be'],
  ['sushi','壽司貓','SUSHI','ad3047','ff7560','ffddbf','b7facd'],
  ['dango','三色糰貓','DANGO','3f8356','90c682','fff5d6','ffb6c4'],
  ['matcha','抹茶貓','MATCHA','47622e','779946','dbeb9d','ffeac4'],
  ['taiyaki','鯛燒貓','TAIYAKI','912c22','dd7541','ffce76','a9f0ef'],

  ['croissant','牛角包貓','CROISSANT','8f462a','d88439','ffe597','ffeabf'],
  ['toast','多士貓','TOAST','943732','e56865','ffcba6','ffdf7b'],
  ['melon','蜜瓜包貓','MELON','43854c','88bb5c','f7eea7','c1f8f3'],
  ['latte','咖啡師貓','LATTE','68362a','a56950','ffdbb2','a3ecdf'],
  ['shortcake','草莓蛋糕貓','CAKE','b3315d','ee6582','ffcfdb','fff0bc'],

  ['yukata','浴衣貓','YUKATA','323377','6059c4','c9d7ff','ffc9df'],
  ['miko','巫女貓','MIKO','ae1131','e92b47','ffd9c7','ffe18c'],
  ['ninja','忍者貓','NINJA','272058','67599d','bbaaf8','fbb29e'],
  ['maneki','招財貓','LUCKY','a72328','ea4944','ffdfa3','ffd35f'],
  ['kitsune','狐面貓','KITSUNE','143243','24667c','7ee1dd','ffbc68'],

  ['lop','垂耳兔','LOP BUNNY','935088','e08bad','ffd6da','fff6b0'],
  ['otter','小水獺','OTTER','146292','439bca','aee9f7','ffc7be'],
  ['shiba','柴犬','SHIBA','ab4525','ec8040','ffe0a8','aae9d4'],
  ['capy','柚子水豚','CAPYBARA','956527','e2a332','fff2af','ffd6b3'],
  ['penguin','小企鵝','PENGUIN','284b8c','648fdf','beeaff','ffdf68']
]
// Printed dimensions assume a 20 cm plush. Widths are the detail GLBs'
// X/Y bounding-box ratios at that scale, rounded to the nearest centimetre.
const labels={
  shark:['サメねこ','ピンクの魚と海の探検へ。',16],
  duck:['あひるねこ','肉球カップでひと休み。',15],
  bear:['こぐまねこ','ミルクを飲んだら、お昼寝。',15],
  bunny:['藤うさぎねこ','藤棚の下でいちごをひとつ。',14],
  panda:['ミントパンダねこ','おにぎり持って、ピクニック！',15],
  ebi:['エビフライねこ','しっぽまで、さくさく気分。',14],
  sushi:['おすしねこ','今日のおすすめは何かにゃ？',15],
  dango:['三色だんごねこ','どの色から食べようかな。',14],
  matcha:['抹茶ねこ','お茶の香りに、うっとり。',14],
  taiyaki:['たい焼きねこ','焼きたての香りを追いかけて。',15],
  croissant:['クロワッサンねこ','朝いちばんにパン屋さんへ。',14],
  toast:['トーストねこ','こんがり焼けたら朝ごはん。',14],
  melon:['メロンパンねこ','ふわふわの雲はパンの形。',15],
  latte:['バリスタねこ','ラテに小さな肉球を描くよ。',15],
  shortcake:['いちごケーキねこ','いちごは最後のお楽しみ。',15],
  yukata:['ゆかたねこ','今夜は川辺で花火を見よう。',15],
  miko:['巫女ねこ','鈴を鳴らして、願いをひとつ。',15],
  ninja:['忍者ねこ','足音を消すのはお手のもの。',16],
  maneki:['招きねこ','小さな手で福を招くよ。',15],
  kitsune:['狐面ねこ','お面の下にひみつの笑顔。',15],
  lop:['たれ耳うさぎ','長いお耳で風を聞いてるよ。',19],
  otter:['コツメカワウソ','川原で丸い小石を探そう。',17],
  shiba:['しばいぬ','朝のお散歩は桜並木まで。',13],
  capy:['ゆずカピバラ','ゆず湯でのんびり、ぽかぽか。',12],
  penguin:['こどもペンギン','よちよち歩きで海まで競争！',15]
}
export const prizes=stock.map(([id,name,title,dark,main,light,pop],i)=>{
  const [jp,story,widthCm]=labels[id]
  return {id,name,title,jp,story,widthCm,group:Math.floor(i/5),
    dark:'#'+dark,main:'#'+main,light:'#'+light,pop:'#'+pop}
})
export const companions=i=>{
  const base=prizes[i].group*5
  return [base+(i+1)%5,i,base+(i+2)%5]
}
export const defaultToys=[2,0,5,10,15,23]
export const arcadeArt=['arcade.jpg','store.jpg','store-tall.jpg','toys.webp']
export const gameModels=['carriage',...prizes.flatMap(({id})=>[id+'-shelf',id+'-detail'])]

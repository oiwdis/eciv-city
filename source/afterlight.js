// Afterlight. The two couriers discover who sold the night shift's homes.
// All coordinates are in the same metre space used for the city and the islands.
export const protagonists=['Rio Dela','Isa Marr']
export const factions=[
 {name:'Salt Lilies',id:'keys',mark:'SL',boss:'Eden Wye',second:'Koa Serr',paint:0x1aacae,color:'#59dfd4',ride:'sport',kit:[2,3],pace:2.7,delay:1.7,range:10,
  style:'They hold the marina and keep their distance.',dens:['Blue Hour Rooms','The Glass Nursery'],hint:'On either side of the highway by the Luma crossing, look for the old glassworks.'},
 {name:'Alder Court',id:'swamp',mark:'AC',boss:'Cadis Reed',second:'Mona Trill',paint:0x709439,color:'#b4df6d',ride:'pickup',kit:[4,2],pace:2.1,delay:2.15,range:5,
  style:'Marsh runners who stay under cover until you get close.',dens:['Mosscord Landing','Shrike House'],hint:'Two houses stand near the marsh causeway. One faces the old pumps.'},
 {name:'Cobalt Bell',id:'port',mark:'CB',boss:'Vito Kaan',second:'Bryn Avel',paint:0x235cb4,color:'#78baff',ride:'van',kit:[5,2],pace:1.8,delay:2,range:13,
  style:'Quay sentries who post up by the warehouses.',dens:['Cold Store Nine','Bell Foundry'],hint:'Follow the old quay road to the southern highway. Look behind the loading shutters.'},
 {name:'Brick Choir',id:'rough',mark:'BC',boss:'Zia Vail',second:'Tedro Bal',paint:0xc64339,color:'#ff8267',ride:'sedan',kit:[3,1],pace:3.7,delay:1.2,range:4.7,
  style:'The first to close ranks when trouble hits the block.',dens:['Garnet Wash','The Tuning Room'],hint:'The two Choir fronts face the main avenue a block east of the arena.'},
 {name:'Saffron Run',id:'country',mark:'SR',boss:'Rhys Clay',second:'Oli Santana',paint:0xe49827,color:'#ffc055',ride:'suv',kit:[2,5],pace:2.95,delay:1.55,range:8,
  style:'Farm couriers who circle back from the side lanes.',dens:['The Seed Library','Palisade Lodge'],hint:'Try the two properties facing each other near the highway in Mallow Vale.'}
]
const get=(x,z,label,prop='case')=>({kind:'get',x,z,label,prop})
const give=(x,z,label)=>({kind:'get',x,z,label,prop:'drop'})
const visit=(x,z,label,r=8)=>({kind:'visit',x,z,label,r})
const ride=(id,x,z,yaw,label)=>({kind:'ride',id,x,z,yaw,label})
const gate=(x,z,label,r=12)=>({kind:'gate',x,z,label,r})
const fight=(x,z,faction,count,label)=>({kind:'fight',x,z,faction,count,label})
const chase=(x,z,dx,dz,label)=>({kind:'chase',x,z,dx,dz,label})
const scene=(hero,title,contact,x,z,reward,brief,reply,closing,steps,limit=0)=>({hero,title,contact,x,z,reward,brief,reply,closing,steps,limit})
const PI=Math.PI
export const episodes=[
 scene(0,'A Name in Salt','Mina Voss',-411,179,420,
  'That night ferry left behind a whole bag of mail. Every envelope has the same return address.',
  'If my name’s in that bag, I want to read it first.',
  'It’s an eviction order. Someone sold the entire night shift’s homes.',[
   get(-413,158,'Collect the ferry mail','mail'),give(-410,137,'Show Mina the stamped notice')
  ]),
 scene(1,'Pearl Static','Juno Frost',-887,-144,680,
  'That stamp belongs to the Glass Nursery. I heard the contract on the harbor radio.',
  'Leave the receiver on. I’ll pick up the rest from the water.',
  'A buyer in Cinder Ward just ordered every deed sent inland.',[
   ride('boat',-884,-157,0,'Board Juno’s launch'),
   gate(-884,-192,'Head out past the moorings',10),gate(-870,-211,'Turn east into the lagoon',12),
   gate(-792,-211,'Follow the harbor broadcast',15)
  ]),
 scene(0,'Borrowed Time','Noel Parra',789,160,790,
  'See that van? Its passenger signed my mother’s house away. I want his name.',
  'I’ll keep up long enough to read the passenger list.',
  'The list points to a property office out in Coral Acres.',[
   ride('sport',794,166,PI,'Take the waiting coupe'),
   chase(797,188,0,1,'Stay close to the plum van')
  ]),
 scene(1,'Open House','Emi Laurent',811,-246,760,
  'The office is empty. They moved the files into a model home and left us the keys.',
  'Funny. The people who used to live here never got a set.',
  'The house files list Furnace Quay as the seller.',[
   get(811,-226,'Collect the model-home key','mail'),
   {kind:'building',district:'suburbs',label:'Enter the model home'},
   {kind:'room',label:'Collect the property file',prop:'mail'}
  ]),
 scene(0,'The Second Shift','Inez Taro',711,845,1120,
  'The quay’s locked us out of our own yard. The Bell crew has the freight register.',
  'I know a few names in that book. We need it back.',
  'The register puts the original survey in Vesper Marsh.',[
   visit(710,827,'Meet the crew by the quay'),
   fight(710,818,2,3,'Recover the freight register'),get(711,812,'Take the register')
  ]),
 scene(1,'Blackbird Water','Alba Lane',-289,1048,1150,
  'My father mapped the floodplain before there were roads. His survey’s still on the old buoys.',
  'Give me the fan boat. Those markers will tell us where the land ends.',
  'Half the so-called inland properties are open water.',[
   ride('airboat',-282,1056,PI,'Take the marsh airboat'),
   gate(-282,1088,'Read the first flood gauge',10),
   gate(-282,1124,'Pass the reed line',10),gate(-282,1155,'Record the water boundary',12)
  ]),
 scene(0,'Counterweight','Mace River',-11,-953,1280,
  'A survey sheet on its own won’t stand up. Get the farm assessor’s copy to the county desk.',
  'I’ll have it there before they close.',
  'The copy was certified at Sora Field. Find the flight clerk.',[
   ride('pickup',-6,-946,PI,'Borrow the orchard truck'),
   gate(-3,-910,'Collect the orchard file'),gate(-3,-850,'Pass the weigh station'),gate(-3,-807,'Reach the county office')
  ],65),
 scene(1,'Last Arrival','Davi Kest',989,-602,1390,
  'The freight pilot never filed his logbook. His ground crew is still waiting out by the runway.',
  'Someone paid for that silence. Let’s go find the signature.',
  'An overnight deposit was made under the pilot’s name.',[
   ride('van',1000,-615,0,'Board the runway shuttle'),
   gate(1000,-683,'Meet the inbound baggage crew',15),gate(1000,-748,'Carry the flight log to the terminal',15),
   get(993,-754,'Collect the pilot’s signed receipt','mail')
  ],87),
 scene(0,'Sixth Window','Lani Marr',95,-182,1940,
  'It’s all in one deposit at Verdant Quay. Do we claim the sealed envelope or take the whole bag?',
  'Your sister wants her home back. Either way, I owe her that.',
  'The deposit slip names the director of Crown’s tallest office.',[
   {kind:'bank',label:'Enter Verdant Quay'},
   {kind:'bankFile',label:'Claim the sealed deposit'},
   {kind:'exit',label:'Leave the bank with the deposit'},
   {kind:'escape',label:'Bring the deposit to Lani',x:88,z:-205}
  ]),
 scene(1,'The High Line','Ren Calvo',11,38,1580,
  'The company didn’t buy a building. It bought a view. Go up and find out what the director sees.',
  'From the roof I can line up every false boundary on the survey.',
  'Six streets on the auction map lead straight into the sea.',[
   {kind:'building',district:'downtown',label:'Enter the director’s tower'},
   {kind:'roof',label:'Take the elevator to the roof'},
   {kind:'room',label:'Compare the survey with the skyline',prop:'survey'}
  ]),
 scene(0,'Blue Freight','Inez Taro',712,983,1940,
  'They moved the auction bond out of the bank on a refrigerated truck. I can’t let it leave the quay.',
  'If the bond goes missing, their sale goes nowhere.',
  'The bond has a matching copy on a little island out west.',[
   fight(711,968,2,3,'Break the dock blockade'),
   get(711,960,'Collect the auction bond'),ride('truck',706,957,0,'Take the freight truck'),
   gate(703,911,'Move the bond off the pier',14)
  ]),
 scene(1,'The Flood Price','Juno Frost',-888,-346,2050,
  'People in the Keys are selling their houses for a dollar each. Someone promised them dry land.',
  'I want to meet the person making that promise.',
  'The director’s aide is buying the island through a Cinder front.',[
   ride('sedan',-894,-339,PI,'Get in Juno’s sea-green sedan'),
   chase(-897,-317,0,1,'Follow the island broker'),
   get(-888,-252,'Pick up the duplicate bond','mail')
  ]),
 scene(0,'An Empty Choir','Noel Parra',712,152,2250,
  'There’s a new voice on the block. The Choir doesn’t know who’s paying its rent anymore.',
  'Let me see the name on their lease. Then we settle up.',
  'The director leased every auction hall except one at Sora Field.',[
   get(712,168,'Collect the rental ledger','mail'),
   fight(712,182,3,4,'Hold the arena entrance'),give(712,190,'Send the names to Isa')
  ]),
 scene(1,'No Return Fare','Davi Kest',811,-858,2580,
  'The auction is tonight. A messenger from the airfield has the last invitation.',
  'Get Rio on the line. We’re both going to that sale.',
  'Bring the invitation to the exchange in Furnace Quay.',[
   ride('sport',806,-864,0,'Take the midnight coupe'),
   chase(803,-885,0,-1,'Follow the airfield courier'),
   get(811,-963,'Collect the invitation','mail')
  ],85),
 scene(0,'Daybreak Dividend','Isa Marr',611,742,6800,
  'They’ll sign the waterfront away in ten minutes. The originals are inside that exchange.',
  'We take the deeds. You take the bond. Tonight the night shift owns the harbor.',
  'The buyers still own the view. The people of Eciv own the ground.',[
   {kind:'building',district:'port',label:'Enter the waterfront exchange'},
   {kind:'roomFight',faction:2,count:3,label:'Face the exchange crew'},
   {kind:'room',label:'Take the deed chest',prop:'chest'},
   {kind:'exit',label:'Leave through the exchange lobby'},
   ride('suv',606,751,PI,'Collect Isa’s getaway car'),
   gate(603,812,'Deliver the deeds to the night shift',14)
  ],240)
]
export const delivery=scene(-1,'The Parcel Run','Una Briar',789,-147,440,
 'Fresh flowers only last so long in this heat. Can you get these to my sister’s place?',
 'I’ll try to keep them in one piece.',
 'She’s got the flowers. Dinner is on me.',[
  ride('van',794,-142,PI,'Take the delivery van'),
  gate(797,-102,'Pick up the order'),gate(797,-63,'Deliver the flowers')
 ],60)
export const postcards=[
 ['A Night Swim','I’ll wait at the wheel until the very last light goes out.'],
 ['Third Rail','The last train ran with its windows wide open.'],
 ['South Ferry','The salt took your handwriting first.'],
 ['Marsh Notes','At five in the morning the reeds sound like applause.'],
 ['Open Sundays','One more month and the orchard will reach the back fence.'],
 ['Blue Shift','The stevedores taught us how to read the tide.'],
 ['Sold Out','We sang the encore to a street full of empty chairs.'],
 ['New Season','You could smell the first rain on the road from here.'],
 ['The Layover','I saved you the window seat.']
]

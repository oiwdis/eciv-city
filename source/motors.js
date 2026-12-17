// Vehicle descriptors are save-compatible model codes, independent of their chassis.
// Each body row has its own full-scale dimensions. Geometry uses these anchors for
// roof, arches, window outlines, cabin, door hinges, exterior panels and contacts.
const compact=[3.86,1.79,1.53,.943,2.47,.323,-1.05,-.31,.94,1.638]
const sport=[4.57,1.982,1.293,.834,2.734,.357,-1.105,-.29,.564,1.703]
const sedan=[4.69,1.874,1.466,.961,2.803,.346,-1.192,-.424,.723,1.623]
const pickup=[5.237,2.023,1.859,1.168,3.289,.409,-1.267,-.668,.461,.727]
const cruiser=[4.984,1.969,1.484,.996,2.987,.367,-1.271,-.509,.803,1.714]
const van=[5.116,2.024,2.127,1.126,3.261,.395,-1.619,-1.026,2.14,2.42]
const base={compact,sport,sedan,pickup,cruiser,van}
export const looks={
 hat:['No hat','Swell cap','Reed bucket','Knit watch cap'],
 shades:['No glasses','Tide smoke','Amber rounds','Steel aviators'],
 ink:['No ink','Three currents','Reef marks','Night tide'],
 hair:['Original','Cropped curls','Salt quiff','Tucked bun']
}
export const wheels=['Factory','Split graphite','Copper mesh','Polished dish']
export const airborne=c=>c?.type==='plane'||c?.type==='heli'
export const marine=c=>c?.type==='boat'||c?.type==='airboat'
export const streetCar=c=>!!c&&!airborne(c)&&!marine(c)
export const trackable=c=>streetCar(c)&&c.type!=='bike'
const entries=[]
function add(id,name,type,className,color,price,top,accel,turn,grip,kit='',shape){
 const body=shape||base[type]
 const water=marine({type}),air=airborne({type})
 const chassis=id===type
 entries.push(Object.freeze({id,name,type,className,color,price,top,accel,turn,grip,kit,body,water,air,chassis}))
}
// Prices are in-game cash. The baseline series preserves the original handling.
add('compact','Caleta Nib','compact','Compact',0x71c0c5,145,35,10.85,1.75,9)
add('pip','Caleta Pip','compact','Compact',0xfce0af,175,32,11.5,2.1,9.3,'twin',[3.62,1.73,1.49,.887,2.33,.301,-1.09,-.474,1.04,1.56])
add('dulse','Caleta Dulse','compact','Compact',0x89a49d,210,38,12.4,1.83,9.6,'roof',[4.09,1.84,1.647,.967,2.586,.345,-1.154,-.483,1.276,1.81])
add('curl','Caleta Curl','compact','Compact',0xc1ae83,260,41,12.9,1.9,8.5,'rally',[3.94,1.837,1.415,.902,2.61,.331,-1.031,-.31,.81,1.64])
add('sedan','Mirell Vale','sedan','Sedan',0x496076,195,39,12.09,1.75,9)
add('ravel','Mirell Ravel','sedan','Sedan',0x4c2b44,340,44,13.4,1.6,8.55,'bright',[5.21,1.967,1.514,1.02,3.158,.367,-1.28,-.50,.98,1.864])
add('toll','Mirell Toll','sedan','Sedan',0xeeb436,210,38,11.8,1.84,9.8,'fare',[4.76,1.88,1.54,.958,2.872,.34,-1.236,-.406,.815,1.565])
add('heron','Vercay Heron','sedan','Wagon',0x1d403f,290,37,12.4,1.62,10.7,'roof',[4.86,1.91,1.611,.959,2.946,.362,-1.211,-.521,1.702,2.122])
add('interlude','Vercay Vela','sedan','Sedan',0xc4d1dd,445,47,14.12,1.71,9.43,'black',[4.976,1.974,1.381,.854,3.104,.344,-1.35,-.461,.794,1.84])
add('borough','Vercay Grand','sedan','Sedan',0x583436,365,43,12.05,1.38,9.62,'crest',[5.33,2.025,1.583,.997,3.236,.375,-1.236,-.572,.963,1.603])
add('sport','Caldero Vane','sport','Sports',0xffb02f,625,53,16.43,1.75,9)
add('sever','Caldero Sever','sport','Sports',0x951c2a,830,61,19.8,1.98,11.2,'wing',[4.87,2.07,1.224,.822,2.973,.36,-1.175,-.291,.628,1.946])
add('nightjet','Caldero Noct','sport','Sports',0x1f2638,785,58,18.6,1.95,9.7,'black',[4.522,1.987,1.291,.851,2.718,.354,-1.216,-.411,.62,1.609])
add('flare','Erida Flare','sport','Sports',0xf0ebcf,710,56,18.08,1.82,10.1,'twin',[4.653,1.938,1.357,.893,2.865,.372,-1.038,-.216,.672,1.628])
add('vexa','Erida Vexa','sport','Sports',0x0f878d,890,63,20.2,1.91,12.41,'blade',[4.788,2.066,1.209,.807,2.902,.356,-1.31,-.559,.59,1.929])
add('corra','Erida Corra','sport','Sports',0xee572f,590,50,15.7,1.98,8.7,'rally',[4.21,1.879,1.374,.876,2.554,.34,-.979,-.265,.652,1.427])
add('suv','Narros Grove','sedan','SUV',0xb8b1a1,395,39,11.9,1.43,8.9,'suv',[4.72,1.993,1.817,1.076,2.861,.409,-1.28,-.688,1.566,2.079])
add('weald','Narros Weald','sedan','SUV',0x375149,460,40,13.1,1.48,10.8,'trail',[4.93,2.056,1.888,1.16,3.028,.431,-1.354,-.721,1.686,2.18])
add('crest','Narros Headland','sedan','SUV',0x303139,695,46,14.6,1.31,9.94,'lux',[5.246,2.106,1.966,1.15,3.242,.425,-1.401,-.826,1.833,2.283])
add('skimmer','Narros Skim','compact','SUV',0x416779,325,42,13.29,1.69,9.1,'suv',[4.271,1.926,1.727,1.008,2.713,.378,-1.201,-.586,1.298,1.851])
add('pickup','Alcar Tine','pickup','Pickup',0xc0b7a4,280,36,11.16,1.75,9)
add('rig','Alcar Rig','pickup','Pickup',0x5a6061,375,39,12.8,1.51,8.3,'cage',[5.49,2.166,1.98,1.204,3.512,.452,-1.479,-.749,.451,.72])
add('truck','Alcar Stead','pickup','Truck',0x729398,415,31,9.8,1.25,10.1,'stake',[5.56,2.204,2.084,1.218,3.45,.455,-1.49,-.788,.488,.729])
add('stave','Alcar Stave','pickup','Truck',0x285555,420,34,10.6,1.38,8.74,'utility',[5.302,2.128,1.963,1.172,3.39,.431,-1.287,-.682,.461,.729])
add('bowline','Yedra Beam','pickup','Pickup',0xb34825,360,43,14.33,1.54,8.25,'bar',[5.199,2.093,1.721,1.133,3.209,.401,-1.368,-.756,.433,.698])
add('van','Yedra Lumen','van','Van',0xe9e9de,265,31,9.61,1.75,9)
add('porter','Yedra Porter','van','Van',0x707d8b,320,29,8.41,1.29,8.11,'delivery',[5.609,2.106,2.608,1.244,3.701,.436,-1.844,-1.272,2.45,2.669])
add('sprig','Yedra Sprig','van','Van',0xe6be80,335,34,10.5,1.47,9.42,'ladder',[5.247,2.011,2.348,1.086,3.379,.393,-1.666,-1.165,2.264,2.485])
add('rider','Yedra Roam','van','Camper',0xc6dfca,415,32,9.65,1.37,8.79,'camper',[5.564,2.19,2.418,1.167,3.523,.433,-1.838,-1.261,2.303,2.635])
add('cruiser','Mirell Patrol','cruiser','Police',0x182335,540,45,13.95,1.75,9)
add('response','Narros Shield','cruiser','Police',0x212933,740,44,14.1,1.4,9.9,'shield',[5.152,2.095,1.915,1.159,3.205,.421,-1.442,-.722,1.711,2.265])
add('cinder','Caldero Ember','cruiser','Police',0x152535,760,55,17.8,1.76,10.34,'blade',[4.721,1.967,1.364,.921,2.916,.354,-1.148,-.354,.741,1.621])
add('ambulance','Yedra Relay','van','Ambulance',0xe4e4d8,455,37,11.6,1.34,10.21,'rescue',[5.668,2.157,2.662,1.173,3.712,.443,-1.856,-1.311,2.478,2.696])
add('aid','Narros Pulse','sedan','Ambulance',0xedeee3,420,42,13.28,1.55,9.74,'rescue',[4.976,2.039,1.84,1.097,2.981,.412,-1.307,-.706,1.568,2.139])
add('bike','Arviso Slip','bike','Motorcycle',0xdb6c26,175,47,17,2,9)
add('tracer','Arviso Courier','bike','Motorcycle',0x428386,185,40,14.51,2.1,10.34,'case')
add('onyx','Arviso Silta','bike','Motorcycle',0x19181d,320,55,20.6,2.21,11.92,'racer')
add('heath','Arviso Barro','bike','Motorcycle',0xece6d7,215,44,17.83,2.42,9.21,'dirt')
add('boat','Nerela Drift','boat','Boat',0x1064a0,305,32,10,1.05,3.4)
add('cometbay','Nerela Reach','boat','Boat',0xf88c29,450,38,12.51,1.03,4.25,'tower')
add('shale','Nerela Shale','boat','Boat',0x273338,535,43,14.2,1.18,4.52,'wake')
add('airboat','Nerela Fan','airboat','Airboat',0x49764c,380,31,11.2,1.72,2.92,'fan')
add('pond','Nerela Reed','airboat','Airboat',0xca7a32,530,36,12.6,1.84,3.22,'reed')
add('heli','Torral Sola','heli','Helicopter',0xd83b15,1150,49,9.92,1.4,6)
add('plane','Torral Lark','plane','Plane',0xf4e6bf,1360,63,11.5,1.12,6)
export const fleet=Object.freeze(entries)
const byId=new Map(entries.map(v=>[v.id,v]))
export const spec=id=>byId.get(id)||byId.get('sedan')
export const validModel=id=>byId.has(id)


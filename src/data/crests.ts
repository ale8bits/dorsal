/**
 * Escudos dibujados a mano, simplificados: silueta, colores y lo más reconocible de cada uno.
 * Cada línea: `club: silueta capas…`. Las capas se pintan en orden.
 *   siluetas  s escudo · r redondo · o ovalado · p en punta · q de hombros rectos · d rombo · t triángulo · v bandera
 *   f:color fondo · v7:a,b listas verticales · h5:a,b horizontales · sash:a / sashl:a banda cruzada · chief:a franja de arriba · base:a de abajo
 *   band:a,y,alto franja horizontal · pale:a,x,ancho vertical · half:a,b mitades · quart:a,b cuartos · cross:a cruz · ring:a aro · disk:a,radio círculo · chev:a uve
 *   T:texto,color,tamaño,y letras · E:dibujo,color,tamaño,x,y figura · crown:a corona encima · star:a,n estrellas encima
 * Colores: w blanco k negro r rojo b azul n marino y amarillo g verde m granate s celeste o naranja p morado G oro c vino e gris l rosa; o un hexadecimal.
 */
export const CRESTS = `
rmadrid: r f:w ring:G sash:b disk:w,11 T:M,G,19,36 crown:G
barca: q f:m chief:y half2:w,y cross2:r v7:b,m@28 band:G,26,6 T:FCB,k,6,31.5 E:ball,y,12,25,45
atletico: q f:w v7:r,w tri:n E:star,w,5,12,13 E:star,w,5,19,10 E:tree,g,11,17,18 E:bear,k,8,25,20
athletic: q f:w v7:r,w pale:w,25,25 E:tree,g,14,36,18 E:church,k,13,36,40
betis: t f:g v9:g,w T:B,g,17,30 ring:G crown:G
sociedad: r f:w ring:b E:ball,b,16,25,30 E:flag,b,15,30,17 crown:G
villarreal: q f:y ring:y band:n,29,12 T:VCF,y,9,38.5 crown:G
sevilla: q f:w v7:w,r@30 half2:w,w T:SFC,r,10,20 E:ball,G,10,25,31
valencia: q f:w v9:y,r@30 E:ball,G,12,25,42 band:b,20,9 T:VCF,w,7,27 E:bat,k,22,25,10
celta: q f:s E:cross,r,30,25,32 T:C,w,15,38 crown:G
zaragoza: q f:w E:lion,G,26,25,30 band:b,42,18 T:RZ,w,8,50 crown:G
sporting: p f:w v7:r,w tri2:r T:G,w,12,20 crown:G
racing: q f:w sash:g T:R,g,18,30 band:g,42,16 crown:G
deportivo: r f:w ring:b E:flag2,b,26,25,29 crown:G
malaga: q f:b v5:b,w@34 E:tower,w,20,25,20 T:MCF,w,8,47
cadiz: q f:y E:tower,b,24,25,27 band:b,42,16 T:CCF,y,8,51
almeria: q f:w v7:r,w@26 E:sun,y,16,25,15 band:r,43,17 T:UDA,w,8,50
laspalmas: q f:b E:ball,y,14,25,22 T:UD,y,12,46 band:y,30,4 crown:G
eibar: q v5:b,m chief:w E:eagle,k,16,25,14 T:SDE,w,10,42
huesca: s v5:b,r E:horse,w,24,25,28 T:SDH,w,8,50
pec: r f:b ring:g T:PEC,w,15,30 T:ZWOLLE,w,6.5,38
ajax: r f:w ring:r E:face,k,27,25,29
psv: o f:w h5:r,w ring:r T:PSV,b,14,34 E:flag,r,12,28,14
feyenoord: r half:r,w ring:k T:F,k,25,38
az: r f:r ring:r T:AZ,w,24,38
twente: q f:r E:horse,w,30,25,32 ring:r
utrecht: s half:r,w chief:r T:FCU,w,11,16
heerenveen: q f:b sashes:w E:heart,r,9,12,20 E:heart,r,9,25,28 E:heart,r,9,38,38
groningen: r f:g ring:w T:FC,w,12,25 T:G,w,20,43
sparta: s v5:r,w band:k,22,13 T:SPARTA,w,8,31
bvb: r f:y ring:k T:BVB,k,15,31 T:09,k,13,43
bayern: r f:r ring:r disk:w,16 E:lozenge,b,24,25,29 T:BAYERN,w,4.5,11.6 T:MÜNCHEN,w,4.5,50
leverkusen: r f:r ring:k E:lion,k,20,14,29 E:lion,k,20,36,29 band:w,24,10 T:04,k,10,32.500
leipzig: s f:w chief:r E:bull,r,17,15,32 E:bull,r,17,35,32 E:ball,y,9,25,27 T:RBL,n,9,50 T:RB,w,9,14
frankfurt: r f:w ring:r E:eagle,k,32,25,29
stuttgart: q f:w band:r,38,20 E:antler,k,12,25,13 E:antler,k,12,25,22 E:antler,k,12,25,31 T:VfB,w,10,49
freiburg: s f:w half:w,r E:griffin,k,26,25,28 T:SCF,k,7,48
gladbach: d f:k dia:w dia2:k T:B,w,22,37
bremen: d f:g dia:w dia2:g T:W,w,21,36
wolfsburg: r f:g ring:w T:W,w,30,40
inter: r f:n ring:G disk:n,17 T:IM,w,17,36 ring2:b
milan: o half:r,w v7x:r,k chief:w T:ACM,k,10,16 ring:k
juventus: p f:k T:J,w,38,42 pale:k,28,2
napoli: r f:#199fdc ring:n T:N,w,30,40
roma: q f:c chief:y E:wolf,k,24,25,16 T:ROMA,y,10,40
lazio: q f:s E:eagle,G,34,25,18 v3:w,s,w@30 T:LAZIO,n,8,46
atalanta: r half:k,b ring:w E:face,w,26,25,29
fiorentina: d f:w E:fleur,r,30,25,28 ring:p
bologna: q half:b,r cross2:r chief:w T:BFC,w,12,42 E:cross,r,14,25,13
torino: q f:c E:bull2,w,32,25,31
mancity: r f:s ring:w disk:s,16 E:ship,G,17,25,22 band:w,31,3 E:rose,r,11,25,40
liverpool: s f:r E:liver,w,32,25,31 T:LFC,w,7,49
arsenal: s f:r E:cannon,G,28,25,33 T:Arsenal,w,6.5,17 ring:n
chelsea: r f:b ring:w disk:b,16 E:lion,w,24,25,29 E:ball,r,5,8,29 E:ball,r,5,42,29
manutd: q f:r band:y,3,8 band:y,47,8 E:trident,y,26,25,30 E:ship,w,10,25,17
tottenham: p f:w E:cock,n,28,25,20 E:ball,n,15,25,44
newcastle: q f:w v7:k,w E:horse,e,13,8,30 E:horse,e,13,42,30 disk:b,9 E:tower,w,10,25,29
astonvilla: s f:#670e36 E:lion,y,32,25,34 T:AVFC,s,8,14
brighton: r f:b ring:w E:gull,w,32,25,29
westham: q f:#7a263a E:hammers,G,32,25,29
river: s f:w sash:r T:CARP,k,8,16 ring:k
boca: q f:n band:y,22,14 T:CABJ,n,10,33 E:star,y,4,14,14 E:star,y,4,25,12 E:star,y,4,36,14 E:star,y,4,18,45 E:star,y,4,32,45
ar-racing-club: s v5:s,w ring:n T:RC,n,15,34
ar-independiente: s f:r T:CAI,w,16,34 ring:w
ar-san-lorenzo: s v5:n,r T:CASLA,w,10,18 ring:w
ar-estudiantes-de-la-plata: s v5:r,w band:r,4,12 T:ELP,w,9,1400
ar-velez-sarsfield: q f:w chev:b T:VS,b,10,16
ar-rosario-central: s v5:y,b T:C.A.R.C.,k,8,17
ar-newells-old-boys: s half:r,k T:NOB,w,14,33
ar-platense: s f:w band:#5b3a1d,24,12 T:CAP,w,10,33
flamengo: s h7:r,k T:CRF,w,15,34 ring:k
palmeiras: r f:g ring:w disk:g,16 T:P,w,24,37 ring2:g
br-sao-paulo: p f:w v3:r,w,k@24 chief:k T:SPFC,w,11,17
br-corinthians: r f:w ring:k E:anchor,r,34,25,29 disk:w,11 E:tower,k,13,25,29
br-santos: s v5:w,k chief:k T:SFC,w,12,16 E:ball,w,12,25,36
br-fluminense: s v5:c,w,g plate:w T:FFC,c,14,36
br-botafogo: s f:k E:star,w,34,25,29 ring:w
br-gremio: r v5:s,k,w band:w,22,14 T:GRÊMIO,k,9.5,32
br-internacional: r f:r ring:w T:SCI,w,18,36
br-vitoria: s h5:r,k E:lion,w,26,25,30
fr-paris-saintgermain: r f:n ring:r E:eiffel,r,30,25,28 E:fleur,y,9,25,45
fr-olympique-de-marseille: s f:w T:M,#2faee0,38,42 band:G,45,1.5
fr-as-monaco: p sashl2:w,r T:ASM,G,14,34 crown:G
fr-losc-lille: p f:r E:dog,w,30,25,30 ring:n
fr-olympique-lyonnais: p f:n E:lion,w,26,25,30 band:r,42,14 T:OL,w,12,16
fr-ogc-nice: p f:k E:eagle,r,32,25,30 T:OGCN,w,8,13
fr-rc-lens: q v5:y,r T:RCL,k,14,34
fr-fc-nantes: r f:y ring:g E:ship,g,22,25,25 T:FCN,g,10,46
fr-toulouse-fc: r f:p ring:w T:TFC,w,16,30 E:cross,w,11,25,41
fr-le-havre: s half:s,n T:HAC,w,14,26 E:lion,w,18,25,41
pt-sl-benfica: r f:w ring:r half:r,w@in E:eagle,G,30,25,14 T:SLB,k,13,38
pt-sporting-cp: q f:g E:lion,w,28,25,30 T:SCP,w,9,14 band:w,46,2 crown:G
pt-fc-porto: r f:b ring:w E:dragon,g,18,25,15 disk:w,13 T:FCP,b,10,33
pt-sc-braga: s f:r E:tower,w,24,25,27 T:SCB,w,8,48 crown:G
pt-vitoria-de-guimaraes: s f:w E:knight,k,30,25,28 T:VSC,w,7,46
pt-boavista: s check:k,w plate:k T:BFC,w,13,35
america: r f:y ring:n T:CA,n,24,38 ring2:r
mx-chivas-de-guadalajara: r v7:r,w ring:n disk:w,12 T:CDG,n,11,33
mx-cruz-azul: r f:w ring:b E:cross,b,28,25,29 ring2:r
mx-pumas-unam: t f:n E:puma,G,36,25,24
mx-tigres-uanl: r f:y ring:b E:puma,b,32,25,28
mx-rayados-de-monterrey: s v5:n,w plate:n@13 T:CFM,w,12,20
mx-toluca: r f:r ring:w E:devil,w,30,25,29
mx-santos-laguna: r f:g ring:w T:S,w,30,40
mx-leon: s f:g E:lion,y,34,25,30
mx-atlas: r half:r,k T:A,w,30,39
co-atletico-nacional: s f:g E:tower,w,20,25,17 T:N,w,20,45
co-millonarios: s f:b T:M,w,28,36 ring:w star:y,3
co-america-de-cali: s f:r E:devil,k,32,25,31
co-junior-de-barranquilla: s v5:r,w chief:b E:star,w,8,25,12
co-deportivo-cali: s f:g T:DC,w,18,34 ring:w
co-independiente-santa-fe: r f:r ring:w T:SF,w,20,36
co-independiente-medellin: s half:r,b T:DIM,w,14,33
uy-penarol: s v7:k,y chief:k E:star,y,5,10,13 E:star,y,5,20,13 E:star,y,5,30,13 E:star,y,5,40,13
uy-nacional: s f:w sash:r T:CNF,b,9,18 ring:b
cl-colocolo: s f:w E:indian,k,28,25,30 chief:k T:COLO-COLO,w,6,14
cl-universidad-de-chile: s f:n T:U,r,42,45
cl-universidad-catolica: r f:w ring:b E:cross,b,30,25,29 ring2:r
pe-universitario-de-deportes: r f:#f3e9c8 ring:#a51c30 T:U,#a51c30,30,40
pe-alianza-lima: s v5:n,w plate:n@13 T:AL,w,14,20
pe-sporting-cristal: s f:s sash:w T:SC,b,18,34 ring:w
pe-fbc-melgar: s half:r,k chief:w T:FBC,k,9,16 T:M,w,24,40
pe-cienciano: s f:r ring:w T:C,w,30,40
pe-cusco-fc: r f:k ring:G E:sun,G,24,25,22 T:CUSCO,G,7,43
pe-sport-boys: s v5:l,k plate:k@13 T:SBA,l,12,20
pe-sport-huancayo: s f:r chief:w T:SH,r,10,16 E:star,w,22,25,34
pe-deportivo-garcilaso: s f:s sash:w ring:n T:DG,n,16,34
pe-atletico-grau: r f:w ring:r T:CAG,r,14,28 band:r,36,4
de-sc-paderborn: r f:b ring:k T:SCP,w,15,30 T:07,w,11,43
it-frosinone: s f:y ring:b E:lion,b,30,25,28
fr2-es-troyes-ac: s f:b sash:w ring:w T:ESTAC,n,8.5,32
ec-liga-de-quito: r f:w ring:r T:LDU,r,15,34
ec-barcelona-de-guayaquil: q v5:y,k chief:w cross2:r T:BSC,r,10,44
do-cibao-fc: s f:o E:bull,k,30,25,28 T:CIBAO,w,7,46
do-atletico-pantoja: s v5:b,r T:AP,w,18,35
do-moca-fc: r f:b ring:w T:MOCA,w,12,33
miami: r f:l ring:k E:heron,k,20,16,29 E:heron2,k,20,34,29
us-la-galaxy: p f:n E:quasar,y,36,25,28 T:LA,w,15,21
us-lafc: p f:k ring:G T:LA,G,20,33
us-seattle-sounders: p f:#5d9732 ring:#005595 E:needle,w,32,25,29
us-new-york-city-fc: r f:s ring:n T:NYC,n,15,35
us-new-york-red-bulls: s f:w E:bull,r,19,14,30 E:bull,r,19,36,30 E:ball,y,11,25,24 T:NY,n,11,49
us-atlanta-united: r v5:#80000a,k ring:G T:A,G,32,41
us-columbus-crew: t f:k ring:y T:96,y,16,28
us-portland-timbers: r f:#004812 ring:y E:axe,y,32,25,29
us-chicago-fire: r f:r ring:n T:C,w,30,40
hr-dinamo-zagreb: r f:b ring:w T:D,w,28,39
hr-hajduk-split: r check:r,w ring:b
be-club-brugge: r v5:b,k ring:w T:CB,w,18,36 crown:G
be-rsc-anderlecht: s f:p T:RSCA,w,12,35 ring:w crown:G
be-krc-genk: s f:b T:GENK,w,12,24 E:anchor,w,16,25,41
be-union-saintgilloise: r half:y,b ring:G T:USG,k,14,34
be-royal-antwerp: r half:r,w ring:G T:RAFC,k,11,33
be-kaa-gent: r f:b ring:w E:indian,w,30,25,29
be-standard-de-lieja: r f:r ring:w T:S,w,30,40 crown:G
ch-fc-basel: s half:r,b T:FCB,y,14,34
ch-young-boys: r f:y ring:k T:BSC,k,9,22 T:YB,k,18,40
ch-grasshoppers: s half:b,w T:GC,k,18,35
dk-fc-kbenhavn: r f:w ring:b E:lion,b,30,25,29
dk-fc-midtjylland: s f:k E:wolf,r,30,25,30
dk-brndby-if: r f:y ring:b T:B,b,30,40
tr-galatasaray: o half:#fdb912,#a90432 T:G,#a90432,34,37 T:S,#fdb912,20,45
tr-fenerbahce: r f:y ring:w v5:n,y@in E:leaf,g,13,25,19 plate:n@34 T:FB,w,13,40
tr-besiktas: s v3:k,w,k E:eagle,k,20,25,26 E:crescent,r,8,25,12 T:BJK,k,7,44
tr-trabzonspor: r half:c,s T:TS,w,22,37 ring:c
py-olimpia: r f:w ring:k band:k,24,10 T:O,k,0,0 T:OLIMPIA,w,8.5,32
py-cerro-porteno: s v5:b,r T:CCP,w,14,34
en-southampton: s v5:r,w E:tree,g,15,25,37 E:ball,k,12,25,18 E:halo,y,14,25,10
en-norwich-city: s f:y E:bird,g,30,25,28 E:tower,w,9,11,12
en-west-bromwich-albion: s v5:n,w E:bird,g,20,25,27 T:WBA,w,8,48
en-middlesbrough: r f:r ring:w E:lion,w,28,25,29
en-stoke-city: s v5:r,w plate:n T:STOKE,w,9,34
en-watford: d f:y E:deer,r,28,25,28 ring:k
en-queens-park-rangers: r h5:b,w ring:b plate:w T:QPR,b,13,35
en-preston-north-end: s f:w E:lamb,n,26,25,24 T:PP,n,11,48
en-millwall: r f:n ring:w E:lion,w,30,25,29
de-schalke-04: r f:b ring:w T:S,w,28,38 T:04,w,9,33
de-hertha-bsc: r f:w ring:b E:flag2,b,30,25,29
de-hannover-96: r f:g ring:k T:96,w,24,38
de-fortuna-dusseldorf: r f:r ring:w T:F95,w,16,35
de-1-fc-nurnberg: r f:#8b1a2b ring:w T:1.FCN,w,13,34
de-1-fc-kaiserslautern: r f:r ring:w T:1.FCK,w,13,34
de-karlsruher-sc: r f:w ring:b T:KSC,b,16,35
it-palermo: s f:l ring:k E:eagle,k,34,25,29
it-sampdoria: s f:b band:w,18,4 band:r,22,5 band:k,27,5 band:w,32,4 E:face,k,14,25,27
it-venezia: s f:k E:lion,G,32,25,28 band:o,45,3 band:g,48,3
it-bari: s half:w,r E:cock,k,26,25,28
fr2-as-saintetienne: r f:g ring:w T:ASSE,w,13,33 star:y,1
fr2-stade-de-reims: s v5:r,w plate:w T:SDR,r,14,34
fr2-montpellier-hsc: r f:n ring:o T:M,o,30,40
br2-fortaleza: s h5:r,b,w plate:b T:FEC,w,13,35
br2-ceara: s v5:k,w plate:k T:CSC,w,13,34
br2-sport-recife: s h5:r,k E:lion,y,30,25,29
alhilal: r f:b ring:w E:crescent,w,26,25,28 E:ball,w,9,29,28
sa-alnassr: r f:y ring:b E:globe,b,28,25,29
sa-alittihad: s v5:y,k E:tigerh,k,20,25,28 chief:k T:ITTIHAD,y,8,14
sa-alahli-de-yeda: s f:g T:AHLI,w,14,32 crown:w
alahly: r f:r ring:w E:eagle,w,32,25,29 star:y,1
sc-celtic: r f:g ring:w disk:w,17 E:clover,g,32,25,29
sc-rangers: r f:b ring:w disk:w,16 T:RFC,b,15,35 star:y,1
sc-hearts: h f:c E:heart,w,34,25,29 E:ball,c,12,25,28
sc-aberdeen: r f:r ring:w T:A,w,32,41
sc-hibernian: r f:g ring:w E:harp,G,16,25,20 E:ship,w,15,25,41
sc-dundee-united: r f:o ring:k E:lion,k,30,25,29
gr-olympiacos: r f:r ring:w E:face,w,30,25,29
gr-paok: s f:k E:eagle,w,34,25,28
gr-aek-atenas: s f:y E:eagle,k,34,25,28
gr-panathinaikos: r f:g ring:w E:clover,w,34,25,29
mallorca: q f:r ring:y E:ball,y,12,25,14 T:RCDM,w,11,34 crown:G
girona: r v7:r,w ring:r plate:r T:GFC,w,14,35
oviedo: s f:b E:cross,y,28,25,27 T:RO,w,10,51 crown:G
rayo: s f:w sash:r T:RV,k,14,22 E:needle,r,12,38,44
osasuna: s f:r ring:n E:lion,y,24,25,30 crown:G
getafe: r f:b ring:w cross:w T:GCF,r,12,33
espanyol: r v7:b,w ring:b plate:w T:RCDE,b,11,34 crown:G
alaves: d v5:b,w plate:b T:DA,w,15,35
levante: s v7:m,b chief:y T:LUD,b,13,15 E:bat,k,14,25,38
elche: s f:w band:g,26,9 T:ECF,g,13,21 E:tree,g,16,25,45
nec: s v3:r,g T:NEC,w,16,34 ring:k
fortuna: r f:y ring:g T:FS,g,20,36
goahead: r f:r ring:y E:eagle,y,30,25,27 T:GAE,y,8,47
excelsior: s v5:k,r plate:w T:SBV,k,13,34
cambuur: s f:y E:deer,b,28,25,24 T:SC,b,13,49
telstar: r f:w ring:b E:star,b,22,25,25 T:T,w,9,29
ado: r f:y ring:g E:heron,g,28,25,27
willemii: s h3:r,w,b plate:w T:WII,n,15,34
hoffenheim: s f:b chev:w T:TSG,w,12,20
mainz: r f:r ring:w T:M05,w,16,35
augsburg: s half:r,g chief:w T:FCA,k,13,16 E:clover,w,18,25,36
union: r f:r ring:y E:bear,y,26,25,26 T:UNION,w,8,46
koln: r f:w ring:r E:lamb,r,26,25,22 T:KÖLN,r,10,45
hsv: q f:b dia:w dia2:k E:lozenge,w,12,25,29
elversberg: s v5:w,k plate:w T:SVE,k,13,34
como: r f:b ring:w E:wave,w,24,25,38 T:COMO,w,11,26
udinese: s v5:w,k chev:k T:UC,w,12,18
genoa: s half:r,n E:griffin,y,28,25,30
sassuolo: s v5:g,k plate:g T:US,w,14,34
parma: s f:w pale:k,25,9 band:k,22,9 T:PC,n,11,50 crown:G
cagliari: s half:r,n plate:w T:CAG,n,13,34
lecce: s v7:y,r plate:w E:wolf,k,16,25,30
monza: s f:r chief:w T:ACM,r,13,16 E:sword,w,24,25,38
everton: s f:b E:tower,w,24,25,23 T:EFC,w,11,48
crystalpalace: s f:b E:eagle,r,30,25,22 E:ball,w,14,25,44
nforest: s f:r E:tree,w,30,25,24 E:wave,w,22,25,47
bournemouth: s v5:r,k E:ball,w,16,25,18 T:AFCB,w,11,44
brentford: r f:w ring:r E:bird,k,26,25,29
fulham: s f:w v3:w,k,w T:FFC,r,13,34
sunderland: s v5:r,w chief:k E:ship,w,14,25,12 T:SAFC,k,11,40
leeds: s f:w v3:b,w,y T:LUFC,b,11,33 E:rose,w,12,25,46
coventry: r f:s ring:n E:ball,w,16,25,20 T:CCFC,n,11,42
ipswich: s f:b E:horse,w,30,25,28 ring:r
hull: s f:o E:tigerh,k,30,25,26 ring:k
fr-rc-strasbourg: r f:b ring:w T:RCS,w,15,34 E:heron,r,14,25,46
fr-stade-rennais: s half:r,k E:fleur,w,20,25,20 T:SRFC,w,11,46
fr-paris-fc: r f:n ring:s E:eiffel,s,26,25,25 T:PFC,w,10,48
fr-stade-brestois: s f:r T:SB,w,22,33 T:29,w,12,48
fr-fc-lorient: s f:o E:gull,k,28,25,24 T:FCL,k,12,48
fr-aj-auxerre: r f:w ring:b cross:b T:AJA,b,13,19
fr-angers-sco: r v5:k,w ring:k plate:w T:SCO,k,14,35
fr-le-mans-fc: s f:r chief:y T:72,r,14,16 T:MANS,y,12,38
de-fc-st-pauli: r f:w ring:#6b4a2f E:tower,r,22,25,26 T:1910,k,9,46
it-hellas-verona: s f:b E:dog,y,20,16,26 E:dog,y,20,34,26 T:HVFC,y,11,48
it-cremonese: s v5:r,e T:USC,w,13,34 E:sword,w,14,25,48
br-cruzeiro: r f:b ring:w E:star,w,9,25,14 E:star,w,9,15,24 E:star,w,9,35,24 E:star,w,7,28,31 E:star,w,9,25,42
br-atletico-mineiro: s v5:k,w chief:k T:CAM,w,14,16 star:y,1
br-bahia: r f:b ring:r v3:b,w,r@in T:ECB,k,13,34
br-athletico-paranaense: s f:r sashes:k T:CAP,w,14,20
br-rb-bragantino: r f:w ring:n E:bull,r,28,25,27
br-vasco-da-gama: s f:k sash:w E:cross,r,16,25,29 T:VG,w,9,15
br-coritiba: r f:w ring:g E:globe,g,24,25,29 T:CFC,g,10,33
br-mirassol: s f:y E:sun,g,24,25,22 T:MFC,g,12,47
br-remo: s f:n E:anchor,w,26,25,24 T:CR,w,12,50
br-chapecoense: s f:g T:ACF,w,17,32 band:w,38,3
ar-talleres-de-cordoba: s v5:n,w plate:n T:CAT,w,14,34
ar-lanus: s f:c T:CAL,w,17,34 ring:w
ar-argentinos-juniors: s f:r sash:w T:AAAJ,w,10,16
ar-huracan: r f:w ring:r E:globe,r,22,25,25 T:CAH,r,9,47
ar-belgrano: r f:s ring:k T:B,w,28,39
ar-defensa-y-justicia: s f:y band:g,24,11 T:DYJ,y,10,33 E:bird,g,13,25,14
ar-tigre: s f:b band:r,24,10 T:CAT,w,12,20 T:TIGRE,w,8,46
ar-banfield: s v5:g,w plate:g T:CAB,w,14,34
ar-gimnasia-la-plata: s f:w band:n,24,11 T:GELP,n,11,20 E:wolf,n,14,25,46
ar-union-de-santa-fe: s v7:r,w plate:w T:CAU,r,14,34
pe-adt-tarma: s f:s T:ADT,w,17,32 E:leaf,g,14,25,45
pe-alianza-atletico: s f:w sashl:p T:AAS,p,12,48
pe-los-chankas: s v5:r,y plate:k T:CHK,y,13,34
pe-comerciantes-unidos: s f:p E:horse,w,24,25,22 T:CU,w,13,49
pe-utc-de-cajamarca: s f:#f3e9c8 E:eagle,c,28,25,22 T:UTC,c,13,48
pe-fc-cajamarca: r f:k ring:y E:sun,y,22,25,23 T:FCC,y,11,46
pe-juan-pablo-ii: s half:y,w ring:b E:cross,b,16,25,20 T:JPII,b,11,44
pe-deportivo-moquegua: s f:g chief:w T:CDM,g,13,16 E:sun,y,20,25,36
co-deportivo-pasto: s v3:r,b,y T:DP,w,18,35
co-deportivo-pereira: s half:y,r T:DP,k,16,33 ring:k
co-aguilas-doradas: r f:k ring:y E:eagle,y,32,25,29
co-internacional-de-bogota: r f:b ring:w T:IB,w,20,36
co-fortaleza-ceif: s f:b E:tower,w,24,25,24 T:FCF,r,11,49
co-cucuta-deportivo: s half:r,k T:CD,w,20,35
co-llaneros: r f:y ring:g E:horse,g,28,25,28
co-alianza-valledupar: s v5:y,k plate:y T:AFC,k,13,34
co-jaguares-de-cordoba: s f:s E:puma,g,28,25,25 T:JFC,g,11,49
co-boyaca-chico: s f:b chev:w T:BCH,w,12,18
cl-coquimbo-unido: s v5:y,k E:ship,b,18,25,29 T:CU,k,11,14
cl-nublense: s f:r T:Ñ,w,30,39 ring:w
cl-union-la-calera: s f:r pale:w,25,12 T:ULC,k,11,33
cl-deportes-la-serena: s f:c T:DLS,w,16,32 E:tower,w,14,25,45
cl-deportes-limache: s f:r T:L,w,28,38 ring:k
cl-deportes-concepcion: s f:p E:lion,w,28,25,26 T:DC,w,10,50
cl-universidad-de-concepcion: s f:y T:UdeC,b,13,33 ring:b
uy-montevideo-city-torque: r f:s ring:n E:ship,w,18,25,25 T:MCT,w,10,43
uy-boston-river: s half:g,r T:BR,w,18,34
uy-cerro-largo: s f:b T:CLFC,w,12,32 chief:w
uy-juventud-de-las-piedras: s f:b sash:w T:CAJ,w,11,17
uy-deportivo-maldonado: s v3:r,g,r T:DM,w,17,34
uy-central-espanol: s v5:r,b plate:w T:CEFC,b,11,33
uy-progreso: s v5:y,r plate:y T:CAP,r,13,34
uy-albion: s f:b cross:r T:AFC,w,11,17
ec-macara: s f:s T:M,w,28,38 ring:w
ec-mushuc-runa: s half:g,r E:sun,y,20,25,22 T:MR,w,13,46
ec-libertad-de-loja: s f:o E:bird,w,24,25,22 T:LFC,k,12,47
ec-tecnico-universitario: s f:w sash:r T:TU,r,14,20
ec-guayaquil-city: r f:s ring:n E:anchor,n,22,25,24 T:GCFC,n,9,46
ec-leones-fc: s f:r E:lion,y,32,25,29
ec-manta: r f:s ring:w E:wave,w,24,25,36 T:MFC,w,12,27
py-recoleta-fc: s f:y E:cannon,k,22,25,22 T:RFC,k,12,46
py-rubio-nu: s v5:g,w plate:g T:RÑ,w,15,34
py-san-lorenzo-de-paraguay: s v5:r,b plate:w T:SSL,b,13,34
ve-universidad-central: r f:y ring:n T:UCV,n,15,35
ve-rayo-zuliano: s f:o E:quasar,k,26,25,24 T:RZ,k,13,49
ve-anzoategui-fc: s half:y,b T:AFC,w,14,34
ve-trujillanos: s f:y E:cock,#5a3a22,26,25,24 T:TFC,#5a3a22,11,48
`;
/** Banderas simplificadas de las selecciones. */
export const FLAGS = `
es: h4:r,y,y,r E:tower,r,10,17,30|ar: h3:s,w,s E:sun,G,13,25,29|br: f:g dia:y disk:b,9|fr: v3:b,w,r|en: f:w cross:r|pt: f:r pale:g,10,20 disk:y,8 E:tower,r,9,25,29|de: h3:k,r,y|nl: h3:r,w,b|it: v3:g,w,r|co: h4:y,y,b,r|uy: h7:w,b E:sun,G,18,13,14|mx: v3:g,w,r E:eagle,#6b4a1d,13,25,29
do: quart:n,r cross:w|ec: h4:y,y,b,r E:eagle,k,12,25,26|ve: h3:y,b,r E:star,w,4,17,31 E:star,w,4,25,28 E:star,w,4,33,31|cl: h2:w,r corner:b E:star,w,11,13,16|pe: v3:r,w,r|us: h7:r,w corner:n E:star,w,10,13,16|hr: h3:r,w,b check2:r,w|be: v3:k,y,r|ch: f:r plus:w|dk: f:r nordic:w|tr: f:r E:crescent,w,24,21,29 E:star,w,8,33,29|py: h3:r,w,b E:star,y,8,25,29
no: f:r nordic:w nordic2:n|se: f:b nordic:y|at: h3:r,w,r|pl: h2:w,r|rs: h3:r,b,w E:eagle,w,14,20,25|ua: h2:b,y|sc: f:b saltire:w|gr: h9:b,w corner:b plusc:w|hu: h3:r,w,g|cz: h2:w,r wedge:b|ro: v3:b,y,r|wl: h2:w,g E:dragon,r,32,25,28
ma: f:r E:star,g,24,25,29|sn: v3:g,y,r E:star,g,11,25,29|ng: v3:g,w,g|ci: v3:o,w,g|eg: h3:r,w,k E:eagle,G,13,25,29|dz: half:g,w E:crescent,r,20,25,29 E:star,r,7,30,29|cm: v3:g,r,y E:star,y,11,25,29|gh: h3:r,y,g E:star,k,13,25,29|jp: f:w disk:r,11|kr: f:w disk:r,11 E:wave,b,22,25,29|ir: h3:g,w,r E:leaf,r,12,25,29|au: f:n corner:b plusc:r E:star,w,9,14,42 E:star,w,7,36,18 E:star,w,7,38,38|sa: f:g T:السعودية,w,11,28 E:sword,w,24,25,37
`;

import type { Figure, Honour } from '../types/index.ts';

/**
 * Cómo son de verdad: "nombre|rival|quién le marcó|carisma cuidado|prensa grada vestuario palco|partidos y goles con su país|partidos goles asistencias|títulos|en una línea".
 * Títulos: "letra club años", separados por comas. L liga, C copa, E Champions, A Libertadores, U Europa League, O Conference, W Mundial de Clubes o Intercontinental,
 * M Mundial, S título continental de selecciones, B Balón de Oro, G máximo goleador. Los años son los reales; los totales, redondeados.
 */
const YOUNG = `
Ronaldo Nazário|Romário|Bobby Robson|78 34|74 84 72 70|16 8|140 125 30|C br-cruzeiro 1993,M - 1994,C psv 1996,G psv 1995|Arranca, amaga y deja al portero sentado. La rodilla es lo único que le da miedo.
Lionel Messi|Cristiano Ronaldo|Ronaldinho|36 62|60 86 84 82|17 5|70 25 14|L barca 2005 2006,E barca 2006|Callado, casi tímido. Habla con la zurda y odia que le quiten del campo.
Cristiano Ronaldo|Lionel Messi|Sir Alex Ferguson|80 96|66 76 54 78|32 11|110 18 16|C manutd 2004|El primero en llegar y el último en irse. Quiere ser el mejor y lo dice en voz alta.
Antoine Griezmann|Cristiano Ronaldo|Martín Lasarte|66 70|64 78 80 66|0 0|85 18 9|L sociedad@segunda 2010|Le dijeron que era bajito en seis canteras de Francia. Baila cuando marca y corre por todos.
Neymar|Lionel Messi|Robinho|92 40|72 90 74 78|18 9|160 90 45|C br-santos 2010,A br-santos 2011|Alegría de barrio con focos de estrella: caños, cresta y polémica.
Pelé|Eusébio|Waldemar de Brito|80 72|84 96 88 86|30 34|200 230 60|M - 1958|Campeón del mundo a los diecisiete. Lloró en el hombro de un portero y ya no paró de ganar.
Diego Maradona|Lothar Matthäus|César Luis Menotti|94 26|52 96 86 40|20 8|165 115 50|G ar-argentinos-juniors 1980|Genio y tormenta. La pelota no se mancha; con los directivos no se lleva.
Johan Cruyff|Franz Beckenbauer|Rinus Michels|88 38|60 88 58 48|5 3|85 65 30|L ajax 1966 1967,C ajax 1967,G ajax 1967|Manda, señala y discute. Suele tener razón, y lo sabe.
Zinedine Zidane|Ronaldo Nazário|Rolland Courbis|52 60|62 76 80 74|0 0|70 8 10||Tímido fuera, elegante dentro. Cuando le tocan lo suyo, salta.
Ronaldinho|Thierry Henry|Assis|95 28|82 92 90 64|14 9|110 50 30|S - 1999|Juega riéndose. Los entrenamientos de la mañana no son lo suyo.
Alfredo Di Stéfano|Ferenc Puskás|Adolfo Pedernera|70 74|60 80 66 58|0 0|30 12 8||Corre por todo el campo y exige lo mismo a los demás.
Ferenc Puskás|Alfredo Di Stéfano|Béla Guttmann|76 42|70 86 88 60|12 11|110 90 25||Zurda de cañón y sentido del humor. El vestuario entero le sigue.
Franz Beckenbauer|Johan Cruyff|Zlatko Čajkovski|74 78|76 84 78 88|1 0|35 20 8||Defiende con la cabeza alta y sale jugando. Le llaman Káiser sin que lo pida.
Paolo Maldini|Marco van Basten|Franco Baresi|60 94|74 90 88 90|5 0|85 2 8|L milan 1988|Hijo de capitán. Si tiene que tirarse al suelo, es que ya se ha equivocado.
Franco Baresi|Diego Maradona|Nils Liedholm|48 84|58 88 90 82|0 0|65 1 2|L milan 1979|Pequeño, serio y siempre donde va a caer la pelota.
Roberto Carlos|Luís Figo|Vanderlei Luxemburgo|78 72|66 84 84 70|10 0|70 8 9|L palmeiras 1993|Muslos de velocista y un disparo que dobla la física.
Cafú|Roberto Carlos|Telê Santana|82 92|72 86 92 80|2 0|50 2 7||Dos pulmones de más y una sonrisa que no se quita ni perdiendo.
Carles Puyol|Raúl González|Louis van Gaal|56 88|64 88 94 84|0 0|40 2 1||Se tira de cabeza donde otros no meten el pie. Capitán antes de llevar el brazalete.
Xavi Hernández|Andrea Pirlo|Pep Guardiola|50 82|68 74 86 84|0 0|70 5 12|L barca 1999|Mira dos veces antes de recibir. Le comparan con su ídolo y no se arruga.
Andrés Iniesta|Xavi Hernández|Frank Rijkaard|38 76|70 84 92 86|0 0|35 2 6||Habla bajito y nadie le quita la pelota.
Andrea Pirlo|Xavi Hernández|Carlo Mazzone|44 58|62 70 74 66|0 0|65 8 10||Parece dormido hasta que da el pase que nadie había visto.
Lothar Matthäus|Diego Maradona|Jupp Heynckes|70 82|50 72 54 62|5 0|75 14 9|S - 1980|Motor, disparo y opinión para todo. En el vestuario no cae bien a todos.
Thierry Henry|Ronaldinho|Arsène Wenger|64 78|70 80 72 74|1 0|75 18 12|L fr-as-monaco 1997|Velocista elegante. De extremo se aburre: quiere jugar por dentro.
Marco van Basten|Diego Maradona|Johan Cruyff|50 46|64 80 72 74|5 1|75 65 20|L ajax 1982 1983,C ajax 1983,G ajax 1984|Bailarín de metro ochenta y ocho. Los tobillos avisan.
Luís Figo|Roberto Carlos|Carlos Queiroz|72 76|66 82 70 60|6 0|90 9 16||De la calle de Almada al mundo. Encara, frena y vuelve a encarar.
Eusébio|Pelé|Béla Guttmann|58 74|78 94 86 80|4 2|45 45 10|L pt-sl-benfica 1961,C pt-sl-benfica 1962,E pt-sl-benfica 1962|Llegó con otro nombre para que no se lo quitaran. Humilde hasta que chuta.
George Best|Eusébio|Matt Busby|96 14|80 94 70 54|10 2|95 26 20|L manutd 1965|El quinto Beatle. Regatea defensas y horarios.
Raúl González|Ronaldo Nazário|Jorge Valdano|60 86|74 92 78 84|10 1|125 55 25|L rmadrid 1995 1997|Ni el más rápido ni el más fuerte. El más listo.
Samuel Eto'o|Didier Drogba|Luis Aragonés|74 76|48 80 62 50|15 6|60 20 6||De Duala a Mallorca pasando por mil noes. Nadie le ha regalado nada y responde a todo.
Didier Drogba|Samuel Eto'o|Marc Westerloppe|82 72|66 80 90 70|0 0|40 8 5||Tarda en llegar, pero cuando llega no hay central que le aguante.
Carlos Valderrama|Diego Maradona|Francisco Maturana|76 48|64 92 88 62|0 0|55 5 16||No corre: hace correr la pelota. Todo bien, todo bien.
René Higuita|Hugo Sánchez|Francisco Maturana|97 36|70 90 84 46|0 0|45 1 0||Un portero que regatea. A su entrenador le va a dar algo.
Hugo Sánchez|Raúl González|Bora Milutinović|80 90|44 78 48 60|8 4|70 40 8|L mx-pumas-unam 1977|Remata de primeras y lo celebra con voltereta. Estudia para dentista.
Iker Casillas|Gianluigi Buffon|Vicente del Bosque|62 70|76 92 86 82|3 0|75 0 0|E rmadrid 2000,L rmadrid 2001|Le sacaron de clase para ir a la Champions. Reflejos de gato.
Gianluigi Buffon|Iker Casillas|Nevio Scala|84 80|66 88 90 80|4 0|75 0 0||Debutó con diecisiete y le paró todo al Milan. Grita, ríe y manda.
Romário|Ronaldo Nazário|Bobby Robson|90 12|42 88 50 38|12 6|110 75 14||En el área es un gato. En el entrenamiento, ni está ni se le espera.
Rivaldo|Luís Figo|Carlos Alberto Silva|34 74|46 74 62 60|0 0|80 25 14||Creció con hambre de verdad. Zurda mágica y pocas palabras.
Zico|Diego Maradona|Cláudio Coutinho|66 90|80 94 90 86|0 0|90 40 22||El Pelé blanco. Se queda cada tarde tirando faltas.
Kaká|Ronaldinho|Carlo Ancelotti|58 90|84 88 90 88|10 3|95 38 20|M - 2002|Zancada larga, educación de otro siglo y la mirada al cielo.
Garrincha|Pelé|Gentil Cardoso|88 10|70 98 88 40|1 0|50 25 20||Las piernas torcidas y el regate siempre hacia el mismo lado. Nadie lo para.
Gabriel Batistuta|Hernán Crespo|Marcelo Bielsa|62 82|68 84 78 70|0 0|45 14 4||No le gustaba el fútbol. Le gustaba romper la red.
Dennis Bergkamp|Thierry Henry|Johan Cruyff|40 78|60 80 74 76|0 0|100 45 20|C ajax 1987,L ajax 1990|Frío, exacto, elegante. No sube a un avión.
Zlatan Ibrahimović|Cristiano Ronaldo|Hasse Borg|99 78|58 78 50 52|1 0|60 28 8||Zlatan no hace pruebas. Zlatan llega.
David Beckham|Luís Figo|Sir Alex Ferguson|90 88|90 84 78 78|0 0|45 8 10|L manutd 1996,C manutd 1996|Se queda a tirar cien faltas cada tarde. Las cámaras le siguen a casa.
Eric Cantona|Alan Shearer|Guy Roux|96 40|30 80 60 28|0 0|25 4 3||Poeta con mecha corta. El cuello de la camiseta, siempre arriba.
Alan Shearer|Eric Cantona|Kenny Dalglish|58 84|70 86 84 80|0 0|85 14 8||Levanta el brazo y vuelve a su campo. Goles, sin adornos.
Wayne Rooney|Cristiano Ronaldo|David Moyes|64 44|54 86 84 74|28 11|120 35 18||Un toro de Liverpool que juega como en la calle y no se calla.
Steven Gerrard|Frank Lampard|Gérard Houllier|66 78|72 94 92 86|1 0|45 1 4||Corre, entra, dispara y vuelve. El barrio entero va con él.
Kylian Mbappé|Erling Haaland|Leonardo Jardim|82 84|60 78 56 74|34 13|140 80 45|L fr-as-monaco 2017,L fr-paris-saintgermain 2018 2019,C fr-paris-saintgermain 2018,M - 2018,G fr-paris-saintgermain 2019|Tenía a sus ídolos en la pared y a los dieciocho ya les ganaba.
Erling Haaland|Kylian Mbappé|Ole Gunnar Solskjær|58 94|56 84 82 80|12 7|105 80 18||Come, duerme, marca. Contesta a la prensa con tres palabras.
Luis Suárez|Cristiano Ronaldo|Martín Lasarte|70 70|34 80 78 58|4 1|80 32 14|L uy-nacional 2006|Pelea cada balón como si fuera el último. A veces, demasiado.
Sergio Agüero|Lionel Messi|José Omar Pastoriza|64 56|66 84 82 74|10 3|150 55 25||Kun para todos. Bajito, fuerte y siempre en el sitio.
Sergio Ramos|Zlatan Ibrahimović|Joaquín Caparrós|84 80|56 82 84 70|12 1|90 7 3||Va al choque y al remate con la misma fe. Minuto noventa y tres, su favorito.
Luka Modrić|Andrés Iniesta|Zdravko Mamić|40 86|68 82 88 78|12 2|90 12 14||Aprendió a jugar en el aparcamiento de un hotel, entre refugiados. Nunca se queja.
Manuel Neuer|Iker Casillas|Mirko Slomka|66 86|60 80 80 78|0 0|40 0 0||Portero que también quiere ser líbero.
Teófilo Cubillas|Pelé|Didí|72 82|82 96 88 84|10 4|110 60 25|G pe-alianza-lima 1966|El Nene de Puente Piedra. Le pega con el empeine de fuera y Lima se detiene.
Claudio Pizarro|Gabriel Batistuta|Thomas Schaaf|84 74|74 82 88 76|2 0|75 25 10||De Lima a Bremen con una sonrisa. Remata de todas las maneras.
Jefferson Farfán|Cristiano Ronaldo|Guus Hiddink|80 50|58 84 86 66|12 4|75 25 14|L pe-alianza-lima 2001 2003|La Foquita. Potencia por la banda y baile en la esquina.
Nolberto Solano|David Beckham|Juan Carlos Oblitas|74 70|72 82 92 76|3 0|60 10 14|L pe-sporting-cristal 1991 1994|El Ñol. Toca la trompeta casi tan bien como los tiros libres.
Paolo Guerrero|Zlatan Ibrahimović|Jupp Heynckes|78 72|54 86 74 66|1 0|40 22 5||Pecho, giro y gol. Se fue de niño a Alemania y vuelve cada vez que Perú llama.
`;

/** Los de hoy, con lo que llevan ganado hasta 2025. */
const TODAY = `
Kylian Mbappé|Erling Haaland|Leonardo Jardim|84 84|56 80 60 78|90 52|480 360 130|L fr-as-monaco 2017,L fr-paris-saintgermain 2018 2019 2020 2022 2023 2024,C fr-paris-saintgermain 2018 2020 2021 2024,M - 2018,G fr-paris-saintgermain 2019 2020 2021 2022 2023 2024,G rmadrid 2025|Capitán de Francia y goleador del Madrid. Le falta la Champions y se lo recuerdan cada semana.
Erling Haaland|Kylian Mbappé|Pep Guardiola|56 95|58 88 84 86|45 48|320 280 55|C bvb 2021,L mancity 2023 2024,C mancity 2023,E mancity 2023,G mancity 2023 2024|Come, duerme, marca. Contesta a la prensa con tres palabras.
Lamine Yamal|Vinícius Júnior|Hansi Flick|90 58|72 95 84 88|20 6|110 28 38|L barca 2023 2025,C barca 2025,S - 2024|Aparato en los dientes y desparpajo de patio de colegio. Todo le parece fácil.
Vinícius Júnior|Lamine Yamal|Carlo Ancelotti|86 74|34 84 78 74|42 8|320 110 85|L rmadrid 2020 2022 2024,C rmadrid 2023,E rmadrid 2022 2024,W rmadrid 2022|Le silban en medio mundo y contesta encarando. En su casa le adoran.
Jude Bellingham|Pedri|Carlo Ancelotti|80 84|72 90 82 86|44 6|290 70 60|C bvb 2021,L rmadrid 2024,E rmadrid 2024|Abre los brazos y el estadio se levanta. Manda como si tuviera treinta.
Harry Kane|Erling Haaland|Mauricio Pochettino|50 92|78 90 90 88|108 74|650 440 110|G tottenham 2016 2017 2021,G bayern 2024 2025,L bayern 2025|Doce años esperando un título. Llegó en Alemania.
Lionel Messi|Cristiano Ronaldo|Pep Guardiola|60 80|78 99 92 92|195 114|1100 880 390|L barca 2005 2006 2009 2010 2011 2013 2015 2016 2018 2019,C barca 2009 2012 2015 2016 2017 2018 2021,E barca 2006 2009 2011 2015,W barca 2009 2011 2015,L fr-paris-saintgermain 2022 2023,S - 2021 2024,M - 2022,B barca 2009 2010 2011 2012 2015 2019 2021 2023,G barca 2010 2012 2013 2017 2018 2019 2020 2021|Lo ha ganado todo y sigue jugando porque le gusta.
Cristiano Ronaldo|Lionel Messi|Sir Alex Ferguson|90 99|60 92 76 84|225 143|1290 950 260|L manutd 2007 2008 2009,C manutd 2004,E manutd 2008,W manutd 2008,L rmadrid 2012 2017,C rmadrid 2011 2014,E rmadrid 2014 2016 2017 2018,W rmadrid 2014 2016 2017,L juventus 2019 2020,C juventus 2021,S - 2016,B manutd 2008,B rmadrid 2013 2014 2016 2017,G manutd 2008,G rmadrid 2011 2014 2015,G juventus 2021,G sa-alnassr 2024 2025|Persigue el gol mil. El cuerpo tiene cuarenta y uno; la cabeza, veinte.
Neymar|Lionel Messi|Dorival Júnior|92 30|40 80 82 62|128 79|740 450 280|C br-santos 2010,A br-santos 2011,L barca 2015 2016,C barca 2015 2016 2017,E barca 2015,W barca 2015,L fr-paris-saintgermain 2018 2019 2020 2022 2023,C fr-paris-saintgermain 2018 2020 2021|Volvió a casa a terminar lo que empezó. El talento está; el tobillo, según el día.
Mohamed Salah|Sadio Mané|Jürgen Klopp|66 97|64 95 80 60|105 61|680 330 170|L liverpool 2020 2025,C liverpool 2022,E liverpool 2019,W liverpool 2019,G liverpool 2018 2019 2022 2025|Un país entero mira cada uno de sus partidos.
Robert Lewandowski|Karim Benzema|Jürgen Klopp|58 98|68 86 76 78|160 86|990 700 160|L bvb 2011 2012,C bvb 2012,L bayern 2015 2016 2017 2018 2019 2020 2021 2022,C bayern 2016 2019 2020,E bayern 2020,W bayern 2020,L barca 2023 2025,C barca 2025,G bvb 2014,G bayern 2016 2018 2019 2020 2021 2022,G barca 2023|Una máquina de remate que cuida hasta el orden en que come.
Kevin De Bruyne|Bruno Fernandes|Pep Guardiola|44 66|52 88 80 72|112 33|720 170 290|L mancity 2018 2019 2021 2022 2023 2024,C mancity 2019 2023,E mancity 2023,C be-krc-genk 2009,L be-krc-genk 2011|Ve pases que no existen. Dice lo que piensa, aunque duela.
Luka Modrić|Toni Kroos|Zdravko Mamić|50 97|78 95 95 88|190 28|950 110 170|L rmadrid 2017 2020 2022 2024,C rmadrid 2014 2023,E rmadrid 2014 2016 2017 2018 2022 2024,W rmadrid 2014 2016 2017 2018 2022,B rmadrid 2018|Cuarenta años largos y sigue pidiendo la pelota.
Virgil van Dijk|Erling Haaland|Jürgen Klopp|74 86|76 90 94 84|85 11|650 60 25|L liverpool 2020 2025,C liverpool 2022,E liverpool 2019,W liverpool 2019|Capitán. Le ganas el salto una vez al año.
Thibaut Courtois|Erling Haaland|José Mourinho|60 78|50 88 78 86|105 0|650 0 0|L atletico 2014,C atletico 2013,U atletico 2012,L chelsea 2015 2017,C chelsea 2018,L rmadrid 2020 2022 2024,C rmadrid 2023,E rmadrid 2022 2024,W rmadrid 2018 2022|Dos metros de portero y memoria para las afrentas.
Manuel Neuer|Robert Lewandowski|Jupp Heynckes|64 82|62 90 80 80|124 0|800 0 0|L bayern 2013 2014 2015 2016 2017 2018 2019 2020 2021 2022 2023 2025,C bayern 2013 2014 2016 2019 2020,E bayern 2013 2020,W bayern 2013 2020,M - 2014|Inventó un puesto y lo sigue jugando.
Jan Oblak|Kylian Mbappé|Diego Simeone|40 88|66 95 90 90|75 0|560 0 0|L atletico 2021,U atletico 2018|No grita, no se tira de más. Para.
Emiliano Martínez|Kylian Mbappé|Lionel Scaloni|95 76|40 92 86 60|58 0|330 0 0|S - 2021 2024,M - 2022|Dibu. En los penaltis habla él y falla el otro.
Ousmane Dembélé|Lamine Yamal|Luis Enrique|70 62|72 90 88 90|57 7|430 130 130|C bvb 2017,L barca 2018 2019 2023,C barca 2018 2021,M - 2018,L fr-paris-saintgermain 2024 2025,C fr-paris-saintgermain 2024 2025,E fr-paris-saintgermain 2025,B fr-paris-saintgermain 2025,G fr-paris-saintgermain 2025|Le dieron por perdido por las lesiones y acabó con el Balón de Oro.
Rodri|Pedri|Pep Guardiola|42 80|76 86 90 84|60 4|430 40 45|L mancity 2021 2022 2023 2024,C mancity 2023,E mancity 2023,W mancity 2023,S - 2024,B mancity 2024|Sin tatuajes ni redes. Ordena el partido y vuelve a casa.
Pedri|Jude Bellingham|Hansi Flick|44 76|78 94 92 90|40 5|250 28 25|L barca 2023 2025,C barca 2021 2025,S - 2024|Controla mirando a otro lado. El fútbol le va despacio.
Gavi|Jude Bellingham|Xavi Hernández|58 40|60 94 90 86|28 5|170 11 18|L barca 2023 2025,C barca 2025|Con los cordones sueltos y el corazón fuera. No sabe jugar al setenta.
Raphinha|Vinícius Júnior|Hansi Flick|64 82|70 90 92 86|38 11|420 130 95|L barca 2023 2025,C barca 2025,G barca 2025|Estuvo a punto de irse. Se quedó, le dieron el brazalete y explotó.
Julián Alvarez|Lautaro Martínez|Marcelo Gallardo|48 90|74 90 90 82|48 14|320 140 60|A river 2018,L river 2021,L mancity 2023 2024,C mancity 2023,E mancity 2023,S - 2021 2024,M - 2022|La Araña. Corre como el último y marca como el primero.
Lautaro Martínez|Julián Alvarez|Diego Milito|62 80|56 94 84 88|75 36|430 200 60|L inter 2021 2024,C inter 2022 2023,S - 2021 2024,M - 2022,G inter 2024|El Toro. Capitán que muerde cada balón.
Paulo Dybala|Lautaro Martínez|Massimiliano Allegri|72 48|76 94 88 74|40 4|480 190 95|L juventus 2016 2017 2018 2019 2020,C juventus 2016 2017 2018 2021,M - 2022|La Joya. Zurda de museo y músculos de cristal.
Bukayo Saka|Phil Foden|Mikel Arteta|60 82|82 96 94 92|48 14|290 75 75|C arsenal 2020|El chico de la casa. Falló un penalti y volvió para tirar el siguiente.
Cole Palmer|Phil Foden|Enzo Maresca|74 72|66 95 86 86|13 2|140 50 30|L mancity 2023,O chelsea 2025,W chelsea 2025|Se frota los brazos y no se le mueve una ceja.
Phil Foden|Cole Palmer|Pep Guardiola|50 74|62 88 84 84|47 4|330 105 65|L mancity 2018 2019 2021 2022 2023 2024,C mancity 2019 2023,E mancity 2023|Creció a un kilómetro del estadio y recogía balones en la banda.
Bruno Fernandes|Kevin De Bruyne|Ruben Amorim|66 94|54 92 74 78|82 28|650 190 190|C manutd 2024|No para de protestar ni de correr. Capitán en los días malos.
Achraf Hakimi|Vinícius Júnior|Luis Enrique|70 88|74 92 88 88|88 11|430 60 80|E rmadrid 2018,L inter 2021,L fr-paris-saintgermain 2022 2023 2024 2025,C fr-paris-saintgermain 2024 2025,E fr-paris-saintgermain 2025|Lateral que juega de extremo. Marruecos entero en la espalda.
Khvicha Kvaratskhelia|Ousmane Dembélé|Luciano Spalletti|54 78|66 90 86 88|45 20|260 65 55|L napoli 2023,L fr-paris-saintgermain 2025,C fr-paris-saintgermain 2025,E fr-paris-saintgermain 2025|Medias caídas y regate de otra época.
Federico Valverde|Rodri|Carlo Ancelotti|64 92|76 94 92 90|70 8|340 35 35|L rmadrid 2020 2022 2024,C rmadrid 2023,E rmadrid 2022 2024,W rmadrid 2018 2022|El Halcón. Llega a todas y todavía le queda para chutar.
Luis Díaz|Vinícius Júnior|Jürgen Klopp|70 84|80 94 90 84|65 19|360 110 60|L pt-fc-porto 2020 2022,C pt-fc-porto 2020,C liverpool 2022,L liverpool 2025|De la Guajira al mundo sin dejar de sonreír.
Isco|Dani Ceballos|Manuel Pellegrini|78 50|74 97 88 84|40 13|600 100 90|L rmadrid 2017 2020,E rmadrid 2014 2016 2017 2018 2022,W rmadrid 2014 2016 2017 2018|Le daban por retirado. En Sevilla volvió a bailar.
Gianluigi Donnarumma|Kylian Mbappé|Gianluigi Buffon|52 80|58 82 78 80|75 0|430 0 0|S - 2020,L fr-paris-saintgermain 2022 2023 2024 2025,C fr-paris-saintgermain 2024 2025,E fr-paris-saintgermain 2025|Titular del Milan a los dieciséis. En una tanda, el más tranquilo.
Joshua Kimmich|Rodri|Pep Guardiola|56 94|58 86 78 84|105 10|520 50 130|L bayern 2016 2017 2018 2019 2020 2021 2022 2023 2025,C bayern 2016 2019 2020,E bayern 2020,W bayern 2020|Odia perder hasta en el rondo.
Son Heung-min|Mohamed Salah|Mauricio Pochettino|80 92|90 96 96 92|137 52|700 240 110|U tottenham 2025,G tottenham 2022|El jugador que todos quieren de compañero.
Paolo Guerrero|Hernán Barcos|Jupp Heynckes|76 60|52 88 74 68|128 40|700 230 60|L bayern 2005 2006,C bayern 2005 2006,W br-corinthians 2012,L pe-alianza-lima 2024|El Depredador. Cuarenta y pico y sigue ganando el salto.
Christian Cueva|Paolo Guerrero|Ricardo Gareca|82 14|24 60 70 32|100 16|420 60 65||Aladino. Talento que nadie discute y noches que discuten todos.
James Rodríguez|Luis Díaz|Carlo Ancelotti|74 46|58 88 78 58|122 31|580 140 170|L pt-fc-porto 2011 2012 2013,C pt-fc-porto 2011,U pt-fc-porto 2011,L rmadrid 2017,E rmadrid 2016 2017,W rmadrid 2014 2016,L bayern 2018 2019,C bayern 2019,G - 2014|Aquella volea de 2014 le sigue a todas partes. Con Colombia, siempre es el diez.
Ángel Di María|Lionel Messi|Miguel Ángel Russo|56 84|70 98 92 88|145 31|900 190 300|L pt-sl-benfica 2010,L rmadrid 2012,C rmadrid 2011 2014,E rmadrid 2014,L fr-paris-saintgermain 2016 2018 2019 2020 2022,C fr-paris-saintgermain 2016 2017 2018 2020 2021,S - 2021,M - 2022|Fideo. Marca en las finales y volvió al barrio cuando pudo.
`;

const TYPE: Record<string, readonly [Honour['type'], string | null]> = {
  L: ['liga', ''], C: ['copa', 'copa'], E: ['continental', 'europa'], A: ['libertadores', 'libertadores'], U: ['europa-league', 'uel'], O: ['conference', 'uecl'], W: ['mundial-clubes', 'clubes'],
  M: ['seleccion', 'mundial'], S: ['seleccion', 'continental'], B: ['balon-de-oro', null], G: ['bota-de-oro', ''],
};
const pair = (text: string): number[] => text.split(' ').map(Number);
function read(row: string, shift: number): Figure {
  const [name, rival, mentor, nature, rel, caps, stats, titles, text] = row.split('|') as [string, string, string, string, string, string, string, string, string];
  const [charisma, care] = pair(nature) as [number, number];
  const [press, fans, dressingRoom, board] = pair(rel) as [number, number, number, number];
  const [games, scored] = pair(caps) as [number, number];
  const [appearances, goals, assists] = pair(stats) as [number, number, number];
  const honours = titles ? titles.split(',').flatMap((t) => {
    const [kind, where, ...years] = t.split(' ') as [string, string, ...string[]];
    const [club, league] = where.split('@') as [string, string?];
    const [type, competition] = TYPE[kind]!;
    return years.map((y) => ({ type, competitionId: type === 'liga' || type === 'bota-de-oro' ? league ?? null : competition, clubId: club === '-' ? null : club, year: Number(y) + shift }));
  }) : [];
  return { name, rival, mentor, text, charisma, care, relations: { press, fans, dressingRoom, board }, caps: games, scored, stats: { appearances, goals, assists }, honours };
}
const rows = (text: string): string[] => text.trim().split('\n');
/** Año en que cada leyenda cumplió los veinte: sus títulos de entonces se cuentan desde el tuyo. */
const TWENTY: Record<string, number> = {
  'Ronaldo Nazário': 1996, 'Lionel Messi': 2007, 'Cristiano Ronaldo': 2005, 'Antoine Griezmann': 2011, Neymar: 2012, Pelé: 1960, 'Diego Maradona': 1980, 'Johan Cruyff': 1967, Ronaldinho: 2000, 'Paolo Maldini': 1988, 'Franco Baresi': 1980,
  'Roberto Carlos': 1993, 'Xavi Hernández': 2000, 'Lothar Matthäus': 1981, 'Thierry Henry': 1997, 'Marco van Basten': 1984, Eusébio: 1962, 'George Best': 1966, 'Raúl González': 1997, 'Hugo Sánchez': 1978, 'Iker Casillas': 2001, Kaká: 2002,
  'Dennis Bergkamp': 1990, 'David Beckham': 1996, 'Kylian Mbappé': 2019, 'Luis Suárez': 2007, 'Teófilo Cubillas': 1969, 'Jefferson Farfán': 2004, 'Nolberto Solano': 1995,
};
const index = (list: Figure[]): Record<string, Figure> => Object.fromEntries(list.map((f) => [f.name, f]));
/** Con veinte años. El curso que empieza es el de 2026. */
export const YOUNG_FIGURES = index(rows(YOUNG).map((r) => read(r, 2026 - (TWENTY[r.split('|')[0]!] ?? 2026))));
export const FIGURES = index(rows(TODAY).map((r) => read(r, 0)));

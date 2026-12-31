import type { Look } from '../types/index.ts';

/** Peinado y tono de algunas figuras, en bloques. "piel pelo color [barba complexión accesorio]: nombres". Manda la última línea que nombre a alguien. */
const TEXT = `
4 1 0: Kylian Mbappé, Aurélien Tchouaméni, Ibrahima Konaté, Antonio Rüdiger, Jeremie Frimpong, Marcus Thuram, Marc Guéhi, William Saliba, Dayot Upamecano, Moisés Caicedo, Bukayo Saka, Alexander Isak, Ollie Watkins, Kobbie Mainoo, Bryan Mbeumo
3 1 0: Jude Bellingham, Gabriel Magalhães, Raphinha, Karim Adeyemi, Jonathan Tah, Jurriën Timber, Reece James, Trent Alexander-Arnold, Morgan Rogers, Éder Militão, Gabriel Jesus, João Pedro, Matheus Cunha, Jules Koundé, Endrick
4 3 0: Vinícius Júnior, Eberechi Eze, Alejandro Balde
3 3 4: Lamine Yamal
5 1 0: Randal Kolo Muani, Nicolas Jackson, Amadou Onana, Victor Osimhen
4 4 0: Eduardo Camavinga, Michael Olise, Jérémy Doku, Serge Gnabry, Alphonso Davies
3 4 0: Désiré Doué, Rayan Cherki, Xavi Simons, Jamal Musiala, Rodrygo
0 5 4: Erling Haaland
0 1 3: Joshua Kimmich, Florian Wirtz, Micky van de Ven, Nico Schlotterbeck, Anthony Gordon, Martin Ødegaard, Frenkie de Jong, Rasmus Højlund, Viktor Gyökeres, Benjamin Šeško, Scott McTominay, Joško Gvardiol, Manuel Neuer, Dean Huijsen
0 1 4: Dani Olmo, Conor Gallagher, Emile Smith Rowe
0 1 5: Kevin De Bruyne
1 1 1: Pedri, Rodri, Federico Valverde, Bernardo Silva, Bruno Fernandes, Vitinha, João Neves, Rúben Dias, Pau Cubarsí, Fermín López, Eric Garcia, Martín Zubimendi, Unai Simón, Pablo Barrios, Lautaro Martínez, Nicolò Barella, Sandro Tonali, Federico Dimarco, Alessandro Bastoni, Thibaut Courtois, Jan Oblak, Declan Rice, Kai Havertz, Dominik Szoboszlai, Kenan Yıldız, Hakan Çalhanoğlu, Christian Pulisic, David Raya, Joan Garcia, João Cancelo, Brahim Díaz
0 5 1: Marc Cucurella
1 2 1: Arda Güler, Gavi, Julián Alvarez, Enzo Fernández, Álex Baena, Paulo Dybala, Cristian Romero, Isco, Mikel Oyarzabal
1 1 5: Alexis Mac Allister
4 5 0: Virgil van Dijk, Tijjani Reijnders
4 3 4: Nico Williams, Antoine Semenyo, Rafael Leão
1 5 1: Luka Modrić, Jack Grealish
0 0 0: Gianluigi Donnarumma
3 5 0: Luis Díaz, Ryan Gravenberch
1 1 2 1 1: Lionel Messi
2 15 0 0 2 1: Cristiano Ronaldo
3 7 0 4: Neymar
4 0 0 2 0: Kylian Mbappé, Ousmane Dembélé
3 13 4 0 4: Lamine Yamal
4 9 0 0 0: Vinícius Júnior
3 7 0 4 2: Jude Bellingham
0 10 4 0 2: Erling Haaland
0 7 3 4 0: Harry Kane
0 1 5 1 0: Kevin De Bruyne
2 12 0 1 0: Mohamed Salah
1 17 2 4 4 2: Luka Modrić
4 10 0 1 2: Virgil van Dijk
0 1 2 1 2: Thibaut Courtois
1 1 1 1 2: Jan Oblak
0 1 4 0 2: Manuel Neuer
1 7 6 1 2: Emiliano Martínez
1 7 1 4 2 1: Rodri
1 13 0 0 4: Pedri
1 12 1 0 1: Gavi
3 1 0 4 4: Raphinha
1 7 1 4 1: Julián Alvarez, Lautaro Martínez
1 7 1 1 0: Paulo Dybala, Federico Valverde, Isco
4 7 0 4 0: Bukayo Saka, Achraf Hakimi
3 1 0 0 2: Cole Palmer
0 7 3 0 1: Phil Foden
1 1 1 1 0: Bruno Fernandes, Robert Lewandowski
1 17 1 4 0 2: Khvicha Kvaratskhelia
3 9 0 2 0: Luis Díaz
2 13 0 0 0: Son Heung-min
3 0 0 1 2: Paolo Guerrero
3 7 0 2 1: Christian Cueva
2 7 0 4 0: James Rodríguez
1 1 1 0 4 1: Ángel Di María
`;
/** Barba, complexión y accesorio van detrás y pueden faltar. */
export function lookCode(code: string): Look {
  const [skin, hair, hairColor, beard, build, extra] = code.trim().split(' ').map(Number) as [number, number, number, number?, number?, number?];
  return { skin, hair, hairColor, ...(beard === undefined ? {} : { beard }), ...(build ? { build } : {}), ...(extra ? { extra } : {}) };
}
export const LOOKS: Record<string, Look> = Object.fromEntries(TEXT.trim().split('\n').flatMap((line) => {
  const [code, names] = line.split(':') as [string, string];
  const look = lookCode(code);
  return names.split(',').map((n) => [n.trim(), look]);
}));

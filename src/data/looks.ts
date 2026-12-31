import type { Look } from '../types/index.ts';

/** Peinado y tono de algunas figuras, en bloques. "piel pelo color: nombres". */
const TEXT = `
4 1 0: Kylian Mbappé, Aurélien Tchouaméni, Ibrahima Konaté, Antonio Rüdiger, Jeremie Frimpong, Marcus Thuram, Marc Guéhi, William Saliba, Dayot Upamecano, Moisés Caicedo, Bukayo Saka, Alexander Isak, Ollie Watkins, Kobbie Mainoo, Bryan Mbeumo
3 1 0: Jude Bellingham, Gabriel Magalhães, Raphinha, Karim Adeyemi, Jonathan Tah, Jurriën Timber, Reece James, Trent Alexander-Arnold, Morgan Rogers, Éder Militão, Gabriel Jesus, João Pedro, Matheus Cunha, Jules Koundé, Endrick
4 3 0: Vinícius Júnior, Eberechi Eze, Alejandro Balde
3 3 4: Lamine Yamal
5 1 0: Randal Kolo Muani, Nicolas Jackson, Amadou Onana, Victor Osimhen
4 4 0: Eduardo Camavinga, Michael Olise, Jérémy Doku, Serge Gnabry, Alphonso Davies
3 4 0: Désiré Doué, Rayan Cherki, Xavi Simons, Jamal Musiala, Rodrygo
0 5 4: Erling Haaland
0 1 3: Harry Kane, Cole Palmer, Joshua Kimmich, Florian Wirtz, Micky van de Ven, Nico Schlotterbeck, Anthony Gordon, Martin Ødegaard, Frenkie de Jong, Rasmus Højlund, Viktor Gyökeres, Benjamin Šeško, Scott McTominay, Joško Gvardiol, Manuel Neuer, Dean Huijsen
0 1 4: Dani Olmo, Phil Foden, Conor Gallagher, Emile Smith Rowe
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
`;
export const LOOKS: Record<string, Look> = Object.fromEntries(TEXT.trim().split('\n').flatMap((line) => {
  const [code, names] = line.split(':') as [string, string];
  const [skin, hair, hairColor] = code.split(' ').map(Number) as [number, number, number];
  return names.split(',').map((n) => [n.trim(), { skin, hair, hairColor }]);
}));

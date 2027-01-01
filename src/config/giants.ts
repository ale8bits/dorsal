/** El peso del escudo: a los grandes les cuesta menos ganar cuando no toca jugar en el campo, y con los años no se hunden. En puntos de nivel. */
const rank = (points: number, ids: string): [string, number][] => ids.split(' ').map((id) => [id, points]);
export const GIANTS: Record<string, number> = Object.fromEntries([
  ...rank(2, 'rmadrid barca bayern mancity liverpool arsenal fr-paris-saintgermain inter juventus milan psv ajax pt-sl-benfica pt-sporting-cp pt-fc-porto tr-galatasaray tr-fenerbahce sc-celtic sc-rangers gr-olympiacos boca river flamengo palmeiras'),
  ...rank(2, 'america pe-universitario-de-deportes pe-alianza-lima pe-sporting-cristal uy-penarol uy-nacional cl-colocolo cl-universidad-de-chile co-atletico-nacional co-millonarios ec-liga-de-quito ec-barcelona-de-guayaquil py-olimpia py-cerro-porteno ve-deportivo-tachira ve-caracas-fc do-cibao-fc alhilal sa-alnassr'),
  ...rank(1, 'atletico chelsea manutd tottenham bvb leverkusen napoli roma fr-olympique-de-marseille fr-olympique-lyonnais fr-as-monaco feyenoord tr-besiktas gr-aek-atenas gr-panathinaikos gr-paok ar-racing-club ar-independiente ar-san-lorenzo br-sao-paulo br-corinthians br-santos br-gremio br-cruzeiro'),
  ...rank(1, 'mx-tigres-uanl mx-rayados-de-monterrey mx-chivas-de-guadalajara mx-cruz-azul co-america-de-cali co-junior-de-barranquilla cl-universidad-catolica ec-independiente-del-valle ec-emelec py-libertad sa-alittihad sa-alahli-de-yeda miami hr-dinamo-zagreb hr-hajduk-split be-club-brugge be-rsc-anderlecht ch-fc-basel ch-young-boys dk-fc-kbenhavn dk-fc-midtjylland'),
]);
/** Cada curso, cuánto tira de cada club su nivel de siempre (0–1). */
export const ROOTS = 0.3;
/** Lo que suma el escudo de un club a su nivel. */
export const crestOf = (id: string): number => GIANTS[id] ?? 0;

import { BALANCE_CONFIG } from '../config/balance.ts';
import { memoryOf } from '../engine/career/memory.ts';
import { levelOf, partnerOf } from '../engine/career/partner.ts';
import { clubOf } from '../engine/career/world.ts';
import type { CareerState } from '../types/index.ts';
import { clubView } from './views.ts';

const PARTNER = ['te busca cuando puede', 'os encontráis sin miraros', 'jugáis de memoria'];
const KID = { cantera: 'en la cantera del {club}', contigo: 'juega contigo en el {club}', rival: 'se fue con tu rival, al {club}', lejos: 'juega en el {club}', retirado: 'ya colgó las botas' } as const;
const WHAT = { goles: 'goles', participar: 'goles o asistencias', victorias: 'victorias', ceros: 'portería a cero' } as const;
export function memoryView(st: CareerState) {
  const m = memoryOf(st);
  const p = m.pledge;
  const f = m.friend;
  const kid = st.protege?.advice ? st.protege : null;
  const partner = partnerOf(st);
  const level = partner ? levelOf(partner) : 0;
  const club = clubOf(st, st.player.clubId);
  const { squad } = club;
  return {
    pledge: p && { text: `Prometiste ${p.need} ${WHAT[p.kind]} ${p.to === 'dt' ? 'al DT' : `a ${p.who}`}`, state: `${Math.min(p.done, p.need)} de ${p.need} · quedan ${p.left} ${p.left === 1 ? 'partido' : 'partidos'}${st.player.injury ? ' · en espera por tu lesión' : ''}` },
    partner: partner && level ? { name: partner.name, look: { ...(squad.find((q) => q.id === partner.id)?.look ?? { skin: 2, hair: 1, hairColor: 0 }), boots: 0 }, club: clubView(club), level, text: PARTNER[level - 1]!, games: partner.games, links: partner.links } : null,
    protege: kid ? { name: kid.name, look: { ...kid.look, boots: 0 }, club: clubView(clubOf(st, kid.clubId)), ovr: kid.ovr, potential: kid.potential, text: KID[kid.state].replace('{club}', clubOf(st, kid.clubId).identity.name), age: kid.age, position: kid.position, trust: kid.state === 'cantera' ? (kid.bond >= 70 ? 'te adora' : kid.bond >= 52 ? 'confía en ti' : kid.bond >= 30 ? 'todavía duda de ti' : 'se está alejando') : '' } : null,
    friend: f && { name: f.name, look: { ...f.look, boots: 0 }, club: clubView(clubOf(st, f.clubId)), here: f.clubId === st.player.clubId, bond: Math.round(f.bond) },
    mentor: m.mentor && { name: m.mentor.name, club: clubOf(st, m.mentor.clubId).identity.name, here: m.mentor.clubId === st.player.clubId },
    kept: m.kept, broken: m.broken, diary: m.diary, pledgeMatches: BALANCE_CONFIG.memory.pledge.matches,
  };
}

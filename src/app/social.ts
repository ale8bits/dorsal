import { FANS, POSTS, REPLIES } from '../data/social.ts';
import { adPay, socialOf } from '../engine/career/social.ts';
import type { CareerState, PostKind } from '../types/index.ts';
import { euros } from './labels.ts';

export function people(n: number): string {
  return n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} M` : n >= 1e4 ? `${Math.round(n / 1e3)} mil` : Math.round(n).toLocaleString('es');
}
export function socialView(st: CareerState) {
  const s = socialOf(st);
  const surname = st.player.name.split(' ').at(-1)!;
  return {
    followers: people(s.followers), change: `${s.change >= 0 ? '+' : '−'}${people(Math.abs(s.change))}`, up: s.change >= 0, heat: Math.round(s.heat), posted: s.posted ? POSTS[s.posted].name : null,
    posts: (Object.keys(POSTS) as PostKind[]).map((id) => ({ id, ...POSTS[id], price: id === 'anuncio' ? `+${euros(adPay(st))}` : '' })),
    feed: s.feed.map((r) => ({ who: FANS[r.fan % FANS.length]!, text: REPLIES[r.id][r.line % REPLIES[r.id].length]!.replace('{n}', surname), likes: people(r.likes), tone: r.tone })),
  };
}

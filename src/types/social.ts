export type PostKind = 'humilde' | 'grada' | 'pique' | 'anuncio';
export type ReplyId = 'gol' | 'crack' | 'mal' | 'normal' | 'victoria' | 'derrota' | 'asistencia' | 'roja' | 'banquillo' | 'pique-bien' | 'pique-mal' | 'grada' | 'humilde' | 'anuncio' | 'anuncio-mal';
/** Un mensaje de la afición. El texto vive en /data; aquí, cuál y de quién. */
export interface Reply { id: ReplyId; line: number; fan: number; likes: number; tone: 1 | 0 | -1 }
export interface Social {
  followers: number;
  /** Seguidores ganados o perdidos desde la última fecha. */
  change: number;
  feed: Reply[];
  /** Una publicación por fecha. */
  posted: PostKind | null;
  /** 0–100: con ruido alto los patrocinadores se marchan. */
  heat: number;
}

/** len = how many screens the scene stays pinned. */
export const CHAPTERS = [
  { id: 'start', name: 'البداية', len: 1.4 },
  { id: 'approach', name: 'برج المملكة', len: 3.4 },
  { id: 'gate', name: 'العبور', len: 2.2 },
  { id: 'road', name: 'طريق الملك فهد', len: 2.6 },
  { id: 'skyline', name: 'الأفق الجديد', len: 2.4 },
  { id: 'about', name: 'عن الرياض', len: 2.2 },
  { id: 'history', name: 'التاريخ', len: 3.4 },
  { id: 'people', name: 'السكان', len: 2.8 },
  { id: 'area', name: 'المساحة', len: 2 },
  { id: 'landmarks', name: 'المعالم', len: 2.4 },
  { id: 'future', name: 'المستقبل', len: 4 },
  { id: 'end', name: 'الختام', len: 1 },
] as const;
export const N = CHAPTERS.length;

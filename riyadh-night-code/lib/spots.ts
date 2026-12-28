export type Spot = { id: string; name: string; fact: string; note: string; at: [number, number, number]; r: number; yaw: number; pitch: number };
export const SPOTS: Spot[] = [
  { id: 'kingdom', name: 'برج المملكة', fact: '302 م', note: 'فتحته قوس مقلوب، وفوقه جسر معلّق يشوف منه الزائر الرياض كلها.', at: [0, 178, 0], r: 560, yaw: -.2, pitch: .12 },
  { id: 'faisaliah', name: 'برج الفيصلية', fact: '267 م', note: 'أربعة أعمدة تلتقي في القمة، وتحتها كرة زجاجية ذهبية.', at: [250, 145, 300], r: 430, yaw: 2.5, pitch: .14 },
  { id: 'kafd', name: 'المركز المالي (كافد)', fact: '385 م', note: 'ارتفاع برج صندوق الاستثمارات العامة، أعلى أبراج الحي.', at: [170, 165, -3850], r: 860, yaw: -2.2, pitch: .2 },
  { id: 'masmak', name: 'قصر المصمك', fact: '1902', note: 'حصن من الطين. من هنا استعاد الملك عبدالعزيز الرياض.', at: [1300, 8, 3300], r: 105, yaw: .45, pitch: .16 },
];

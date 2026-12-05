import generated from './photos.generated.json';

/** Credit data written by scripts/fetch-refs.mjs from each image's Wikimedia Commons page. */
export interface PhotoMeta {
  width: number;
  height: number;
  licence: string;
  licenceUrl?: string;
  author: string;
  credit: string;
  title: string;
  page: string;
}
export interface LessonPhoto extends PhotoMeta {
  id: string;
  src: string;
  /** What to look at, in the lesson's own words. */
  caption: string;
}

const META = generated as Record<string, PhotoMeta>;

/** Which real-world images each lesson shows, and what each one is there to teach. */
export const PHOTO_USE: Record<string, { id: string; caption: string }[]> = {
  'u2-l3': [{ id: 'billiard-balls', caption: 'Real spheres: the light side, the soft turn into shade, and a small dark patch where each ball meets the table.' }],
  'u3-l1': [{ id: 'aldrin', caption: 'One light source, the sun. Every shadow in the picture falls the same way, away from it.' }],
  'u3-l2': [{ id: 'billiard-balls', caption: 'Find the contact shadow under each ball, then the longer cast shadow beyond it.' }],
  'u4-l1': [{ id: 'bridgman-1', caption: 'Bridgman built each head as a box around a ball, then cut planes into it. Notice the centre line and brow line on every one.' }],
  'u4-l3': [
    { id: 'bridgman-1', caption: 'The same head from five angles. The box turns, and the centre line and brow line turn with it. Rebuild them for each view.' },
    { id: 'durer-head-side', caption: 'Dürer measured the head with guide lines too. Compare the front and side views to see how the features slide across the form.' },
    { id: 'durer-head-rear', caption: 'Seen from behind, the construction is the same: a ball with flat sides and a centre line wrapped around it.' },
  ],
  'u5-l1': [{ id: 'vitruvian', caption: 'Leonardo measured the figure in units of the head and the face. Your seven-head ruler does the same job.' }],
  'u5-l2': [{ id: 'vitruvian', caption: 'Landmarks check each other: the arms, hips and knees line up with the guide lines.' }],
  'u5-l3': [{ id: 'bridgman-2', caption: 'Feet are wedges and blocks, about the length of the head. Bridgman draws the heel, arch and toes as separate simple masses.' }],
  'u6-l1': [{ id: 'hokusai-bathing', caption: 'Hokusai, the artist whose sketchbooks gave manga its name. Each figure has one clear flowing line.' }],
  'u6-l2': [{ id: 'muybridge-walk', caption: 'Muybridge photographed a walk frame by frame. The shoulders and hips tilt against each other in every frame.' }],
  'u6-l3': [{ id: 'muybridge-walk', caption: 'Drop a line from the neck in each frame: it lands on the foot that carries the weight.' }],
  'u6-l4': [{ id: 'hokusai-bathing', caption: 'Simple forms along one line of action are enough to show a figure diving, reaching or bathing.' }],
  'u7-l3': [
    { id: 'aldrin', caption: 'Three big value shapes: a white suit, a mid-grey ground and a black sky. Detail comes later.' },
    { id: 'great-wave', caption: 'A woodblock print is a few flat values: paper, one light blue, one dark. The wave reads at a glance.' },
  ],
  'u8-l1': [{ id: 'itten-wheel', caption: 'A colour wheel: complements sit across from each other, analogous hues side by side.' }],
  'u8-l3': [{ id: 'great-wave', caption: 'Flat colour with crisp shapes and no blending, the same look as cel shading.' }],
};

export function photosFor(lessonId: string): LessonPhoto[] {
  return (PHOTO_USE[lessonId] ?? []).flatMap(({ id, caption }) => {
    const m = META[id];
    return m ? [{ ...m, id, caption, src: `refs/${id}.webp` }] : [];
  });
}

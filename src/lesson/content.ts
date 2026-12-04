export interface Reference {
  source: string;
  author: string;
  takeaway: string;
}
export interface LessonContent {
  /** Numbered notes that match the red markers on the annotated example. */
  notes: string[];
  refs: Reference[];
}


export const CONTENT: Record<string, LessonContent> = {
  'u1-l1': {
    notes: [
      'Plant the start and end dots first. They are your target, not a cage.',
      'The good line leaves the first dot and lands near the second in one pass.',
      'The shaky line has the right endpoints but wobbles. It was drawn slowly, from the wrist.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 1: Lines', author: 'Uncomfortable', takeaway: 'Rehearse the stroke in the air, then commit at speed. Confidence matters more than a perfect landing.' },
    ],
  },
  'u1-l2': {
    notes: [
      'A curve is easiest to plan with a middle dot as well as two ends.',
      'The arc is smooth: it bends gradually and never changes direction suddenly.',
      'A kink appears when you pause halfway or draw in two pieces.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 1: Lines', author: 'Uncomfortable', takeaway: 'The same ghosting routine works for curves. Keep your arm moving through the whole stroke.' },
    ],
  },
  'u1-l3': {
    notes: [
      'An even ellipse is symmetrical about both its long and short axes.',
      'The long axis (major) and short axis (minor) cross at the centre.',
      'An egg shape bulges on one side. Watch for it when you close the loop.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 1: Ellipses', author: 'Uncomfortable', takeaway: 'Draw ellipses by ghosting the loop, then going round two or three times without lifting.' },
    ],
  },
  'u1-l4': {
    notes: [
      'Facing you, the ellipse is a full circle.',
      'Tilt the form away and the ellipse flattens.',
      'Edge-on, it becomes a thin sliver. The contour line wraps around the form.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 1: Ellipses', author: 'Uncomfortable', takeaway: 'Contour ellipses sit on a form like a ring. The more it turns away, the thinner the ring.' },
    ],
  },
  'u2-l1': {
    notes: [
      'Parallel edges aim toward a shared point in the distance, so they slowly converge.',
      'Start from the corner closest to you. Three edges meet there.',
      'Draw the hidden edges as dashes so you can check the box makes sense.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 2: Boxes', author: 'Uncomfortable', takeaway: 'Treat the box as solid. Every edge that you cannot see still exists, so draw it through.' },
    ],
  },
  'u2-l2': {
    notes: [
      'At 10° the side face is narrow and the front face does most of the work.',
      'At 40° the two visible faces are about equal.',
      'At 70° the box has turned mostly toward its other side.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 2: Rotated boxes', author: 'Uncomfortable', takeaway: 'Turn the box in small steps. Compare every edge with its neighbours to check they still point to the same distance.' },
    ],
  },
  'u2-l3': {
    notes: [
      'The horizontal contour wraps around the middle of the sphere.',
      'A second contour turned 90° makes the surface readable.',
      'Where the two contours cross, the surface faces you directly.',
    ],
    refs: [
      { source: 'Proko, Drawing basics: form', author: 'Stan Prokopenko', takeaway: 'Contour lines wrap around a form and show its direction. Treat each as a slice through it.' },
    ],
  },
  'u2-l4': {
    notes: [
      'The near end is the largest, fullest ellipse.',
      'The far end is rounder than the near one. Hidden parts of its edge stay dashed.',
      'Two straight lines join the ends. They are tangent to both ellipses.',
    ],
    refs: [
      { source: 'Drawabox, Lesson 2: Cylinders', author: 'Uncomfortable', takeaway: 'Keep both ellipses aimed along the same axis. The far end is slightly rounder than the near one.' },
    ],
  },
  'u2-l5': {
    notes: [
      'Build the torso first as a simple box, then hang everything else off it.',
      'The head is a sphere that sits on top of the torso box.',
      'Arms are cylinders. Each starts where the torso side ends.',
      'Mark contact points on the ground to decide where each form touches the floor.',
    ],
    refs: [
      { source: 'Proko, Figure basics: construction', author: 'Stan Prokopenko', takeaway: 'Build a character from simple 3D forms, and place each one before adding detail.' },
    ],
  },
  'u3-l1': {
    notes: [
      'Light comes from one direction. The arrow shows where it starts.',
      'The terminator is the line where lit surface turns to shade.',
      'The cast shadow falls opposite to the light, on the ground.',
    ],
    refs: [
      { source: 'Proko, Elements of light and shadow', author: 'Stan Prokopenko', takeaway: 'Pick one light direction before you shade anything. Every shadow follows from it.' },
    ],
  },
  'u3-l2': {
    notes: [
      'The lit side is the brightest part of the form.',
      'The cast shadow lies on the ground, away from the light.',
      'The darkest point is the contact shadow, where the sphere touches the ground.',
    ],
    refs: [
      { source: 'Proko, Elements of light and shadow', author: 'Stan Prokopenko', takeaway: 'The core shadow sits inside the form. The cast shadow lands on other surfaces. They are different things.' },
    ],
  },
  'u3-l3': {
    notes: [
      'Highlight and light: the plain, brightest area faces the light.',
      'Halftone is the soft band between light and shadow.',
      'The core shadow is the darkest band on the form.',
      'Reflected light is a faint lift near the edge on the shadow side.',
    ],
    refs: [
      { source: 'Proko, Shading basics', author: 'Stan Prokopenko', takeaway: 'Shade in order: light, halftone, core shadow, reflected light, then cast shadow. Keep the reflected light darker than the lit side.' },
    ],
  },
  'u3-l4': {
    notes: [
      'One light for the whole scene.',
      'Each form gets its own light, halftone and core shadow.',
      'Every form casts a shadow in the same direction.',
      'Curved forms like cylinders shade smoothly. Flat faces shade in blocks.',
    ],
    refs: [
      { source: 'Proko, Shading basics', author: 'Stan Prokopenko', takeaway: 'Shade each form separately with the same light. Flat sides take one tone each; curved sides blend across the form.' },
    ],
  },
};

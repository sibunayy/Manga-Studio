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
  'u4-l1': {
    notes: [
      'The centre line runs down the middle of the face. It shows which way the head is facing.',
      'The brow line wraps around the ball at its middle. Features hang below it.',
      'Slicing a flat side off each edge gives you the plane where the ears will sit.',
      'The chin sits on the centre line. The jaw lines run from the cuts down to it.',
    ],
    refs: [
      { source: 'Proko, How to Draw the Head: Front View', author: 'Stan Prokopenko', takeaway: 'Start with a ball and cut the sides off. Every feature is then placed relative to the centre line and the brow line.' },
    ],
  },
  'u4-l2': {
    notes: [
      'The hairline, brow, nose line and chin are four lines with three equal gaps.',
      'The eye line sits just below the brow. The eyes are one eye-width apart, however big you draw them.',
      'The mouth sits about a third of the way from the nose line to the chin.',
      'The ear spans from the brow line to the nose line and sits on the flat side of the head.',
    ],
    refs: [
      { source: 'Proko, How to Draw the Head: Front View', author: 'Stan Prokopenko', takeaway: 'Divide the face into equal thirds first. The features then fall into place along the same guidelines.' },
    ],
  },
  'u4-l3': {
    notes: [
      'The centre line has slid toward the side the face is turning to. It is no longer in the middle of the circle.',
      'The flat side facing you shows as an oval. It gets bigger as the head turns.',
      'The ear sits on the flat side, a little behind the middle of the head.',
      'The eye on the far side is narrower, because that side of the face turns away.',
    ],
    refs: [
      { source: 'Proko, How to Draw the Head from Any Angle', author: 'Stan Prokopenko', takeaway: 'The ball turns and the centre line, brow line and flat sides turn with it. Rebuild them for each angle rather than copying the front view.' },
    ],
  },
  'u4-l4': {
    notes: [
      'The ribcage is an egg-shaped form. It is the biggest part of the torso.',
      'The pelvis is a smaller, boxier form below it. It tilts separately from the ribcage.',
      'Joints are circles. Draw the limb forms so they meet at the joint circles.',
      'The spine line links the head, ribcage and pelvis so the stack stays balanced.',
    ],
    refs: [
      { source: 'Proko, Figure Drawing Fundamentals', author: 'Stan Prokopenko', takeaway: 'Break the body into simple forms and place each one before adding detail. The ribcage and pelvis come first.' },
    ],
  },
  'u5-l1': {
    notes: [
      'The ruler is seven heads of equal height stacked down the page. Measure everything against it.',
      'The crotch sits about half way down the figure, at three and a half heads.',
      'The knees sit about half way between the crotch and the soles.',
      'The soles sit at the bottom of the seventh head.',
    ],
    refs: [
      { source: 'Proko, Human Proportions: Average Figure', author: 'Stan Prokopenko', takeaway: 'Use the head as a unit of measure. Stack the units down the page and every landmark falls at a predictable height.' },
    ],
  },
  'u5-l2': {
    notes: [
      'The shoulder line sits a little below the chin, not at it.',
      'The elbows hang level with the waist.',
      'The wrists hang level with the crotch.',
      'The knees sit half way between the crotch and the floor.',
    ],
    refs: [
      { source: 'Proko, Proportions and Landmarks', author: 'Stan Prokopenko', takeaway: 'Landmarks check each other. When two that should line up do not, one of them is in the wrong place.' },
    ],
  },
  'u5-l3': {
    notes: [
      'The arm runs from the shoulder to the fingertips and is about three heads long.',
      'The leg runs from the crotch to the soles and is about half the height of the figure.',
      'The hand is about as long as the face.',
      'The foot is about as long as the head.',
    ],
    refs: [
      { source: 'Proko, Human Proportions: Cranial Units', author: 'Stan Prokopenko', takeaway: 'Measure limbs in head units. Hands and feet are close to the size of the face and the head.' },
    ],
  },
  'u5-l4': {
    notes: [
      'In the chibi the head takes up a third of the height, so the body is tiny.',
      'The eight-head figure has a smaller head than the seven-head one. Its extra height is in the legs.',
      'All four figures stand at the same overall height, so only the split between head and body changes.',
      'The six-head figure has a head that is a little larger than the seven-head one.',
    ],
    refs: [
      { source: 'Proko, Human Proportions: Idealistic Figures', author: 'Stan Prokopenko', takeaway: 'Idealised figures are usually drawn eight or more heads tall. The extra height comes from longer legs, not a bigger torso.' },
    ],
  },
};

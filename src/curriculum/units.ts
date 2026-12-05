import type { Lesson, Unit } from './types';
import { makeUnit as unit, type Draft } from './draft';
import { unitReady } from './availability';
import { LATER_UNITS } from './laterUnits';

const DRAWABOX_1 = 'https://drawabox.com/lesson/1';
const DRAWABOX_2 = 'https://drawabox.com/lesson/2';
const PROKO_SHADING = 'https://www.proko.com/course-lesson/shading-light-and-form-basics';
const PROKO_ELEMENTS = 'https://www.proko.com/course-lesson/elements-of-light-and-shadow';
const PROKO_HEAD_FRONT = 'https://www.proko.com/course-lesson/how-to-draw-the-head-front-view';
const PROKO_HEAD_ANGLES = 'https://www.proko.com/course-lesson/how-to-draw-the-head-from-any-angle';
const PROKO_FIGURE = 'https://www.proko.com/course/figure-drawing-fundamentals';
const PROKO_PROPORTION_AVG = 'https://www.proko.com/course-lesson/human-proportions-average-figure';
const PROKO_LANDMARKS = 'https://www.proko.com/lesson/proportions-and-landmarks';
const PROKO_CRANIAL = 'https://www.proko.com/course-lesson/human-proportions-cranial-units/';
const PROKO_IDEAL = 'https://www.proko.com/course-lesson/human-proportions-idealistic-figures';

const CORE_UNITS: Unit[] = [
  unit(1, 'Lines', [
    {
      title: 'Ghosted lines',
      skill: 'Confident straight lines',
      warmup: 'Fill a row with quick, loose strokes from your shoulder.',
      steps: [
        'Place a start dot and an end dot.',
        'Rehearse the motion above the page a few times without touching.',
        'Commit to one smooth stroke from start to end.',
        'Repeat across the page at different angles.',
      ],
      tip: 'Speed beats accuracy here. A fast, smooth line that misses is better than a slow, wobbly one that hits.',
      payoff: 'Draw a manga speed-line burst using only ghosted lines.',
      method: 'Ghosting method, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'smooth', text: 'My lines are smooth, not scratchy.' },
        { id: 'ends', text: 'Most lines start and stop near the dots.' },
      ],
    },
    {
      title: 'Ghosted curves',
      skill: 'Confident curves',
      warmup: 'Draw loose S-curves across the page from your shoulder.',
      steps: [
        'Place three dots that suggest a gentle curve.',
        'Rehearse the curve through all three dots.',
        'Commit to one smooth stroke.',
        'Try tighter and looser curves.',
      ],
      tip: 'Keep the motion going through the whole curve. Stopping halfway makes a kink.',
      payoff: 'Draw a flowing manga hair lock using ghosted curves.',
      method: 'Ghosting method applied to curves, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'flow', text: 'Each curve is one continuous stroke.' },
        { id: 'kinks', text: 'There are no sudden kinks or corners.' },
      ],
    },
    {
      title: 'Ellipses',
      skill: 'Ellipses',
      warmup: 'Draw circles in the air above the page, then let the pen touch down.',
      steps: [
        'Ghost the ellipse shape a few times above the page.',
        'Touch down and go around two or three times.',
        'Lift off cleanly.',
        'Vary the size and width of each ellipse.',
      ],
      tip: 'Ellipses come from your shoulder. If they look egg-shaped, slow your setup, not your stroke.',
      payoff: 'Draw a manga eye built from layered ellipses.',
      method: 'Ellipses exercise, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'round', text: 'My ellipses are even, not egg-shaped.' },
        { id: 'tight', text: 'The repeated passes sit close together.' },
      ],
    },
    {
      title: 'Ellipses on a form',
      skill: 'Contour ellipses',
      warmup: 'Draw a page of quick ellipses in different widths.',
      steps: [
        'Look at the sphere in the reference window.',
        'Draw its outline as a circle.',
        'Add ellipses that wrap around its surface.',
        'Rotate the sphere and try another angle.',
      ],
      tip: 'An ellipse gets narrower the more edge-on you see it.',
      payoff: 'Draw a round manga mascot head with contour lines showing its turn.',
      method: 'Ellipses and contour lines, Drawabox Lessons 1 and 2',
      sourceUrl: DRAWABOX_2,
      reference: 'sphere',
      lightRequired: false,
      rubric: [
        { id: 'wrap', text: 'The ellipses look like they wrap around the ball.' },
        { id: 'width', text: 'Ellipses near the edge are narrower.' },
      ],
    },
  ]),
  unit(2, '3D forms', [
    {
      title: 'Boxes',
      skill: 'Boxes',
      warmup: 'Ghost a page of straight lines in three directions.',
      steps: [
        'Study the box in the reference window.',
        'Draw the front corner and its three edges.',
        'Add the remaining edges so parallel lines converge.',
        'Draw the hidden back edges lightly.',
      ],
      tip: 'Parallel edges on a box should lean toward the same distant point.',
      payoff: 'Draw a manga school desk built from boxes.',
      method: 'Boxes in perspective, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'box',
      lightRequired: false,
      rubric: [
        { id: 'converge', text: 'Parallel edges lean the same way.' },
        { id: 'solid', text: 'The box looks solid, not flat.' },
      ],
    },
    {
      title: 'Rotated boxes',
      skill: 'Rotating forms',
      warmup: 'Draw three quick boxes at different angles.',
      steps: [
        'Rotate the reference box to a new angle.',
        'Draw it, checking each edge against the window.',
        'Rotate it a little further.',
        'Draw it again beside the first.',
      ],
      tip: 'Small rotations change the edge angles a lot. Watch the corners, not the faces.',
      payoff: 'Draw a manga phone held at an angle, built from a thin box.',
      method: 'Rotated boxes, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'box',
      lightRequired: false,
      rubric: [
        { id: 'match', text: 'My box matches the reference angle.' },
        { id: 'consistent', text: 'Edges stay straight and confident.' },
      ],
    },
    {
      title: 'Spheres and contours',
      skill: 'Spheres',
      warmup: 'Draw a page of circles, each in one smooth pass.',
      steps: [
        'Draw the sphere outline.',
        'Add a contour line that shows which way it faces.',
        'Add one more contour line across it.',
        'Rotate the reference and repeat.',
      ],
      tip: 'Contour lines are like the seams on a ball. They show the form turning away from you.',
      payoff: 'Draw a manga character head as a sphere, with contour lines for the face direction.',
      method: 'Contour lines, Drawabox Lesson 2',
      sourceUrl: DRAWABOX_2,
      reference: 'sphere',
      lightRequired: false,
      rubric: [
        { id: 'facing', text: 'The contours show which way the sphere faces.' },
        { id: 'outline', text: 'The outline is one smooth circle.' },
      ],
    },
    {
      title: 'Cylinders',
      skill: 'Cylinders',
      warmup: 'Draw pairs of matching ellipses down the page.',
      steps: [
        'Draw the near end of the cylinder as an ellipse.',
        'Draw the two side lines.',
        'Draw the far end, slightly wider or narrower than the near one.',
        'Rotate the reference and repeat.',
      ],
      tip: 'The far end of a cylinder looks rounder than the near end.',
      payoff: 'Draw a manga arm made of two cylinders.',
      method: 'Cylinders, Drawabox Lesson 1',
      sourceUrl: DRAWABOX_1,
      reference: 'cylinder',
      lightRequired: false,
      rubric: [
        { id: 'ends', text: 'The far end is rounder than the near end.' },
        { id: 'sides', text: 'The side lines touch the ellipses cleanly.' },
      ],
    },
    {
      title: 'Forms combined',
      skill: 'Combining forms',
      warmup: 'Draw one box, one sphere and one cylinder quickly.',
      steps: [
        'Find the biggest form in the reference.',
        'Draw it first.',
        'Add the smaller forms where they touch it.',
        'Check that every form sits in the same space.',
      ],
      tip: 'Build big to small. Each new form should rest on what is already there.',
      payoff: 'Draw a simple manga robot from boxes, spheres and cylinders.',
      method: 'Constructional drawing, Drawabox Lesson 2',
      sourceUrl: DRAWABOX_2,
      reference: 'mixed',
      lightRequired: false,
      rubric: [
        { id: 'order', text: 'I drew the biggest form first.' },
        { id: 'space', text: 'The forms look like they share one space.' },
        { id: 'contact', text: 'I can see where the forms touch.' },
      ],
    },
  ]),
  unit(3, 'Light and shading', [
    {
      title: 'Light direction',
      skill: 'Light direction',
      warmup: 'Draw five quick spheres in a row.',
      steps: [
        'Find where the light comes from in the reference.',
        'Draw an arrow showing that direction.',
        'Draw the line where light turns into shadow.',
        'Fill the shadow side with one flat tone.',
      ],
      tip: 'Separate light from shadow first. Details come later.',
      payoff: 'Draw a manga face lit from one side with one flat shadow shape.',
      method: 'Light and form shadow, Proko shading basics',
      sourceUrl: PROKO_SHADING,
      reference: 'sphere',
      lightRequired: true,
      rubric: [
        { id: 'side', text: 'My shadow is on the side away from the light.' },
        { id: 'flat', text: 'Light and shadow are clearly separated.' },
      ],
    },
    {
      title: 'Core and cast shadows',
      skill: 'Core and cast shadows',
      warmup: 'Draw three spheres and mark the light direction on each.',
      steps: [
        'Draw the sphere and its terminator line.',
        'Darken a band just past the terminator for the core shadow.',
        'Draw the cast shadow on the ground, away from the light.',
        'Make the cast shadow darkest where it touches the sphere.',
      ],
      tip: 'The core shadow is the darkest part of the form. The cast shadow anchors the form to the ground.',
      payoff: 'Draw a manga apple with a core shadow and a cast shadow.',
      method: 'Elements of light and shadow, Proko',
      sourceUrl: PROKO_ELEMENTS,
      reference: 'sphere',
      lightRequired: true,
      rubric: [
        { id: 'core', text: 'There is a darker band along the terminator.' },
        { id: 'cast', text: 'The cast shadow points away from the light.' },
      ],
    },
    {
      title: 'Shading a sphere',
      skill: 'Form shading',
      warmup: 'Draw a five-step value scale from light to dark.',
      steps: [
        'Separate light and shadow with a flat tone.',
        'Add the core shadow.',
        'Add a soft halftone where the light turns.',
        'Keep the reflected light lighter than the core.',
      ],
      tip: 'Keep every value in the shadow darker than every value in the light.',
      payoff: 'Draw a shaded manga cheek and chin, treating the face as a sphere.',
      method: 'Form shading, Proko shading basics',
      sourceUrl: PROKO_SHADING,
      reference: 'sphere',
      lightRequired: true,
      rubric: [
        { id: 'groups', text: 'Light values and shadow values stay separate.' },
        { id: 'round', text: 'The sphere looks round, not flat.' },
      ],
    },
    {
      title: 'Shading combined forms',
      skill: 'Shading multiple forms',
      warmup: 'Shade one quick box with light from the top left.',
      steps: [
        'Find the light direction.',
        'Mark the shadow side of each form.',
        'Add cast shadows where forms block each other.',
        'Darken the cores last.',
      ],
      tip: 'Every form shares the same light. Check that all the shadows agree.',
      payoff: 'Draw a shaded manga robot from your forms lesson.',
      method: 'Elements of light and shadow, Proko',
      sourceUrl: PROKO_ELEMENTS,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'agree', text: 'All shadows agree on one light direction.' },
        { id: 'cast', text: 'Forms cast shadows on each other.' },
      ],
    },
  ]),
  unit(4, 'Manga construction', [
    {
      title: 'Head ball and cut',
      skill: 'Loomis head setup',
      warmup: 'Draw a page of loose circles from your shoulder, each with a cross inside.',
      steps: [
        'Draw a circle for the skull, then a vertical centre line and a horizontal brow line.',
        'Slice a thin flat side off each edge of the circle.',
        'Hang the jaw below: mark the nose line and chin, then join the cuts to the chin.',
        'Tilt the reference sphere to a new angle and rebuild the head on it.',
      ],
      tip: 'The centre line and brow line are not decoration. Every feature you add later is measured from them.',
      payoff: 'Draw a manga character head from the front, built on a ball and cut.',
      method: 'Loomis head construction adapted for manga, Proko',
      sourceUrl: PROKO_HEAD_FRONT,
      reference: 'sphere',
      lightRequired: false,
      rubric: [
        { id: 'ball', text: 'The circle is round and the cross wraps around it like contour lines.' },
        { id: 'cuts', text: 'The two flat sides are even.' },
        { id: 'chin', text: 'The jaw joins the cuts to a chin on the centre line.' },
      ],
    },
    {
      title: 'Face guidelines',
      skill: 'Face proportions',
      warmup: 'Build three quick heads: ball, cut and jaw.',
      steps: [
        'Divide the face into equal thirds with the hairline, brow, nose line and chin.',
        'Mark the eye line a little below the brow and set the eyes one eye-width apart.',
        'Place the nose on the nose line and the mouth a third of the way down to the chin.',
        'Add the ears between the brow line and the nose line, on the flat sides.',
      ],
      tip: 'Manga eyes are large and stylised, but the eye line and centre line still decide where they go.',
      payoff: 'Draw a manga face with big eyes, placed with the guidelines.',
      method: 'Loomis face guidelines, Proko',
      sourceUrl: PROKO_HEAD_FRONT,
      reference: 'sphere',
      lightRequired: false,
      rubric: [
        { id: 'thirds', text: 'The hairline, brow, nose line and chin are about evenly spaced.' },
        { id: 'eyes', text: 'Both eyes sit on one line, about an eye-width apart.' },
        { id: 'ears', text: 'The ears sit between the brow line and the nose line.' },
      ],
    },
    {
      title: 'Turning the head',
      skill: 'Head turns',
      warmup: 'Rotate the reference sphere and draw its centre line at each angle.',
      steps: [
        'Draw the ball and slide the centre line toward the side the face is turning to.',
        'Curve the brow line around the ball and add the flat side that faces you.',
        'Hang the jaw, keeping the chin on the centre line.',
        'Turn to a full side view and place the ear on the flat side.',
      ],
      tip: 'The more the head turns, the closer the centre line gets to the edge and the thinner the face looks.',
      payoff: 'Draw a character looking back over their shoulder.',
      method: 'Loomis head from any angle, Proko',
      sourceUrl: PROKO_HEAD_ANGLES,
      reference: 'sphere',
      lightRequired: false,
      rubric: [
        { id: 'centre', text: 'The centre line moves toward the edge as the head turns.' },
        { id: 'brow', text: 'The brow line curves around the ball instead of running straight across.' },
        { id: 'ear', text: 'In side view the ear sits just behind the middle of the head.' },
      ],
    },
    {
      title: 'Body as stacked forms',
      skill: 'Stacked body forms',
      warmup: 'Draw ellipses and rounded boxes stacked along a centre line.',
      steps: [
        'Draw the head, ribcage and pelvis as three forms on one spine line.',
        'Add the neck and a shoulder line across the top of the ribcage.',
        'Hang cylinders for the arms from the shoulders and for the legs from the hips.',
        'Mark every joint with a small circle, then add simple hands and feet.',
      ],
      tip: 'Build the torso first. Limbs are easier to place once the ribcage and pelvis are solid.',
      payoff: 'Draw a standing manga character from stacked forms.',
      method: 'Figure built from simple forms, Proko',
      sourceUrl: PROKO_FIGURE,
      reference: 'mixed',
      lightRequired: false,
      rubric: [
        { id: 'stack', text: 'The ribcage and pelvis are separate forms on one spine line.' },
        { id: 'limbs', text: 'The arms hang from the shoulders and the legs from the hips.' },
        { id: 'joints', text: 'Every joint is marked and the limbs join there.' },
      ],
    },
  ]),
  unit(5, 'Proportion', [
    {
      title: 'Heads as a ruler',
      skill: 'Measuring in heads',
      warmup: 'Draw a row of eggs, all the same size, as fast as you can.',
      steps: [
        'Draw one head near the top of the page. This is your ruler.',
        'Mark six more heads of the same height straight down, seven in all.',
        'Mark the chin, chest, waist and crotch against the ruler.',
        'Add the knees and soles, then draw the figure over the marks.',
      ],
      tip: 'Measure from the top of the page down. If you measure up from the feet, the errors pile up at the head.',
      payoff: 'Draw a standing manga character that is seven heads tall.',
      method: 'Measuring the figure in heads, Proko',
      sourceUrl: PROKO_PROPORTION_AVG,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'ruler', text: 'My seven heads are about the same height.' },
        { id: 'half', text: 'The crotch sits about half way down.' },
        { id: 'knees', text: 'The knees sit about half way between the crotch and the soles.' },
      ],
    },
    {
      title: 'Body landmarks',
      skill: 'Body landmarks',
      warmup: 'Draw a standing figure from memory in under a minute.',
      steps: [
        'Mark the shoulder line a little below the chin.',
        'Put the elbows level with the waist.',
        'Put the wrists level with the crotch.',
        'Mark the fingertips about mid-thigh and the knees half way to the floor.',
      ],
      tip: 'Check the landmarks against each other. If the wrists sit above the crotch, the arms are too short.',
      payoff: 'Draw a character with their arms at their sides, checking every landmark.',
      method: 'Proportions and landmarks, Proko',
      sourceUrl: PROKO_LANDMARKS,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'elbows', text: 'The elbows line up with the waist.' },
        { id: 'wrists', text: 'The wrists line up with the crotch.' },
        { id: 'sides', text: 'The left and right sides match.' },
      ],
    },
    {
      title: 'Limb lengths',
      skill: 'Limb lengths',
      warmup: 'Draw a row of arms and legs as simple bars.',
      steps: [
        'Measure the arm from the shoulder to the fingertips: about three heads.',
        'Measure the leg from the crotch to the soles: about three and a half heads.',
        'Check the hand against the face. It is about as long.',
        'Check the foot against the head. It is about as long.',
      ],
      tip: 'Hands and feet are bigger than most beginners expect. Measure them against the head every time.',
      payoff: 'Draw a character holding out an open hand, sized against the face.',
      method: 'Proportions in head units, Proko',
      sourceUrl: PROKO_CRANIAL,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'arm', text: 'The arm is about three heads long.' },
        { id: 'leg', text: 'The leg is about half the height of the figure.' },
        { id: 'hand', text: 'The hand is about as long as the face.' },
      ],
    },
    {
      title: 'Different builds',
      skill: 'Proportion for different characters',
      warmup: 'Draw a seven-head figure from memory, then check it against the ruler.',
      steps: [
        'Draw the standard seven-head figure on the page.',
        'Beside it, draw an eight-head figure of the same height: a smaller head and longer legs.',
        'Draw a six-head figure for a younger character: a larger head and shorter legs.',
        'Draw a three-head chibi: a huge head on a small body.',
      ],
      tip: 'Pick the head count first, then use the same landmarks. Only the head size and the leg length change.',
      payoff: 'Draw two characters side by side, one tall and one small, with different head counts.',
      method: 'Idealised figure proportions, Proko',
      sourceUrl: PROKO_IDEAL,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'count', text: 'Each figure has the head count I planned.' },
        { id: 'young', text: 'Younger or smaller characters have larger heads.' },
        { id: 'marks', text: 'The landmarks still line up in every figure.' },
      ],
    },
  ]),
];

/** Every unit that is written, including those still switched off. */
export const ALL_UNITS: Unit[] = [...CORE_UNITS, ...LATER_UNITS];

/** Units that are switched on: these drive the Path, Today and the lesson order. */
export const UNITS: Unit[] = ALL_UNITS.filter((u) => unitReady(u.needs));

/** Units that are written but waiting on a tool. */
export const LOCKED_UNITS: Unit[] = ALL_UNITS.filter((u) => !unitReady(u.needs));

export function allLessons(): Lesson[] {
  return UNITS.flatMap((u) => u.lessons);
}

/** Every written lesson, switched on or not. Used to validate content. */
export function definedLessons(): Lesson[] {
  return ALL_UNITS.flatMap((u) => u.lessons);
}

export function lessonById(id: string): Lesson | undefined {
  return allLessons().find((l) => l.id === id);
}

import type { Lesson, Unit, UnitNumber } from './types';

const DRAWABOX_1 = 'https://drawabox.com/lesson/1';
const DRAWABOX_2 = 'https://drawabox.com/lesson/2';
const PROKO_SHADING = 'https://www.proko.com/course-lesson/shading-light-and-form-basics';
const PROKO_ELEMENTS = 'https://www.proko.com/course-lesson/elements-of-light-and-shadow';

type Draft = Omit<Lesson, 'unit' | 'order' | 'id'>;

function unit(n: UnitNumber, title: string, drafts: Draft[]): Unit {
  return {
    unit: n,
    title,
    lessons: drafts.map((d, i) => ({ ...d, unit: n, order: i + 1, id: `u${n}-l${i + 1}` })),
  };
}

export const UNITS: Unit[] = [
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
];

export function allLessons(): Lesson[] {
  return UNITS.flatMap((u) => u.lessons);
}

export function lessonById(id: string): Lesson | undefined {
  return allLessons().find((l) => l.id === id);
}

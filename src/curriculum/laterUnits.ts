import type { Unit } from './types';
import { makeUnit as unit } from './draft';

/**
 * Units 6 to 8. They are written but switched off until the tools they need ship (see availability.ts):
 * unit 6 needs the posable figure, unit 7 the tone brush, unit 8 fill and the palette.
 */

const PROKO_ACTION_LINE = 'https://www.proko.com/course-lesson/the-primary-action-line';
const PROKO_GESTURE = 'https://www.proko.com/course-lesson/how-to-draw-gesture';
const PROKO_FIGURE_ACTION = 'https://www.proko.com/course-lesson/the-figure-in-action';
const PROKO_GESTURE_COURSE = 'https://www.proko.com/course/the-gesture-course';
const PROKO_VALUE_SCALE = 'https://www.proko.com/course-lesson/value-scale';
const PROKO_ORGANIZE = 'https://www.proko.com/course-lesson/how-to-organize-values-preview';
const PROKO_SHADING = 'https://www.proko.com/course-lesson/shading-light-and-form-basics';
const PROKO_ELEMENTS = 'https://www.proko.com/course-lesson/the-basic-elements-shape-value-color-edge/';
const PROKO_COLOUR = 'https://www.proko.com/lesson/color-theory-basics-for-digital-painters';
const PROKO_CHOOSE = 'https://www.proko.com/course-lesson/how-to-choose-your-colors-when-painting';
const CSP_SCREENTONE = 'https://tips.clip-studio.com/en-us/articles/6198';
const CSP_CEL = 'https://tips.clip-studio.com/en-us/articles/10901';

export const LATER_UNITS: Unit[] = [
  unit(6, 'Gesture and pose', [
    {
      title: 'Line of action',
      skill: 'Line of action',
      warmup: 'Draw a page of long, flowing curves, one stroke each.',
      steps: [
        'Look at the pose and find the one flowing line from the head through the body to the feet.',
        'Draw that line in one smooth stroke, quickly.',
        'Add a circle for the head and short lines for the shoulders and hips.',
        'Rotate the figure to a new pose and find its line in under thirty seconds.',
      ],
      tip: 'Gesture is about movement, not outline. If you are measuring, you are going too slowly.',
      payoff: 'Draw a manga character mid-action with one clear line of action.',
      method: 'Primary action line, Proko',
      sourceUrl: PROKO_ACTION_LINE,
      reference: 'figure',
      lightRequired: false,
      rubric: [
        { id: 'stroke', text: 'The line is one smooth stroke, not several short ones.' },
        { id: 'flow', text: 'The line follows the main movement of the pose.' },
      ],
    },
    {
      title: 'Shoulders and hips',
      skill: 'Opposing tilts',
      warmup: 'Draw a short line, then another tilted the other way, over and over.',
      steps: [
        'Draw the line of action.',
        'Draw the shoulder line across it and note which way it tilts.',
        'Draw the hip line tilting the opposite way when the weight sits on one leg.',
        'Link the two with a curved spine, then draw the ribcage and pelvis along those lines.',
      ],
      tip: 'Opposite tilts make a pose feel alive. Matching tilts make it look stiff.',
      payoff: 'Draw a relaxed standing character with their weight on one leg.',
      method: 'Gesture and asymmetry, Proko',
      sourceUrl: PROKO_GESTURE,
      reference: 'figure',
      lightRequired: false,
      rubric: [
        { id: 'tilts', text: 'The shoulder line and the hip line tilt in opposite directions.' },
        { id: 'spine', text: 'The spine curves between the two lines.' },
      ],
    },
    {
      title: 'Weight and balance',
      skill: 'Balance',
      warmup: 'Draw a stick figure standing on one leg, then on both.',
      steps: [
        'Drop a plumb line straight down from the pit of the neck.',
        'Find the foot that carries the weight. It lands near the plumb line.',
        'Bend the free leg and let its hip drop.',
        'Check a second pose the same way.',
      ],
      tip: 'If the plumb line misses both feet, the figure is falling over. Move the feet or the body until it lands.',
      payoff: 'Draw a character stepping forward in a balanced pose.',
      method: 'Weight and balance in gesture, Proko',
      sourceUrl: PROKO_FIGURE_ACTION,
      reference: 'figure',
      lightRequired: false,
      rubric: [
        { id: 'plumb', text: 'A line straight down from the neck lands on or near the weight-bearing foot.' },
        { id: 'free', text: 'The free leg is relaxed and bent, not locked.' },
      ],
    },
    {
      title: 'Build over the pose',
      skill: 'Construction over gesture',
      warmup: 'Draw three fast line-of-action gestures.',
      steps: [
        'Draw the line of action and the head circle.',
        'Build the ribcage and pelvis as tilted forms along the shoulder and hip lines.',
        'Hang cylinders for the arms from the shoulders and for the legs from the hips.',
        'Mark the joints and check the balance line.',
      ],
      tip: 'Gesture first, forms second. If the forms fight the line of action, redraw the forms.',
      payoff: 'Draw a dynamic manga character built over a gesture.',
      method: 'Construction over gesture, Proko',
      sourceUrl: PROKO_GESTURE_COURSE,
      reference: 'figure',
      lightRequired: false,
      rubric: [
        { id: 'follow', text: 'The forms follow the line of action.' },
        { id: 'tilt', text: 'The ribcage and pelvis tilt opposite ways.' },
        { id: 'joints', text: 'The limbs meet at marked joints.' },
      ],
    },
  ], ['figure']),
  unit(7, 'Value', [
    {
      title: 'Value scale',
      skill: 'Value scale',
      warmup: 'Fill a strip with a smooth gradient from white to black.',
      steps: [
        'Draw a row of five equal boxes.',
        'Leave the first white and fill the last as dark as you can.',
        'Fill the middle box with a grey half way between them.',
        'Fill the two remaining boxes, then squint to check the steps look even.',
      ],
      tip: 'Fill the two ends first. It is much easier to find a middle grey once you have both extremes.',
      payoff: 'Draw a face shaded with five clear values.',
      method: 'Value scale, Proko',
      sourceUrl: PROKO_VALUE_SCALE,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'ends', text: 'The first box is white and the last is as dark as I can make it.' },
        { id: 'even', text: 'The five steps look evenly spaced when I squint.' },
      ],
    },
    {
      title: 'Tone density',
      skill: 'Screentone-style values',
      warmup: 'Fill a box with evenly spaced dots, then a second box with closer dots.',
      steps: [
        'Fill a patch with small dots set far apart: a light value.',
        'Fill the next with larger dots set closer: a mid value.',
        'Fill a third so the dots nearly touch: a dark value.',
        'Blend two patches by changing the dot size gradually across the join.',
      ],
      tip: 'Keep the dot spacing even. Tone gets its look from a regular rhythm, not from random scribble.',
      payoff: 'Draw a manga panel with a sky shaded in graded tone.',
      method: 'Screentone density, Clip Studio Tips',
      sourceUrl: CSP_SCREENTONE,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'spacing', text: 'The dot spacing is even inside each patch.' },
        { id: 'dense', text: 'Denser dots read as a darker value.' },
      ],
    },
    {
      title: 'Three-value thumbnail',
      skill: 'Simplifying values',
      warmup: 'Squint at the reference and draw only its darkest and lightest areas.',
      steps: [
        'Squint at the reference and find the lightest and darkest large shapes.',
        'Draw those big shapes first and ignore the detail.',
        'Fill each shape with one of three values: light, mid or dark.',
        'Step back and check that the picture still reads.',
      ],
      tip: 'Keep the number of values small. Three values that read clearly beat ten that blur together.',
      payoff: 'Draw a small thumbnail of a character in a scene using only three values.',
      method: 'Organising values, Proko',
      sourceUrl: PROKO_ORGANIZE,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'three', text: 'The picture uses only three values.' },
        { id: 'read', text: 'The biggest shapes still read when I squint.' },
      ],
    },
    {
      title: 'Shading with tone',
      skill: 'Tone on a form',
      warmup: 'Make one patch of each of your three tones.',
      steps: [
        'Find the light direction on the reference.',
        'Leave the lit side as clear paper.',
        'Lay the mid tone over the shadow side, up to the core shadow.',
        'Add the dark tone in the core and under the form, where it casts a shadow.',
      ],
      tip: 'Tone should follow the form. Let the edge of each tone sit where the surface turns away from the light.',
      payoff: 'Draw a manga robot shaded with three tones.',
      method: 'Light and shadow in tone, Proko',
      sourceUrl: PROKO_SHADING,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'lit', text: 'The lit side is left clear.' },
        { id: 'follow', text: 'The tone edges follow the shape of the form.' },
        { id: 'cast', text: 'The cast shadow uses the darkest tone.' },
      ],
    },
  ], ['tone']),
  unit(8, 'Colour', [
    {
      title: 'Colour harmony',
      skill: 'Hue and harmony',
      warmup: 'Mix a row of swatches that step from one hue to the next.',
      steps: [
        'Pick one base hue from the wheel.',
        'Pick the hue opposite it: a complementary pair.',
        'Pick the two hues next to the base: an analogous set.',
        'Fill a small scene with one of the sets and check that it feels unified.',
      ],
      tip: 'Let one hue dominate and keep the others small. An even mix of colours feels busy.',
      payoff: 'Colour a simple manga scene using one harmony.',
      method: 'Colour theory basics, Proko',
      sourceUrl: PROKO_COLOUR,
      reference: 'none',
      lightRequired: false,
      rubric: [
        { id: 'harmony', text: 'The palette follows one harmony.' },
        { id: 'dominant', text: 'One hue clearly dominates.' },
      ],
    },
    {
      title: 'Value under colour',
      skill: 'Value in colour',
      warmup: 'Colour three shapes in different hues at about the same lightness.',
      steps: [
        'Pick two colours of different hues.',
        'Check them in greyscale. If they look the same, change one.',
        'Choose a lighter and a darker version of one hue.',
        'Colour a form so that its light and shadow still read in greyscale.',
      ],
      tip: 'Colour sets the mood. Value decides whether the picture reads at all, so check value first.',
      payoff: 'Colour a shaded form and confirm that it still reads in greyscale.',
      method: 'Value, hue and saturation, Proko',
      sourceUrl: PROKO_ELEMENTS,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'grey', text: 'The picture still reads in greyscale.' },
        { id: 'steps', text: 'The light and dark versions of a hue clearly differ in value.' },
      ],
    },
    {
      title: 'Cel shading',
      skill: 'Cel shading',
      warmup: 'Fill three shapes with flat colour.',
      steps: [
        'Fill the form with one flat base colour.',
        'Decide the light direction and find the shadow side.',
        'Fill that side with a slightly darker, slightly cooler colour, with a hard edge.',
        'Add one bright highlight shape on the lit side.',
      ],
      tip: 'Cel shading is a hard edge between flat colours. Do not blend the edge.',
      payoff: 'Colour a manga character with flat colours and one shadow shape.',
      method: 'Cel shading, Clip Studio Tips',
      sourceUrl: CSP_CEL,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'edge', text: 'The shadow has a hard edge.' },
        { id: 'side', text: 'Every shadow falls on the side away from the light.' },
        { id: 'flat', text: 'Each area has one base colour and one shadow colour.' },
      ],
    },
    {
      title: 'Character palette',
      skill: 'Limited palette',
      warmup: 'Pick five colours that go together and swatch them.',
      steps: [
        'Pick a skin colour and a hair colour first.',
        'Pick the clothing colours from one harmony, with one dominant.',
        'Add one small accent colour.',
        'Colour the character, then check the palette in greyscale.',
      ],
      tip: 'Five or six colours are enough for a whole character. More colours make the design harder to read.',
      payoff: 'Colour a full manga character with a limited palette.',
      method: 'Choosing colours, Proko',
      sourceUrl: PROKO_CHOOSE,
      reference: 'mixed',
      lightRequired: true,
      rubric: [
        { id: 'count', text: 'The palette has five or six colours.' },
        { id: 'accent', text: 'One colour is clearly the accent.' },
        { id: 'grey', text: 'The design still reads in greyscale.' },
      ],
    },
  ], ['fill', 'palette']),
];

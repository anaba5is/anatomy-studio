import { spoken } from './spoken.ts';
import type { Practical } from '../practicals.ts';

// The first lab of the undergraduate track. It teaches the words that every
// other lab uses, on bones the reader can also find on their own body.
const bp = (...ids: number[]) => ids.map((id) => 'FJ' + id);
export const skull = bp(3199, 3200, 3269, 3274, 3281, 3287, 3289, 3309, 3375, 3380, 3386, 3392, 3394);
export const ribs = bp(
  3225, 3226, 3227, 3228, 3229, 3230, 3231, 3232, 3233, 3234, 3235, 3236, 3330, 3331, 3332, 3334, 3336, 3338, 3340, 3342,
  3344, 3346, 3347, 3348, 3239, 3242, 3245, 3248, 3251, 3254, 3255, 3333, 3335, 3337, 3339, 3341, 3343, 3345,
);
export const spine = bp(
  3176, 3177, 3161, 3164, 3167, 3170, 3172, 3158, 3160, 3163, 3166, 3169, 3171, 3173, 3174, 3175, 3154, 3155, 3156,
  3157, 3159, 3162, 3165, 3168, 3393,
);
export const sternum = bp(3290, 3178, 3153);
export const hips = bp(3152, 3288);
export const rightHand = bp(
  3361, 3367, 3374, 3382, 3383, 3388, 3389, 3390, 3350, 3352, 3354, 3356, 3358, 3327, 3322, 3325, 3326, 3323, 3303,
  3306, 3292, 3304, 3198, 3193, 3196, 3197, 3194,
);
export const leftHand = bp(
  3257, 3261, 3268, 3276, 3278, 3283, 3284, 3285, 3240, 3243, 3246, 3249, 3252, 3318, 3313, 3316, 3317, 3314, 3296,
  3299, 3291, 3297, 3188, 3183, 3186, 3187, 3184,
);
export const rightArm = bp(3362, 3384, 3368, 3349, 3391);
export const leftArm = bp(3237, 3279, 3262, 3277, 3286);
export const rightLeg = bp(3365, 3381, 3387, 3366, 3385, 3360);
export const leftLeg = bp(3259, 3275, 3282, 3260, 3280, 3256);
export const biceps = bp(1478, 1512);
export const triceps = bp(1477, 1479, 1480);
export const deltoid = bp(1467, 1468, 1513);
const openstax = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';

export const bodyDirections: Practical = {
  id: 'body-directions',
  title: 'Positions, planes and movements',
  region: 'Foundations',
  minutes: 10,
  sex: 'male',
  summary: 'Learn the small set of words anatomy uses for where things are and how they move. Every other lab uses them.',
  objectives: [
    'Stand in the standard position and know why it matters.',
    'Use the paired words for front, back, near and far.',
    'Name the three ways to cut the body and the basic movements of a joint.',
  ],
  notes: [
    { ids: biceps, name: 'Biceps', facts: [['Attaches to', 'The radius, just below the elbow'], ['Nerve', 'Musculocutaneous']] },
    { ids: triceps, name: 'Triceps', facts: [['Attaches to', 'The point of the elbow, on the ulna'], ['Nerve', 'Radial']] },
    { ids: deltoid, name: 'Deltoid', facts: [['Attaches to', 'The outer side of the humerus, about halfway down'], ['Nerve', 'Axillary']] },
    { ids: bp(3354), name: 'Right hand', facts: [['Landmark', 'The third metacarpal lies in the palm, in line with the middle finger.']] },
    { ids: bp(3246), name: 'Left hand', facts: [['Landmark', 'The middle finger leads back to the third metacarpal in the palm.']] },
    { ids: bp(3318), name: 'Thumb', facts: [['Position', 'The thumb lies lateral to the fingers in anatomical position.']] },
    { ids: sternum, name: 'Sternum', facts: [['Position', 'This flat bone lies in the front of the chest at the midline.']] },
    { ids: bp(3162), name: 'Lumbar vertebra', facts: [['Level', 'L3 is the third vertebra in the lower back.']] },
    { ids: bp(3200), name: 'Frontal bone', facts: [['Position', 'This bone forms the forehead, above the eye sockets.']] },
    { ids: bp(3152), name: 'Right hip bone', facts: [['Position', 'The right and left hip bones meet in front at the pubic symphysis.']] },
    { ids: bp(3288), name: 'Left hip bone', facts: [['Position', 'This bone meets the sacrum at the back of the pelvis.']] },
    { ids: bp(3349), name: 'Radius', facts: [['Wrist', 'Its broad distal end meets the wrist bones.']] },
    { ids: bp(3391), name: 'Ulna', facts: [['Elbow', 'Its proximal end forms the point of the elbow.']] },
    { ids: bp(3368), name: 'Humerus', facts: [['Joints', 'Its head fits the shoulder socket. Its distal end meets both forearm bones.']] },
  ],
  names: [
    { ids: spine, name: 'Sagittal plane', aliases: ['Sagittal', 'Midsagittal plane', 'Midsagittal', 'Median plane'], step: 4, prompt: 'Which plane is this?', at: '@0,1.5,0.16', sheets: [[[0, 0.8, -0.16], [0, 1.76, 0.16]]], angle: 35, hint: 'This sheet runs from front to back. What does it separate?', fact: 'A sagittal plane separates right from left.' },
    { ids: spine, name: 'Coronal plane', aliases: ['Coronal', 'Frontal plane', 'Frontal'], step: 4, prompt: 'Which plane is this?', at: '@0.2,1.5,-0.005', sheets: [[[-0.2, 0.8, -0.005], [0.2, 1.76, -0.005]]], angle: 22, hint: 'This sheet runs from side to side. What does it separate?', fact: 'A coronal plane separates front from back.' },
    { ids: spine, name: 'Transverse plane', aliases: ['Transverse', 'Horizontal plane', 'Axial plane', 'Axial'], step: 4, prompt: 'Which plane is this?', at: '@0.2,1.2,0.16', sheets: [[[-0.2, 1.2, -0.16], [0.2, 1.2, 0.16]]], angle: 25, hint: 'This sheet goes straight across. What does it separate?', fact: 'A transverse plane separates upper from lower.' },
    { ids: bp(3349), name: 'Lateral', step: 3, prompt: 'Compared with the ulna, where is the radius?', hint: 'The radius is on the thumb side, farther from the middle of the body.', fact: 'The radius is lateral to the ulna. The ulna is medial.' },
    { ids: bp(3368), name: 'Proximal', step: 3, prompt: 'Compared with the hand, where is the humerus?', hint: 'The humerus is closer to the trunk.', fact: 'The humerus is proximal to the hand. The hand is distal.' },
  ],
  steps: [
    {
      title: 'Stand the way anatomists stand',
      short: 'The pose',
      ...spoken(
        { text: 'Anatomists always describe the body in one pose: standing, facing forward, palms forward. It is called the anatomical position.', labels: [['FJ3354', 'Palm forward'], ['FJ3318', 'Thumb out']] },
        { text: 'Right and left belong to the body, not to you. When someone faces you, their right hand is on your left.', labels: [['FJ3354', 'Right hand'], ['FJ3246', 'Left hand']], highlight: rightHand },
      ),
      cue: 'Turn your palms forward and compare your hands with the model. Which way do your thumbs point?',
      only: [...skull, ...spine, ...ribs, ...sternum, ...hips, ...rightArm, ...leftArm, ...rightHand, ...leftHand, ...rightLeg, ...leftLeg],
      highlight: [...rightHand, ...leftHand],
      angle: 0,
    },
    {
      title: 'Front and back, up and down',
      short: 'Front and back',
      ...spoken(
        { text: 'Anterior means front, and posterior means back. The breastbone is anterior to the spine.', labels: [['FJ3178', 'Breastbone (anterior)'], ['FJ3162', 'Spine (posterior)']] },
        { text: 'Superior means closer to the head, and inferior means closer to the feet. The skull is superior to the hips.', labels: [['FJ3200', 'Skull (superior)'], ['FJ3152', 'Hip bone (inferior)']], highlight: skull },
      ),
      cue: 'Turn the model to the side. Say where the sternum is compared with the spine, then the spine compared with the sternum.',
      only: [...skull, ...spine, ...sternum, ...hips],
      highlight: sternum,
      angle: 55,
    },
    {
      title: 'Near and far',
      short: 'Near and far',
      ...spoken(
        { text: 'Medial means closer to the middle of the body, and lateral means farther from it. Here is how that works in the forearm.', labels: [['FJ3349', 'Radius (lateral)'], ['FJ3391', 'Ulna (medial)']] },
        { text: 'On an arm or a leg, proximal means closer to the trunk and distal means farther away. Your elbow is proximal to your wrist.', labels: [['FJ3368', 'Upper arm (proximal)'], ['FJ3354', 'Hand (distal)']], highlight: bp(3368) },
      ),
      cue: 'Now zoom out and look at the leg. Two bones run from the knee to the ankle. Which one is lateral?',
      only: [...rightArm, ...rightHand, ...bp(3152), ...rightLeg],
      focus: bp(3368, 3349, 3391, 3365, 3381),
      highlight: bp(3349),
      angle: 0,
    },
    {
      title: 'Three ways to slice the body',
      short: 'Slices',
      ...spoken(
        { text: 'Scans show the body in slices. A sagittal cut separates right from left.', labels: [['FJ3152', 'Right'], ['FJ3288', 'Left']], sheets: [[[0, 0.8, -0.16], [0, 1.76, 0.16]]] },
        { text: 'A coronal cut separates front from back.', labels: [['FJ3178', 'Front'], ['FJ3162', 'Back']], highlight: sternum, angle: 75, sheets: [[[-0.2, 0.8, -0.005], [0.2, 1.76, -0.005]]] },
        { text: 'A transverse cut goes straight across and separates upper from lower. CT scans are often shown this way.', labels: [['FJ3200', 'Upper'], ['FJ3152', 'Lower']], highlight: skull, angle: 20, sheets: [[[-0.2, 1.2, -0.16], [0.2, 1.2, 0.16]]] },
      ),
      cue: 'The spine runs down the middle. Picture a sheet of glass passing through it from front to back. Which cut is that?',
      only: [...skull, ...spine, ...sternum, ...hips],
      highlight: bp(3152, 3274, 3281, 3375, 3392),
      angle: 0,
    },
    {
      title: 'Bend and straighten',
      short: 'Bending',
      ...spoken(
        { text: 'Bending a joint is flexion. The biceps, on the front of the arm, flexes the elbow.', labels: [['FJ1478', 'Biceps']] },
        { text: 'Straightening it is extension. The triceps, on the back, extends the elbow.', labels: [['FJ1479', 'Triceps']], highlight: triceps, angle: 150 },
      ),
      cue: 'Bend your elbow against your other hand and feel the biceps harden. Then push the other way and feel the triceps.',
      only: [...rightArm, ...rightHand, ...biceps, ...triceps],
      highlight: biceps,
      angle: 20,
    },
    {
      title: 'Out, in and around',
      short: 'Turning',
      ...spoken(
        { text: 'Lifting a limb away from the body is abduction. The deltoid does it when you raise your arm to the side.', labels: [['FJ1467', 'Deltoid']] },
        { text: 'Bringing it back is adduction. It helps to think of adding the arm back to the body.', labels: [['FJ3368', 'Arm bone (humerus)']], highlight: bp(3368) },
        { text: 'A limb can also turn in place. Turning in toward the middle is medial rotation, and turning out is lateral rotation.', labels: [['FJ3368', 'Arm bone (humerus)']], highlight: bp(3368) },
      ),
      cue: 'Raise your own arm out to the side, then lower it. Next, bend your elbow and swing your hand across your belly. That turns the arm inward.',
      only: [...rightArm, ...rightHand, ...deltoid, ...biceps, ...triceps],
      highlight: deltoid,
      angle: -10,
    },
  ],
  questions: [
    {
      prompt: 'Two bones run from the right knee to the ankle. Which one is medial?',
      only: rightLeg,
      focus: bp(3387),
      correctIds: bp(3387),
      answer: 'Right tibia',
      explanation: 'It is the tibia, or shinbone. The thin fibula is on the outer side, so it is lateral.',
      angle: 0,
    },
    {
      prompt: 'Which of the three long bones in the right arm is the most proximal?',
      only: [...rightArm, ...rightHand],
      focus: bp(3368),
      correctIds: bp(3368),
      answer: 'Right humerus',
      explanation: 'It is the humerus, the one closest to the trunk. The radius and ulna are distal to it.',
      angle: 0,
    },
    {
      prompt: 'Which muscle flexes the right elbow?',
      recallPrompt: 'Which muscle flexes the right elbow?',
      only: [...rightArm, ...biceps, ...triceps],
      focus: [...biceps, ...triceps],
      correctIds: biceps,
      answer: 'Right biceps brachii',
      explanation: 'It is the biceps, on the front of the arm. The triceps, on the back, straightens the elbow.',
      angle: 15,
    },
    {
      prompt: 'A scan slice shows the nose, the back of the head and only the right half of the brain. Which cut is it?',
      only: [...skull, ...spine],
      options: ['Transverse', 'Sagittal', 'Coronal', 'Oblique'],
      correctIndex: 1,
      answer: 'Sagittal',
      explanation: 'It is sagittal. That cut runs from front to back and separates right from left.',
      sheets: [[[0, 1.02, -0.16], [0, 1.78, 0.16]]],
      angle: 50,
    },
    {
      prompt: 'You lift one arm straight out to the side. What is that movement called?',
      only: [...rightArm, ...rightHand, ...deltoid],
      options: ['Adduction', 'Flexion', 'Abduction', 'Medial rotation'],
      correctIndex: 2,
      answer: 'Abduction',
      explanation: 'It is abduction, because the arm moves away from the body. Lowering it is adduction.',
      angle: 0,
    },
  ],
  sources: [
    { title: 'OpenStax · Anatomical terminology', url: openstax + '1-6-anatomical-terminology' },
    { title: 'OpenStax · Types of body movements', url: openstax + '9-5-types-of-body-movements' },
  ],
};

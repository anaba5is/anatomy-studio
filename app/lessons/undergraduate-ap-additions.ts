import type { Practical } from '../practicals.ts';
import { choose, fj, lab, openstax, tap } from './lab-kit.ts';
import { spoken } from './spoken.ts';

const hra = (...ids: number[]) => ids.map((id) => 'HRAF' + String(id).padStart(4, '0'));

// 1. Knee joint and ligament stability (Male)
const kneeBones = fj(3365, 3387, 3366, 3381);
const kneeLowerBones = fj(3387, 3366);
const kneeAcl = ['ZA:knee-acl-r'];
const kneePcl = ['ZA:knee-pcl-r'];
const kneeLcl = ['ZA:knee-lcl-r'];
const kneeMcl = ['ZA:knee-superficial-mcl-r', 'ZA:knee-deep-mcl-r'];
const kneeMenisci = ['ZA:knee-medial-meniscus-r', 'ZA:knee-lateral-meniscus-r'];
const kneeSoft = [...kneeAcl, ...kneePcl, ...kneeLcl, ...kneeMcl, ...kneeMenisci];
const kneeFrame = [...kneeSoft, 'FJ3381'];

export const kneeJointLab = lab('ug-knee-joint', {
  title: 'The knee joint and its ligaments',
  region: 'Lower limb',
  minutes: 10,
  summary:
    'Inspect the bones, cartilage cushions and four main ligaments that keep the knee steady while you walk, turn and stop.',
  objectives: [
    'Orient the knee using the femur, tibia, fibula and patella.',
    'Compare how the ACL and PCL cross inside the joint to stop front-to-back sliding.',
    'Explain how the MCL, LCL and menisci protect the sides of the knee and absorb load.',
  ],
  notes: [
    { ids: ['FJ3365'], name: 'Femur', facts: [['Role', 'Its two rounded lower condyles roll and glide on the tibia.']] },
    { ids: ['FJ3387'], name: 'Tibia', facts: [['Role', 'Carries body weight from the knee down to the ankle.']] },
    { ids: ['FJ3366'], name: 'Fibula', facts: [['Landmark', 'Sits on the lateral side and anchors the LCL.']] },
    { ids: ['FJ3381'], name: 'Patella', facts: [['Role', 'Protects the front of the knee and improves leverage for straightening the leg.']] },
    { ids: kneeAcl, name: 'Anterior cruciate ligament', facts: [['Short name', 'ACL.'], ['Role', 'Stops the tibia from sliding forward on the femur.']] },
    { ids: kneePcl, name: 'Posterior cruciate ligament', facts: [['Short name', 'PCL.'], ['Role', 'Stops the tibia from sliding backward when the knee is bent.']] },
    { ids: kneeMcl, name: 'Medial collateral ligament', facts: [['Short name', 'MCL.'], ['Attachment', 'Deep fibers attach directly to the medial meniscus.']] },
    { ids: kneeLcl, name: 'Lateral collateral ligament', facts: [['Short name', 'LCL.'], ['Course', 'Runs like a cord from the femur to the head of the fibula.']] },
    { ids: kneeMenisci, name: 'Menisci', facts: [['Role', 'Two fibrocartilage pads that deepen the joint surface and cushion impact.']] },
  ],
  names: [
    { ids: kneeAcl, name: 'Anterior cruciate ligament', aliases: ['ACL', 'Right ACL'], step: 2, hint: 'Find the inner band that stops the shin bone from sliding forward.', fact: 'The ACL is often torn during a sudden pivot on a planted foot.' },
    { ids: kneePcl, name: 'Posterior cruciate ligament', aliases: ['PCL', 'Right PCL'], step: 3, hint: 'Find the thicker of the two bands that cross inside the knee.', fact: 'The PCL resists backward pushes on the shin bone, such as hitting a dashboard.' },
    { ids: kneeMcl, name: 'Medial collateral ligament', aliases: ['MCL', 'Tibial collateral ligament'], step: 4, hint: 'Find the broad flat strap on the inner side of the joint.', fact: 'Its deep layer attaches to the medial meniscus.' },
    { ids: kneeLcl, name: 'Lateral collateral ligament', aliases: ['LCL', 'Fibular collateral ligament'], step: 5, hint: 'Find the thin cord on the outer side running to the fibula.', fact: 'The LCL stays separate from the lateral meniscus.' },
  ],
  steps: [
    {
      title: 'Frame the knee and its side straps',
      short: 'Bones and sides',
      only: [...kneeBones, ...kneeSoft],
      highlight: [...kneeMcl, ...kneeLcl],
      focus: kneeFrame,
      angle: 20,
      ...spoken(
        { text: 'The knee joins the rounded lower end of the femur to the flatter top of the tibia. The patella guards the front.', labels: [['FJ3365', 'Femur'], ['FJ3387', 'Tibia'], ['FJ3381', 'Patella']] },
        { text: 'The fibula marks the outer side of the knee. Two collateral ligaments guard the sides to keep the joint from bending sideways.', labels: [['FJ3366', 'Fibula'], [kneeMcl[0], 'MCL'], [kneeLcl[0], 'LCL']] },
      ),
      cue: 'Turn the knee from front to side and compare the broad medial strap with the slender lateral cord.',
    },
    {
      title: 'Trace the anterior cruciate ligament',
      short: 'ACL',
      only: [...kneeSoft, ...kneeLowerBones],
      highlight: kneeAcl,
      focus: kneeSoft,
      angle: -35,
      ...spoken(
        { text: 'With the femur hidden, look inside the joint. The anterior cruciate ligament, or ACL, rises from the front of the tibia toward the back of the femur.', labels: [[kneeAcl[0], 'ACL'], ['FJ3387', 'Tibia']] },
        { text: 'Its main job is to keep the tibia from sliding forward under the femur when you plant your foot and change direction.', labels: [[kneeAcl[0], 'ACL']] },
      ),
      cue: 'Follow the ACL upward and backward from the front of the tibial plateau.',
      clinical: 'A sudden twist on a planted foot can tear the ACL, often with a pop, fast swelling and a knee that feels ready to give way.',
    },
    {
      title: 'Trace the posterior cruciate ligament',
      short: 'PCL',
      only: [...kneeSoft, ...kneeLowerBones],
      highlight: kneePcl,
      focus: kneeSoft,
      angle: 155,
      ...spoken(
        { text: 'From behind, the thicker posterior cruciate ligament, or PCL, crosses the ACL to form an X inside the knee.', labels: [[kneePcl[0], 'PCL'], [kneeAcl[0], 'ACL']] },
        { text: 'The PCL keeps the tibia from sliding backward, especially when the knee is bent, such as when walking downstairs.', labels: [[kneePcl[0], 'PCL']] },
      ),
      cue: 'Orbit from back to front and watch how the two cruciate ligaments cross each other.',
      clinical: 'If a bent knee hits a car dashboard hard, the tibia is pushed backward and can tear the PCL.',
    },
    {
      title: 'Connect the MCL and medial meniscus',
      short: 'Medial side',
      only: [...kneeSoft, ...fj(3365, 3387)],
      highlight: [...kneeMcl, 'ZA:knee-medial-meniscus-r'],
      focus: kneeSoft,
      angle: 80,
      ...spoken(
        { text: 'On the inner side, the broad medial collateral ligament, or MCL, resists blows from the outside that try to push the knee inward.', labels: [[kneeMcl[0], 'Superficial MCL'], [kneeMcl[1], 'Deep MCL']] },
        { text: 'The deep fibers of the MCL attach directly to the C-shaped medial meniscus. Because it is anchored, a hard lateral hit can injure the MCL, meniscus and ACL together.', labels: [['ZA:knee-medial-meniscus-r', 'Medial meniscus'], [kneeMcl[1], 'Deep MCL']] },
      ),
      cue: 'Look along the inner joint line to see how closely the deep MCL hugs the medial meniscus.',
    },
    {
      title: 'Compare the lateral side and cushions',
      short: 'Lateral side',
      only: [...kneeSoft, ...kneeLowerBones, 'ZA:nerve-common-fibular-r'],
      highlight: [...kneeLcl, 'ZA:knee-lateral-meniscus-r'],
      focus: kneeSoft,
      angle: -75,
      ...spoken(
        { text: 'On the outer side, the cord-like lateral collateral ligament, or LCL, runs to the fibular head and does not attach to the more mobile, O-shaped lateral meniscus.', labels: [[kneeLcl[0], 'LCL'], ['ZA:knee-lateral-meniscus-r', 'Lateral meniscus']] },
        { text: 'Both menisci deepen the flat tibia and absorb shock. Just below the LCL, the common fibular nerve wraps around the fibula, so severe outer knee injuries can also weaken foot lifting.', labels: [['ZA:nerve-common-fibular-r', 'Common fibular nerve'], [kneeLcl[0], 'LCL']], highlight: ['ZA:nerve-common-fibular-r', ...kneeLcl] },
      ),
      cue: 'Compare the shape of the C-shaped medial meniscus with the rounder lateral meniscus, then spot the nerve beside the fibula.',
    },
  ],
  questions: [
    tap(
      'Select the ligament inside the knee that stops the tibia from sliding forward on the femur.',
      kneeAcl,
      'Right anterior cruciate ligament',
      'The ACL runs from the front of the tibia upward and backward to hold the tibia from sliding forward.',
      { only: [...kneeSoft, ...kneeLowerBones], focus: [...kneeAcl, ...kneePcl], angle: -35 },
    ),
    tap(
      'Select the thicker ligament inside the knee, seen from behind, that stops the tibia from sliding backward.',
      kneePcl,
      'Right posterior cruciate ligament',
      'The PCL sits behind the ACL and checks backward sliding of the tibia, especially when the knee is bent.',
      { only: [...kneeSoft, ...kneeLowerBones], focus: [...kneeAcl, ...kneePcl], angle: 155 },
    ),
    tap(
      'Select the broad ligament on the inner side of the right knee that blends into the medial meniscus.',
      kneeMcl,
      'Right tibial collateral ligament',
      'The medial (tibial) collateral ligament guards the inner joint line and attaches to the medial meniscus.',
      { only: [...kneeSoft, ...fj(3365, 3387)], focus: [...kneeMcl, 'ZA:knee-medial-meniscus-r'], angle: 80 },
    ),
    choose(
      'What is the main job of the medial and lateral menisci inside the knee?',
      [
        'They pull the patella upward when you straighten the knee',
        'They deepen the joint surface and cushion shock between the bones',
        'They produce synovial fluid for the entire leg',
        'They lock the fibula tightly to the femur',
      ],
      1,
      'The two fibrocartilage menisci help match the rounded femur to the flatter tibia and absorb impact.',
      { only: [...kneeSoft, ...kneeLowerBones], focus: kneeMenisci, angle: -25 },
    ),
    choose(
      'A hard blow pushes the knee outward and tears the lateral collateral ligament. Which nearby nerve wrapping around the fibula is also at risk?',
      [
        'Common fibular nerve',
        'Femoral nerve',
        'Obturator nerve',
        'Sciatic trunk at the hip',
      ],
      0,
      'The common fibular nerve winds right around the neck of the fibula just below the LCL attachment.',
      { only: [...kneeSoft, ...kneeLowerBones, 'ZA:nerve-common-fibular-r'], focus: [...kneeLcl, 'ZA:nerve-common-fibular-r'], angle: -75 },
    ),
  ],
  sources: [
    openstax('Synovial joints', '9-4-synovial-joints'),
    openstax('Anatomy of selected synovial joints', '9-6-anatomy-of-selected-synovial-joints'),
  ],
});

// 2. Coronary circulation (Female HRA)
const heartChambers = hra(615, 616, 617, 618, 619);
const greatVessels = hra(730, 729, 727);
const coronaryArteries = hra(720, 717, 719, 718, 721, 722, 723, 724, 725);
const cardiacVeins = hra(706, 707, 708, 713);
const heartArterial = [...heartChambers, ...greatVessels, ...coronaryArteries];
const heartVenous = [...heartChambers, ...cardiacVeins];

export const coronaryLab: Practical = {
  id: 'ug-coronary',
  blockId: 'ug-coronary',
  sex: 'female',
  title: 'How the heart feeds itself',
  region: 'Heart',
  minutes: 9,
  summary:
    'Follow the left and right coronary arteries across the heart wall, then trace used blood back through the coronary sinus.',
  objectives: [
    'Explain why heart muscle needs its own dedicated blood vessels.',
    'Follow the left coronary artery into the anterior descending and circumflex branches.',
    'Trace the right coronary artery and the coronary sinus on the back of the heart.',
  ],
  notes: [
    { ids: hra(720), name: 'Left coronary artery', facts: [['Origin', 'Base of the ascending aorta.'], ['Splits into', 'Anterior descending and circumflex branches.']] },
    { ids: hra(717, 719), name: 'Left anterior descending artery', facts: [['Course', 'Runs down the front groove between the ventricles.'], ['Supplies', 'Front of the left ventricle and septum.']] },
    { ids: hra(718, 721), name: 'Left circumflex artery', facts: [['Course', 'Wraps around the left side of the heart toward the back.']] },
    { ids: hra(724, 725), name: 'Right coronary artery', facts: [['Course', 'Runs along the groove between the right atrium and right ventricle.']] },
    { ids: hra(722), name: 'Posterior descending artery', facts: [['Course', 'Runs down the back groove between the ventricles.']] },
    { ids: hra(706), name: 'Coronary sinus', facts: [['Role', 'Wide vein on the back of the heart that drains into the right atrium.']] },
    { ids: hra(618), name: 'Right atrium', facts: [['Inflow', 'Receives systemic venous blood and the coronary sinus.']] },
  ],
  names: [
    { ids: hra(720), name: 'Left coronary artery', aliases: ['Left main coronary artery'], step: 1, hint: 'Find the short stem leaving the aorta on the left side.', fact: 'It quickly divides into the anterior descending and circumflex arteries.' },
    { ids: hra(718), name: 'Left circumflex artery', aliases: ['Circumflex artery'], step: 2, hint: 'Find the branch curving around the left border of the heart.', fact: 'It supplies the outer left ventricular wall.' },
    { ids: hra(724), name: 'Right coronary artery', aliases: ['RCA'], step: 3, hint: 'Find the main artery running along the right side of the heart.', fact: 'It supplies the right ventricle and often the heart pacemaker.' },
    { ids: hra(706), name: 'Coronary sinus', step: 5, hint: 'Find the wide venous channel on the back of the heart.', fact: 'It empties directly into the right atrium.' },
  ],
  steps: [
    {
      title: 'Feed the front of the heart',
      short: 'Left coronary',
      only: heartArterial,
      highlight: hra(717, 719),
      focus: hra(717, 719, 720, 718),
      angle: 30,
      ...spoken(
        { text: 'Heart muscle is too thick to absorb oxygen from the blood inside its chambers. Two coronary arteries branch right off the base of the aorta to feed the wall.', labels: [['HRAF0730', 'Ascending aorta'], ['HRAF0720', 'Left coronary artery']] },
        { text: 'The short left coronary artery quickly splits. Its anterior descending branch runs straight down the front groove between the ventricles to feed the thick left ventricle.', labels: [['HRAF0717', 'Left anterior descending'], ['HRAF0617', 'Left ventricle']] },
      ),
      cue: 'Trace the highlighted artery back up to the short left coronary stem beside the aorta.',
      clinical: 'A blockage near the start of the left anterior descending artery cuts off a large share of the left ventricle.',
    },
    {
      title: 'Wrap around the left side',
      short: 'Circumflex',
      only: [...heartChambers, ...hra(730), ...coronaryArteries],
      highlight: hra(718, 721),
      focus: hra(718, 721, 723),
      angle: 105,
      ...spoken(
        { text: 'The second major branch of the left coronary artery is the left circumflex artery. It curves around the left side of the heart between the left atrium and ventricle.', labels: [['HRAF0718', 'Left circumflex artery'], ['HRAF0616', 'Left atrium']] },
        { text: 'Along the way, it sends branches down the outer wall of the left ventricle.', labels: [['HRAF0721', 'Left marginal branch'], ['HRAF0617', 'Left ventricle']] },
      ),
      cue: 'Follow the circumflex artery around the left edge toward the back of the heart.',
    },
    {
      title: 'Follow the right coronary artery',
      short: 'Right coronary',
      only: heartArterial,
      highlight: hra(724, 725),
      focus: hra(724, 725),
      angle: -30,
      ...spoken(
        { text: 'The right coronary artery leaves the opposite side of the aorta and follows the groove between the right atrium and right ventricle.', labels: [['HRAF0724', 'Right coronary artery'], ['HRAF0619', 'Right ventricle']] },
        { text: 'Its marginal branch supplies the lower right border of the heart. In most people, the right coronary artery also feeds the heart pacemaker nodes.', labels: [['HRAF0725', 'Right marginal artery'], ['HRAF0618', 'Right atrium']] },
      ),
      cue: 'Trace the right coronary artery around the right border toward the underside of the heart.',
    },
    {
      title: 'Look at the back of the heart',
      short: 'Posterior wall',
      only: [...heartChambers, ...coronaryArteries],
      highlight: hra(722),
      focus: hra(722, 723, 718),
      angle: -165,
      tilt: -48,
      ...spoken(
        { text: 'Now look up from below. On the underside of the heart, the posterior descending artery runs in the groove between the two ventricles.', labels: [['HRAF0722', 'Posterior descending artery']] },
        { text: 'In most people it branches from the right coronary artery, but in this specimen it comes from the left circumflex. That variation is called left-dominant circulation.', labels: [['HRAF0722', 'Posterior descending artery'], ['HRAF0718', 'Left circumflex artery']] },
      ),
      cue: 'Follow the highlighted posterior branch back to see which side of the heart supplies it here.',
    },
    {
      title: 'Drain blood through the coronary sinus',
      short: 'Coronary sinus',
      only: heartVenous,
      highlight: hra(706),
      focus: hra(706, 707, 708, 713),
      angle: -150,
      ...spoken(
        { text: 'After the heart muscle uses oxygen, cardiac veins run alongside the arteries to collect the used blood.', labels: [['HRAF0707', 'Great cardiac vein'], ['HRAF0708', 'Middle cardiac vein']] },
        { text: 'These veins empty into the wide coronary sinus on the back of the heart, which opens straight into the right atrium.', labels: [['HRAF0706', 'Coronary sinus'], ['HRAF0618', 'Right atrium']] },
      ),
      cue: 'Follow the great and middle cardiac veins into the wide coronary sinus.',
    },
  ],
  questions: [
    tap(
      'Select the short main artery leaving the left side of the ascending aorta before it splits into two branches.',
      hra(720),
      'Left coronary artery',
      'The left coronary artery leaves the base of the ascending aorta and divides into the anterior descending and circumflex branches.',
      { only: [...heartChambers, ...hra(730), ...coronaryArteries], focus: hra(720), angle: 75 },
    ),
    tap(
      'Select the coronary branch that wraps around the left side of the heart between the left atrium and ventricle.',
      hra(718),
      'Left circumflex artery',
      'The left circumflex artery travels in the left groove to supply the lateral wall of the left ventricle.',
      { only: [...heartChambers, ...hra(730), ...coronaryArteries], focus: hra(718), angle: -150 },
    ),
    tap(
      'Select the wide venous channel on the back of the heart that drains cardiac veins into the right atrium.',
      hra(706),
      'Coronary sinus',
      'Most veins of the heart wall empty into the coronary sinus, which opens directly into the right atrium.',
      { only: heartVenous, focus: hra(706, 708, 713), angle: -165 },
    ),
    choose(
      'Why does the heart need coronary arteries even though blood is constantly moving through its four chambers?',
      [
        'The blood inside all four chambers has already lost its oxygen',
        'Heart valves block oxygen from touching the inner lining',
        'The heart wall is too thick for oxygen to soak through from inside',
        'Only the right atrium can absorb nutrients directly from blood',
      ],
      2,
      'The myocardium is thick and works nonstop, so it needs its own capillary network fed by the coronary arteries.',
      { only: heartArterial, angle: 30 },
    ),
    choose(
      'Which chamber receives the venous blood drained by the coronary sinus?',
      ['Left atrium', 'Right atrium', 'Left ventricle', 'Right ventricle'],
      1,
      'The coronary sinus opens directly into the right atrium so used blood returns to the lungs for oxygen.',
      { only: heartVenous, focus: hra(706, 618), angle: -150 },
    ),
  ],
  sources: [openstax('Heart anatomy', '19-1-heart-anatomy')],
};

// 3. Liver, gallbladder and biliary ducts (Female HRA)
const liverRight = hra(482, 483, 484, 485);
const liverLeft = hra(477, 478, 479, 480);
const liverLobes = [...liverRight, ...liverLeft, 'HRAF0481', 'HRAF0486', 'HRAF0488', 'HRAF0491'];
const gallbladder = 'HRAF0527';
const hepaticDucts = hra(498, 499, 500);
const cysticDuct = 'HRAF0505';
const commonBileDuct = 'HRAF0503';
const ampulla = 'HRAF0501';
const biliaryTree = [gallbladder, ...hepaticDucts, cysticDuct, commonBileDuct, ampulla];
const portalVeins = hra(696, 700, 701);
const hepaticArteries = hra(690, 691, 695);
const duodenumF = hra(506, 508, 511, 510);
const pancreasF = hra(496, 497, 494, 493);
const pancreaticDuctF = 'HRAF0502';

export const liverBiliaryLab: Practical = {
  id: 'ug-liver-biliary',
  blockId: 'ug-liver-biliary',
  sex: 'female',
  title: 'The liver, gallbladder and bile ducts',
  region: 'Abdomen',
  minutes: 10,
  summary:
    'Tour the lobes of the liver, trace bile from the liver and gallbladder to the duodenum, and see why the portal vein visits the liver first.',
  objectives: [
    'Identify the main lobes and surface landmarks of the liver.',
    'Trace bile through the hepatic ducts, cystic duct and common bile duct to the duodenum.',
    'Explain the difference between the hepatic artery and the hepatic portal vein.',
  ],
  notes: [
    { ids: liverRight, name: 'Right lobe of liver', facts: [['Size', 'The largest lobe of the liver, tucked under the right ribs.']] },
    { ids: liverLeft, name: 'Left lobe of liver', facts: [['Boundary', 'Separated from the right lobe in front by the falciform ligament.']] },
    { ids: ['HRAF0488'], name: 'Falciform ligament', facts: [['Role', 'Anchors the front of the liver to the abdominal wall and separates right and left lobes.']] },
    { ids: [gallbladder], name: 'Gallbladder', facts: [['Role', 'Stores and concentrates bile between meals; contracts after fatty foods.']] },
    { ids: ['HRAF0500'], name: 'Common hepatic duct', facts: [['Formed by', 'Union of the right and left hepatic ducts leaving the liver.']] },
    { ids: [cysticDuct], name: 'Cystic duct', facts: [['Role', 'Two-way channel connecting the gallbladder to the bile ducts.']] },
    { ids: [commonBileDuct], name: 'Common bile duct', facts: [['Formed by', 'Union of the common hepatic duct and the cystic duct.'], ['Destination', 'Duodenum.']] },
    { ids: ['HRAF0696'], name: 'Hepatic portal vein', facts: [['Role', 'Carries nutrient-rich blood from the digestive tract straight to the liver.']] },
  ],
  names: [
    { ids: [gallbladder], name: 'Gallbladder', step: 2, hint: 'Find the pear-shaped sac tucked beneath the right side of the liver.', fact: 'It stores and concentrates bile made by the liver.' },
    { ids: ['HRAF0500'], name: 'Common hepatic duct', step: 3, hint: 'Find the short duct formed where the right and left liver ducts meet.', fact: 'It carries bile out of the liver toward the cystic duct junction.' },
    { ids: [commonBileDuct], name: 'Common bile duct', step: 4, hint: 'Find the longer duct descending behind the duodenum toward the pancreas.', fact: 'It delivers bile into the descending duodenum.' },
    { ids: ['HRAF0696'], name: 'Hepatic portal vein', aliases: ['Portal vein'], step: 5, hint: 'Find the wide vein entering the underside of the liver from below.', fact: 'It brings blood rich in absorbed nutrients from the bowel.' },
  ],
  steps: [
    {
      title: 'Meet the lobes of the liver',
      short: 'Liver lobes',
      only: [...liverLobes, gallbladder],
      highlight: liverRight,
      target: 'Right lobe of liver',
      angle: 0,
      ...spoken(
        { text: 'The liver is the largest gland in the body, sitting high under the right ribs. The falciform ligament divides its front into a large right lobe and a smaller left lobe.', labels: [['HRAF0482', 'Right lobe'], ['HRAF0477', 'Left lobe'], ['HRAF0488', 'Falciform ligament']] },
        { text: 'Turn to the back and underside to see two smaller lobes near the center: the quadrate lobe beside the gallbladder and the caudate lobe above it.', labels: [['HRAF0481', 'Quadrate lobe'], ['HRAF0486', 'Caudate lobe']], highlight: ['HRAF0481', 'HRAF0486'], angle: 175 },
      ),
      cue: 'Orbit from front to back to compare the broad front surface with the indented underside.',
    },
    {
      title: 'Store bile in the gallbladder',
      short: 'Gallbladder',
      only: [...liverLobes, ...biliaryTree],
      highlight: [gallbladder],
      focus: [gallbladder, cysticDuct, commonBileDuct, 'HRAF0481'],
      angle: -15,
      ...spoken(
        { text: 'Liver cells make bile all day to help break fats into tiny droplets. Between meals, the pear-shaped gallbladder tucks under the liver to store and concentrate that bile.', labels: [[gallbladder, 'Gallbladder'], ['HRAF0481', 'Quadrate lobe']] },
        { text: 'When fatty food reaches the small intestine, a hormone signals the gallbladder to squeeze bile out through the cystic duct.', labels: [[gallbladder, 'Gallbladder'], [cysticDuct, 'Cystic duct']] },
      ),
      cue: 'Look under the right edge of the liver to see how the gallbladder narrows into the cystic duct.',
    },
    {
      title: 'Join the hepatic and cystic ducts',
      short: 'Bile ducts',
      only: [...biliaryTree, ...duodenumF, ...pancreasF, pancreaticDuctF],
      highlight: [...hepaticDucts, cysticDuct],
      focus: biliaryTree,
      angle: 10,
      ...spoken(
        { text: 'With the liver hidden, follow the Y-shaped tree. The right and left hepatic ducts drain the liver and merge into the common hepatic duct.', labels: [['HRAF0498', 'Right hepatic duct'], ['HRAF0499', 'Left hepatic duct'], ['HRAF0500', 'Common hepatic duct']] },
        { text: 'Just below that junction, the cystic duct from the gallbladder joins the common hepatic duct to form the common bile duct.', labels: [[cysticDuct, 'Cystic duct'], [commonBileDuct, 'Common bile duct']] },
      ),
      cue: 'Trace the path from both liver ducts down to where the cystic duct joins from the side.',
    },
    {
      title: 'Deliver bile to the duodenum',
      short: 'Common bile duct',
      only: [...biliaryTree, ...duodenumF, ...pancreasF, pancreaticDuctF],
      highlight: [commonBileDuct, ampulla],
      focus: [commonBileDuct, ampulla, 'HRAF0508', 'HRAF0496'],
      angle: 165,
      ...spoken(
        { text: 'Seen from behind, the common bile duct descends behind the first part of the duodenum and passes next to the head of the pancreas.', labels: [[commonBileDuct, 'Common bile duct'], ['HRAF0496', 'Head of pancreas']] },
        { text: 'It meets the pancreatic duct at the hepatopancreatic ampulla, releasing both bile and pancreatic enzymes into the descending duodenum.', labels: [[ampulla, 'Ampulla'], ['HRAF0508', 'Duodenum']] },
      ),
      cue: 'Follow the common bile duct down behind the pancreas to where it enters the side of the duodenum.',
      clinical: 'A gallstone stuck in the common bile duct blocks bile from reaching the bowel, turning the skin and eyes yellow (jaundice).',
    },
    {
      title: 'Supply the liver from two vessels',
      short: 'Portal vein',
      only: [...portalVeins, ...hepaticArteries, ...biliaryTree, ...duodenumF, ...pancreasF],
      highlight: ['HRAF0696'],
      focus: [...portalVeins, ...hepaticArteries, commonBileDuct],
      angle: 15,
      ...spoken(
        { text: 'The liver receives blood from two sources. The proper hepatic artery brings oxygen-rich blood from the heart.', labels: [['HRAF0690', 'Proper hepatic artery'], ['HRAF0696', 'Hepatic portal vein']] },
        { text: 'The wide hepatic portal vein brings nutrient-rich blood straight from the digestive tract, so the liver can store nutrients and filter toxins before blood reaches the rest of the body.', labels: [['HRAF0696', 'Hepatic portal vein'], [commonBileDuct, 'Common bile duct']] },
      ),
      cue: 'Notice the three structures traveling together toward the liver: portal vein, hepatic artery and bile duct.',
    },
  ],
  questions: [
    choose(
      'Which ligament divides the front surface of the liver into its right and left lobes?',
      ['Coronary ligament', 'Falciform ligament', 'Round ligament of the femur', 'Inguinal ligament'],
      1,
      'The falciform ligament anchors the anterior liver to the abdominal wall and separates the right and left lobes.',
      { only: [...liverLobes, gallbladder], angle: 0 },
    ),
    tap(
      'Select the pear-shaped sac beneath the liver that stores and concentrates bile between meals.',
      [gallbladder],
      'Gallbladder',
      'The gallbladder stores bile produced by the liver and releases it when you eat fats.',
      { only: [...liverLobes, ...biliaryTree], focus: [gallbladder, cysticDuct, commonBileDuct, 'HRAF0481'], angle: -15 },
    ),
    tap(
      'Select the duct formed where the right and left hepatic ducts join, just above the cystic duct.',
      ['HRAF0500'],
      'Common hepatic duct',
      'The right and left hepatic ducts merge into the common hepatic duct before the cystic duct joins it.',
      { only: [...biliaryTree, ...duodenumF, ...pancreasF], focus: ['HRAF0500'], angle: 10 },
    ),
    choose(
      'A gallstone becomes wedged in the common bile duct near the duodenum. Which sign is most likely to appear?',
      [
        'Blood stops flowing through the hepatic artery',
        'Yellowing of the skin and eyes (jaundice)',
        'The stomach stops producing acid',
        'The spleen enlarges immediately',
      ],
      1,
      'Blocking the common bile duct backs bile pigments up into the bloodstream, causing jaundice.',
      { only: [...biliaryTree, ...duodenumF, ...pancreasF], focus: [commonBileDuct, ampulla, 'HRAF0508'], angle: 165 },
    ),
    tap(
      'Select the wide vein that brings nutrient-rich blood from the digestive tract straight to the liver.',
      ['HRAF0696'],
      'Hepatic portal vein',
      'The hepatic portal vein delivers freshly absorbed nutrients from the stomach and intestines to the liver first.',
      { only: [...portalVeins, ...hepaticArteries, ...biliaryTree, ...duodenumF], focus: ['HRAF0696'], angle: 15 },
    ),
  ],
  sources: [
    openstax('Accessory organs in digestion: the liver, pancreas and gallbladder', '23-6-accessory-organs-in-digestion-the-liver-pancreas-and-gallbladder'),
  ],
};

// 4. Male reproductive anatomy (Male)
const testes = fj(3142, 3138);
const epididymides = fj(3141, 3136);
const deferentDucts = fj(3140, 3135);
const seminalVesicles = fj(3143, 3137);
const prostate = 'FJ3139';
const bladder = 'FJ3149';
const urethra = 'FJ3148';
const penisParts = fj(3132, 3133, 3134);
const reproAll = [...testes, ...epididymides, ...deferentDucts, ...seminalVesicles, prostate, bladder, urethra, ...penisParts];

export const maleReproductiveLab = lab('ug-male-reproductive', {
  title: 'Male reproductive anatomy',
  region: 'Pelvis',
  minutes: 9,
  summary:
    'Follow sperm from the testes through the epididymis and ductus deferens, meet the accessory glands and trace the shared urethra.',
  objectives: [
    'Trace the pathway of sperm from the testis through the epididymis, ductus deferens and urethra.',
    'Explain what the seminal vesicles and prostate add to semen.',
    'Relate the position of the prostate and erectile tissues to the course of the urethra.',
  ],
  notes: [
    { ids: testes, name: 'Testis', facts: [['Role', 'Produces sperm and the hormone testosterone.'], ['Position', 'Housed in the scrotum to stay slightly cooler than core body temperature.']] },
    { ids: epididymides, name: 'Epididymis', facts: [['Role', 'Coiled tube along the back of each testis where sperm mature and are stored.']] },
    { ids: deferentDucts, name: 'Ductus deferens', facts: [['Also called', 'Vas deferens.'], ['Role', 'Muscular tube that carries sperm from the epididymis up into the pelvis.']] },
    { ids: seminalVesicles, name: 'Seminal vesicles', facts: [['Role', 'Paired glands behind the bladder that make most of the fluid volume of semen, rich in fructose.']] },
    { ids: [prostate], name: 'Prostate', facts: [['Location', 'Directly below the urinary bladder, surrounding the first part of the urethra.'], ['Role', 'Adds alkaline fluid that helps protect sperm.']] },
    { ids: [urethra], name: 'Urethra', facts: [['Role', 'Carries urine and semen out of the body at different times.']] },
    { ids: penisParts, name: 'Penis', facts: [['Erectile columns', 'Two corpora cavernosa above and one corpus spongiosum around the urethra.']] },
  ],
  names: [
    { ids: ['FJ3142'], name: 'Right testis', aliases: ['Testis', 'Testicle'], step: 1, hint: 'Find the oval organ that produces sperm and testosterone.', fact: 'Each testis sits outside the pelvic cavity in the scrotum.' },
    { ids: ['FJ3140'], name: 'Right deferent duct', aliases: ['Ductus deferens', 'Vas deferens', 'Right ductus deferens'], step: 2, hint: 'Find the long muscular tube ascending from the back of the testis.', fact: 'This tube is cut and sealed during a vasectomy.' },
    { ids: seminalVesicles, name: 'Seminal vesicles', aliases: ['Seminal vesicle'], step: 3, hint: 'Find the paired glands tucked behind the urinary bladder.', fact: 'They supply fructose-rich fluid that fuels sperm movement.' },
    { ids: [prostate], name: 'Prostate', aliases: ['Prostate gland'], step: 4, hint: 'Find the walnut-sized gland right beneath the urinary bladder.', fact: 'The urethra passes straight through the center of the prostate.' },
  ],
  steps: [
    {
      title: 'Start at the testes and epididymis',
      short: 'Testes',
      only: [...testes, ...epididymides, ...deferentDucts],
      highlight: testes,
      target: 'Testes',
      focus: [...testes, ...epididymides],
      angle: 20,
      ...spoken(
        { text: 'The paired testes sit in the scrotum, slightly cooler than core body temperature so sperm can develop normally. They also produce testosterone.', labels: [['FJ3142', 'Right testis'], ['FJ3138', 'Left testis']] },
        { text: 'New sperm move into the coiled epididymis along the back edge of each testis, where they finish maturing and wait for ejaculation.', labels: [['FJ3141', 'Right epididymis'], ['FJ3142', 'Right testis']], highlight: epididymides, angle: 150 },
      ),
      cue: 'Turn slightly to the side to see how each epididymis hugs the back of its testis.',
    },
    {
      title: 'Ascend through the ductus deferens',
      short: 'Ductus deferens',
      only: reproAll,
      highlight: deferentDucts,
      target: 'Ductus deferens',
      focus: [...testes, ...deferentDucts, bladder],
      angle: 50,
      ...spoken(
        { text: 'During ejaculation, each ductus deferens, or vas deferens, contracts to carry sperm upward from the epididymis into the pelvic cavity.', labels: [['FJ3140', 'Right deferent duct'], [bladder, 'Urinary bladder']] },
        { text: 'Each tube arches up and loops behind the urinary bladder toward the prostate.', labels: [['FJ3140', 'Right deferent duct'], ['FJ3135', 'Left deferent duct']] },
      ),
      cue: 'Follow the long curved path of the ductus deferens from the lower scrotum up behind the bladder.',
      clinical: 'A vasectomy interrupts both deferent ducts so sperm cannot leave, while testosterone production and hormone balance stay normal.',
    },
    {
      title: 'Add fluid from the seminal vesicles',
      short: 'Seminal vesicles',
      only: reproAll,
      highlight: seminalVesicles,
      target: 'Seminal vesicles',
      focus: [...seminalVesicles, prostate, bladder],
      angle: 155,
      ...spoken(
        { text: 'Turn behind the urinary bladder to see the paired seminal vesicles. They produce most of the liquid volume of semen, including fructose to fuel sperm.', labels: [['FJ3143', 'Right seminal vesicle'], [bladder, 'Urinary bladder']] },
        { text: 'Each seminal vesicle joins a ductus deferens to form a short ejaculatory duct that enters the back of the prostate.', labels: [['FJ3143', 'Right seminal vesicle'], [prostate, 'Prostate']] },
      ),
      cue: 'Look behind the bladder to spot the two bumpy seminal vesicles sitting just above the prostate.',
    },
    {
      title: 'Pass through the prostate gland',
      short: 'Prostate',
      only: reproAll,
      highlight: [prostate],
      focus: [prostate, bladder, ...seminalVesicles],
      angle: 35,
      ...spoken(
        { text: 'The walnut-sized prostate sits directly below the urinary bladder and wraps completely around the upper part of the urethra.', labels: [[prostate, 'Prostate'], [bladder, 'Urinary bladder']] },
        { text: 'Its slightly alkaline secretion helps neutralize acidity in the reproductive tract and keeps sperm active.', labels: [[prostate, 'Prostate'], [urethra, 'Urethra']] },
      ),
      cue: 'Notice how the bladder rests directly on top of the prostate.',
      clinical: 'Because the prostate rings the urethra, age-related enlargement can squeeze the passage and make urination slow or frequent.',
    },
    {
      title: 'Follow the urethra and external genitalia',
      short: 'Urethra and penis',
      only: reproAll,
      highlight: [urethra, ...penisParts],
      target: 'Urethra and penis',
      focus: [urethra, ...penisParts, prostate],
      angle: 55,
      ...spoken(
        { text: 'Below the prostate, the urethra carries urine and semen out at different times. It runs inside the lower erectile column, the corpus spongiosum.', labels: [[urethra, 'Urethra'], ['FJ3133', 'Corpus spongiosum']] },
        { text: 'Two upper columns, the corpora cavernosa, fill with blood during erection, while the expanded glans forms the sensitive tip.', labels: [['FJ3132', 'Corpus cavernosum'], ['FJ3134', 'Glans penis']] },
      ),
      cue: 'Trace the urethra from beneath the prostate all the way through the corpus spongiosum to the glans.',
    },
  ],
  questions: [
    tap(
      'Select the right-sided organ where sperm and testosterone are produced.',
      ['FJ3142'],
      'Right testis',
      'Sperm develop in the seminiferous tubules of the testis, which also produces testosterone.',
      { only: reproAll, focus: [...testes, ...epididymides], angle: 25 },
    ),
    choose(
      'After a vasectomy interrupts both deferent ducts, why does semen volume stay almost the same?',
      [
        'Sperm bypass the cut and keep entering the urethra',
        'The urinary bladder replaces the missing fluid with urine',
        'Most of the fluid is added past the cut, by other glands',
        'The epididymis pumps extra fluid directly into the urethra',
      ],
      2,
      'Sperm make up only a small fraction of semen; the seminal vesicles and prostate add most of the fluid downstream of the cut.',
      { only: reproAll, focus: [...testes, ...deferentDucts, bladder], angle: 50 },
    ),
    tap(
      'Select the paired glands behind the bladder that add fructose-rich fluid to semen.',
      seminalVesicles,
      'Seminal vesicles',
      'The seminal vesicles sit posterior to the bladder and provide most of the fluid volume of semen.',
      { only: reproAll, focus: [...seminalVesicles, prostate, bladder], angle: 155 },
    ),
    tap(
      'Select the walnut-sized gland right beneath the urinary bladder that surrounds the upper urethra.',
      [prostate],
      'Prostate',
      'The prostate sits directly below the bladder and wraps around the first segment of the urethra.',
      { only: reproAll, focus: [prostate], angle: 35 },
    ),
    choose(
      'Which erectile column of the penis surrounds the urethra on its way to the glans?',
      ['Corpus cavernosum', 'Corpus spongiosum', 'Epididymis', 'Ductus deferens'],
      1,
      'The urethra runs through the lower erectile column, the corpus spongiosum, while two corpora cavernosa lie above it.',
      { only: reproAll, focus: [urethra, ...penisParts], angle: 55 },
    ),
  ],
  sources: [
    openstax('Anatomy and physiology of the testicular reproductive system', '27-1-anatomy-and-physiology-of-the-testicular-reproductive-system'),
  ],
});

// 5. Autonomic nervous system: sympathetic vs. parasympathetic outflow (Male)
const thoracicSpine = fj(3158, 3160, 3163, 3166, 3169, 3171, 3173, 3174, 3175, 3154, 3155, 3156);
const lowerThoracicSpine = fj(3175, 3154, 3155, 3156);
const sympTrunks = ['ZA:sympathetic-trunk-l', 'ZA:sympathetic-trunk-r'];
const sympGanglia = ['ZA:sympathetic-ganglia-l', 'ZA:sympathetic-ganglia-r'];
const sympNerves = ['ZA:sympathetic-nerves-l', 'ZA:sympathetic-nerves-r'];
const sympAll = [...sympTrunks, ...sympGanglia, ...sympNerves];
const vagusPair = ['ZA:vagus-l', 'ZA:vagus-r'];
const adrenals = ['FJ3129', 'FJ3130'];
const kidneys = ['FJ3145', 'FJ3147'];
const ansOrgans = ['FJ2428', 'FJ2541', 'FJ2563', 'FJ2564'];

export const autonomicLab = lab('ug-autonomic', {
  title: 'Fight or flight, rest and digest',
  region: 'Thorax and abdomen',
  minutes: 10,
  summary:
    'Find the two sets of nerves that run your heart and stomach without your help, and see how they pull in opposite directions.',
  objectives: [
    'Contrast thoracolumbar sympathetic outflow with craniosacral parasympathetic outflow.',
    'Trace the sympathetic trunks and vagus nerves to shared target organs such as the heart and stomach.',
    'Explain how sympathetic fibers stimulate the adrenal glands to release hormones into the bloodstream.',
  ],
  notes: [
    { ids: sympTrunks, name: 'Sympathetic trunks', facts: [['Origin', 'Thoracic and upper lumbar spinal cord (T1 to L2).'], ['Role', 'Drive fight-or-flight responses across the body.']] },
    { ids: sympGanglia, name: 'Sympathetic ganglia', facts: [['Position', 'Paired chains running along both sides of the vertebral column.'], ['Role', 'Relay sites where preganglionic fibers synapse on postganglionic neurons.']] },
    { ids: sympNerves, name: 'Sympathetic nerves', facts: [['Role', 'Carry postganglionic and splanchnic signals out to thoracic and abdominal organs.']] },
    { ids: vagusPair, name: 'Vagus nerves', facts: [['Cranial nerve', 'CN X, the main parasympathetic pathway to the trunk.'], ['Role', 'Slows heart rate and promotes digestion and energy storage.']] },
    { ids: ['FJ2428'], name: 'Heart', facts: [['Dual innervation', 'Sympathetic fibers speed rate and force; vagus fibers slow resting rate.']] },
    { ids: ['FJ2564'], name: 'Stomach', facts: [['Dual innervation', 'Vagus fibers boost motility and acid secretion; sympathetic fibers slow digestion.']] },
    { ids: adrenals, name: 'Adrenal glands', facts: [['Position', 'Cap the upper poles of both kidneys.'], ['Medulla', 'Acts like a modified sympathetic ganglion, releasing epinephrine into the blood.']] },
  ],
  names: [
    { ids: sympTrunks, name: 'Sympathetic trunks', aliases: ['Sympathetic chain', 'Sympathetic chains'], step: 2, hint: 'Find the paired nerve cords running along both sides of the thoracic vertebrae.', fact: 'Preganglionic fibers enter these trunks from T1 through L2.' },
    { ids: vagusPair, name: 'Vagus nerves', aliases: ['Vagus nerve', 'CN X', 'Cranial nerve X'], step: 3, hint: 'Find the paired cranial nerves descending beside the trachea and esophagus.', fact: 'The vagus nerves carry most parasympathetic outflow to thoracic and abdominal organs.' },
    { ids: ['FJ2564'], name: 'Stomach', step: 4, hint: 'Find the J-shaped digestive pouch below the heart and diaphragm.', fact: 'Parasympathetic vagus signals increase gastric motility and secretion.' },
    { ids: adrenals, name: 'Adrenal glands', aliases: ['Adrenal gland', 'Suprarenal glands'], step: 5, hint: 'Find the paired triangular glands resting on top of the kidneys.', fact: 'Sympathetic stimulation triggers the adrenal medulla to release epinephrine.' },
  ],
  steps: [
    {
      title: 'Meet the two divisions',
      short: 'Two divisions',
      only: [...thoracicSpine, ...sympAll, ...vagusPair, ...ansOrgans],
      highlight: [...sympTrunks, ...vagusPair],
      focus: [...sympTrunks, ...vagusPair, 'FJ2428'],
      angle: 15,
      ...spoken(
        { text: 'You do not decide how fast your heart beats or when your stomach churns. The autonomic nervous system does that. It has two divisions.', labels: [['ZA:sympathetic-trunk-r', 'Sympathetic trunk'], ['ZA:vagus-r', 'Vagus nerve']] },
        { text: 'The sympathetic division starts in the chest and upper lumbar part of the spinal cord. The parasympathetic division starts in the brainstem and sacrum. Its biggest nerve is the vagus.', labels: [['ZA:sympathetic-trunk-l', 'Sympathetic trunk'], ['ZA:vagus-l', 'Vagus nerve'], ['FJ2428', 'Heart']] },
      ),
      cue: 'Compare the thin chains beside the spine with the vagus nerves that run down to the heart and stomach.',
    },
    {
      title: 'Follow the sympathetic chain',
      short: 'Sympathetic chain',
      only: [...thoracicSpine, ...sympAll, 'FJ1931'],
      highlight: [...sympTrunks, ...sympGanglia],
      focusBounds: [[-0.05, 1.27, -0.1], [0.05, 1.45, 0]],
      angle: -58,
      ...spoken(
        { text: 'Sympathetic fibers leave the cord between T1 and L2. They enter a long chain of nerve tissue on each side of the spine, the sympathetic trunk.', labels: [['ZA:sympathetic-trunk-r', 'Right sympathetic trunk'], ['ZA:sympathetic-ganglia-r', 'Sympathetic ganglia']] },
        { text: 'The small swellings are ganglia, where one nerve cell passes the signal to the next. From there, branches reach the organs and prepare you for fight or flight.', labels: [['ZA:sympathetic-nerves-r', 'Sympathetic nerves'], ['FJ1931', 'Thoracic aorta']] },
      ),
      cue: 'Follow the chain down and count a few of the small swellings beside the vertebrae.',
    },
    {
      title: 'Trace the vagus nerves to the organs',
      short: 'Vagus nerves',
      only: [...vagusPair, ...ansOrgans, 'FJ3411'],
      highlight: vagusPair,
      focus: [...vagusPair, 'FJ2541', 'FJ2428'],
      angle: 15,
      ...spoken(
        { text: 'The vagus nerves come down from the brainstem, one on each side. They are cranial nerve X and carry most parasympathetic signals to the chest and belly.', labels: [['ZA:vagus-r', 'Right vagus nerve'], ['ZA:vagus-l', 'Left vagus nerve']] },
        { text: 'They run beside the windpipe and esophagus to the heart and stomach. Their signals help the body rest and digest.', labels: [['FJ2541', 'Trachea'], ['FJ2563', 'Esophagus'], ['FJ2564', 'Stomach']] },
      ),
      cue: 'Follow both vagus nerves from the upper chest down behind the heart toward the stomach.',
    },
    {
      title: 'Compare the heart and stomach',
      short: 'Heart and stomach',
      only: [...ansOrgans, ...sympTrunks, ...sympNerves, ...vagusPair],
      highlight: ['FJ2428', 'FJ2564'],
      focus: ['FJ2428', 'FJ2564', ...vagusPair],
      angle: 20,
      ...spoken(
        { text: 'Most organs get signals from both divisions. Sympathetic signals make the heart beat faster and harder. The vagus slows it down.', labels: [['FJ2428', 'Heart'], ['ZA:vagus-r', 'Vagus nerve']] },
        { text: 'At the stomach, the roles are reversed. The vagus increases acid and churning. Sympathetic signals slow digestion.', labels: [['FJ2564', 'Stomach'], ['ZA:sympathetic-trunk-l', 'Sympathetic trunk']] },
      ),
      cue: 'Point to the heart, then the stomach. Say which division speeds up each one.',
      clinical: 'At rest, the vagus keeps the heart slow. Atropine blocks its signals, so the heart speeds up.',
    },
    {
      title: 'Send the alarm through the blood',
      short: 'Adrenal glands',
      only: [...adrenals, ...kidneys, 'FJ1932', ...lowerThoracicSpine, ...sympAll],
      highlight: adrenals,
      focus: [...adrenals, ...kidneys],
      angle: 15,
      ...spoken(
        { text: 'An adrenal gland sits on top of each kidney. Sympathetic fibers run straight to its inner part, the medulla, without stopping at a ganglion.', labels: [['FJ3130', 'Right adrenal gland'], ['FJ3129', 'Left adrenal gland'], ['FJ3147', 'Right kidney']] },
        { text: 'The medulla then releases epinephrine and norepinephrine into the blood. That spreads the fight-or-flight response through the whole body and makes it last longer.', labels: [['FJ3130', 'Right adrenal gland'], ['FJ1932', 'Abdominal aorta']] },
      ),
      cue: 'Spot the two adrenal glands capping the kidneys beside the abdominal aorta.',
    },
  ],
  questions: [
    choose(
      'Where in the spinal cord do sympathetic fibers begin?',
      [
        'The upper neck segments (C1 to C4)',
        'The chest and upper lumbar segments (T1 to L2)',
        'The middle sacral segments (S2 to S4)',
        'The lower lumbar segments (L3 to L5)',
      ],
      1,
      'Sympathetic fibers leave the cord from T1 to L2. That is why this division is also called thoracolumbar.',
      { only: [...thoracicSpine, ...sympAll, ...vagusPair, ...ansOrgans], focus: [...sympTrunks, ...vagusPair], angle: 15 },
    ),
    choose(
      'On the way to the heart, where do sympathetic signals usually pass from one nerve cell to the next?',
      [
        'In the outer layer of the brain',
        'In the ganglia beside the spine',
        'Inside the wall of the heart',
        'In the vagus nerve',
      ],
      1,
      'The signal is passed on in the ganglia of the sympathetic trunk. Parasympathetic signals are passed on much closer to the organ.',
      { only: [...thoracicSpine, ...sympAll, 'FJ1931'], focus: [...sympTrunks, ...sympGanglia], angle: 20 },
    ),
    choose(
      'Which nerve carries most rest-and-digest signals to the heart, airways and stomach?',
      [
        'Phrenic nerve',
        'Vagus nerve',
        'Hypoglossal nerve',
        'Accessory nerve',
      ],
      1,
      'The vagus, cranial nerve X, serves these organs. The phrenic nerve runs through the chest too, but it moves the diaphragm.',
      { only: [...vagusPair, ...ansOrgans, 'FJ3411'], focus: [...vagusPair, 'FJ2428'], angle: 15 },
    ),
    tap(
      'Select the organ that churns more and makes more acid during rest and digest.',
      ['FJ2564'],
      'Stomach',
      'The vagus increases churning and acid in the stomach. Sympathetic signals slow them.',
      { only: [...ansOrgans, ...sympTrunks, ...vagusPair], focus: ['FJ2428', 'FJ2564'], angle: 20 },
    ),
    tap(
      'Select the glands on top of the kidneys that release epinephrine into the blood.',
      adrenals,
      'Adrenal gland',
      'Sympathetic fibers reach the inner part of each adrenal gland, which releases epinephrine and norepinephrine into the blood.',
      { only: [...adrenals, ...kidneys, 'FJ1932', ...lowerThoracicSpine], focus: [...adrenals, ...kidneys], angle: 15 },
    ),
  ],
  sources: [
    openstax('Divisions of the autonomic nervous system', '15-1-divisions-of-the-autonomic-nervous-system'),
    openstax('Autonomic reflexes and homeostasis', '15-2-autonomic-reflexes-and-homeostasis'),
  ],
});

// 6. Deep brain structures: diencephalon, limbic system and basal nuclei (Male)
const corpusCallosum = ['FJ1742'];
const thalamus = ['FJ1782', 'FJ1827'];
const hypothalamus = ['FJ1760', 'FJ1808'];
const hippocampus = ['FJ1759', 'FJ1807'];
const amygdala = ['FJ1753', 'FJ1829'];
const fornix = ['FJ1756', 'FJ1804'];
const caudate = ['FJ1754', 'FJ1802'];
const putamen = ['FJ1776', 'FJ1823'];
const globusPallidus = ['FJ1757', 'FJ1805'];
const midbrain = ['FJ1770', 'FJ1817'];
const deepBrainstem = [...midbrain, 'FJ1775', 'FJ1822', 'FJ1769', 'FJ1831'];
const diencephalonContext = [...thalamus, ...hypothalamus, 'FJ1796', 'FJ1795'];
const limbicAll = [...hippocampus, ...amygdala, ...fornix];
const basalAll = [...caudate, ...putamen, ...globusPallidus];
const deepBrainAll = [...corpusCallosum, ...diencephalonContext, ...limbicAll, ...basalAll, ...deepBrainstem];

export const deepBrainLab = lab('ug-deep-brain', {
  title: 'Deep inside the brain',
  region: 'Head',
  minutes: 10,
  summary:
    'Look under the wrinkled surface to find the parts that pass on signals, keep the body steady, make memories and smooth your movements.',
  objectives: [
    'Locate the corpus callosum and distinguish the thalamus from the hypothalamus in the diencephalon.',
    'Trace the hippocampus, amygdala and fornix of the limbic system and state their core roles.',
    'Identify the caudate nucleus, putamen and globus pallidus and explain how basal nuclei smooth movement.',
  ],
  notes: [
    { ids: corpusCallosum, name: 'Corpus callosum', facts: [['Role', 'Broad white-matter bridge linking the left and right cerebral hemispheres.']] },
    { ids: thalamus, name: 'Thalamus', facts: [['Division', 'Largest part of the diencephalon.'], ['Role', 'Relays nearly all sensory information to the cerebral cortex.']] },
    { ids: hypothalamus, name: 'Hypothalamus', facts: [['Position', 'Lies just below the thalamus, above the pituitary gland.'], ['Role', 'Controls homeostasis, autonomic output and pituitary hormones.']] },
    { ids: hippocampus, name: 'Hippocampus', facts: [['System', 'Limbic system.'], ['Role', 'Consolidates new short-term experiences into long-term memories.']] },
    { ids: amygdala, name: 'Amygdala', facts: [['Position', 'Almond-shaped nucleus sitting just in front of the hippocampus.'], ['Role', 'Evaluates threat, fear and emotional salience.']] },
    { ids: fornix, name: 'Fornix', facts: [['Role', 'C-shaped white-matter tract arching from the hippocampus toward the hypothalamus.']] },
    { ids: caudate, name: 'Caudate nucleus', facts: [['Group', 'Basal nuclei.'], ['Shape', 'C-shaped nucleus curving over the thalamus and putamen.']] },
    { ids: putamen, name: 'Putamen', facts: [['Group', 'Basal nuclei; pairs with the caudate as the striatum.'], ['Role', 'Helps plan and regulate voluntary motor programs.']] },
    { ids: globusPallidus, name: 'Globus pallidus', facts: [['Position', 'Tucked medial to the putamen.'], ['Role', 'Sends inhibitory output back to the thalamus to quiet unwanted movement.']] },
  ],
  names: [
    { ids: corpusCallosum, name: 'Corpus callosum', step: 1, hint: 'Find the thick arching white-matter bridge sitting at the top of this deep view.', fact: 'Hundreds of millions of axons cross through it to coordinate both hemispheres.' },
    { ids: thalamus, name: 'Thalamus', step: 2, hint: 'Find the paired egg-shaped relay centers sitting at the core of the diencephalon.', fact: 'Almost every sensory pathway except smell stops here before reaching cortex.' },
    { ids: hippocampus, name: 'Hippocampus', step: 3, hint: 'Find the curved limbic structures tucked in the lower back part of the arch.', fact: 'Damage to both sides prevents forming new declarative memories.' },
    { ids: putamen, name: 'Putamen', step: 4, hint: 'Find the large outer shell-shaped basal nucleus sitting lateral to the thalamus.', fact: 'Together with the caudate nucleus, it forms the striatum.' },
  ],
  steps: [
    {
      title: 'Cross the bridge',
      short: 'Corpus callosum',
      only: deepBrainAll,
      highlight: corpusCallosum,
      focus: [...corpusCallosum, ...thalamus, ...caudate],
      angle: 35,
      ...spoken(
        { text: 'The wrinkled outer brain is hidden here. The thick arch on top is the corpus callosum, the bridge between the left and right halves of the brain.', labels: [['FJ1742', 'Corpus callosum']] },
        { text: 'Three groups sit under the bridge. The thalamus is in the middle, the parts for memory and emotion curve around it, and the movement centers lie to the sides.', labels: [['FJ1827', 'Thalamus'], ['FJ1802', 'Caudate nucleus'], ['FJ1807', 'Hippocampus']] },
      ),
      cue: 'Turn the model and see how the corpus callosum forms a roof over everything else.',
    },
    {
      title: 'Find the relay station',
      short: 'Thalamus',
      only: [...corpusCallosum, ...diencephalonContext, ...deepBrainstem],
      highlight: thalamus,
      focus: [...thalamus, ...hypothalamus, 'FJ1796'],
      angle: 45,
      ...spoken(
        { text: 'The two egg-shaped halves of the thalamus sit in the middle. Almost everything you see, hear or touch passes through here on its way to the outer brain.', labels: [['FJ1827', 'Right thalamus'], ['FJ1782', 'Left thalamus']] },
        { text: 'Just below it is the hypothalamus. It controls body temperature, hunger and thirst, and it directs the pituitary gland underneath. Together with the thalamus, it belongs to the diencephalon.', labels: [['FJ1808', 'Hypothalamus'], ['FJ1796', 'Pituitary gland']], highlight: [...hypothalamus, 'FJ1796'] },
      ),
      cue: 'Start at the large thalamus and work down to the small hypothalamus, then to the pituitary.',
    },
    {
      title: 'Trace memory and emotion',
      short: 'Limbic system',
      only: [...corpusCallosum, ...thalamus, ...hypothalamus, ...limbicAll],
      highlight: [...hippocampus, ...amygdala, ...fornix],
      focus: [...limbicAll, ...thalamus],
      angle: 60,
      ...spoken(
        { text: 'These curved parts belong to the limbic system. The hippocampus helps make new memories. The amygdala, at its front end, handles fear and other emotions.', labels: [['FJ1807', 'Right hippocampus'], ['FJ1829', 'Right amygdala']] },
        { text: 'The fornix is a bundle of fibers that arches from the hippocampus toward the hypothalamus. It carries signals from one to the other.', labels: [['FJ1804', 'Right fornix'], ['FJ1808', 'Hypothalamus']] },
      ),
      cue: 'Follow the curve from the amygdala, back along the hippocampus and up over the fornix.',
      clinical: 'If both sides of the hippocampus are damaged, a person may not remember new events, while older memories and learned skills can remain.',
    },
    {
      title: 'Meet the movement centers',
      short: 'Basal nuclei',
      only: [...basalAll, ...thalamus, ...deepBrainstem],
      highlight: [...caudate, ...putamen],
      focus: [...basalAll, ...thalamus],
      angle: 50,
      ...spoken(
        { text: 'The basal nuclei sit around the thalamus on each side. The caudate nucleus has a large head in front and a long tail that curves back and down.', labels: [['FJ1802', 'Right caudate nucleus'], ['FJ1827', 'Right thalamus']] },
        { text: 'The broad putamen lies to the outside. It and the caudate receive plans from the outer brain and help turn them into smooth movement.', labels: [['FJ1823', 'Right putamen'], ['FJ1802', 'Right caudate nucleus']] },
      ),
      cue: 'Turn to the side. The caudate curves above, and the putamen covers the outside like a shell.',
    },
    {
      title: 'Lift off the shell',
      short: 'Globus pallidus',
      only: [...basalAll.filter((id) => id !== 'FJ1823'), ...thalamus, ...midbrain],
      highlight: ['FJ1805'],
      target: 'Right globus pallidus',
      focus: [...globusPallidus, 'FJ1776', ...thalamus],
      angle: -60,
      ...spoken(
        { text: 'The right putamen is hidden here. Just inside it lies the globus pallidus, the main way out of the basal nuclei.', labels: [['FJ1805', 'Right globus pallidus'], ['FJ1802', 'Right caudate nucleus']] },
        { text: 'Its signals go back through the thalamus. They let the movement you want go ahead and hold back the ones you do not want.', labels: [['FJ1805', 'Right globus pallidus'], ['FJ1827', 'Right thalamus']] },
      ),
      cue: 'Turn to the left side, where the putamen is still in place, and see how it covers the globus pallidus.',
      clinical: 'The basal nuclei need dopamine from the midbrain. When those cells are lost, movement becomes slow and stiff and a hand may shake at rest. This is Parkinson disease.',
    },
  ],
  questions: [
    tap(
      'Select the broad white-matter bridge that connects the left and right cerebral hemispheres.',
      corpusCallosum,
      'Corpus callosum',
      'The corpus callosum is the largest commissural tract, allowing the two hemispheres to share information.',
      { only: [...corpusCallosum, ...thalamus, ...hypothalamus, ...limbicAll], focus: [...corpusCallosum, ...thalamus], angle: 35 },
    ),
    tap(
      'Select the paired egg-shaped relay stations that route almost all sensory signals to the cerebral cortex.',
      thalamus,
      'Thalamus',
      'The right and left thalamus form the major sensory relay gateway of the diencephalon.',
      { only: [...corpusCallosum, ...diencephalonContext, ...deepBrainstem], focus: [...thalamus, ...hypothalamus], angle: 45 },
    ),
    tap(
      'Select the curved limbic structures that help consolidate new experiences into long-term memories.',
      hippocampus,
      'Hippocampus',
      'Each hippocampus curves through the temporal lobe and is essential for forming new declarative memories.',
      { only: [...corpusCallosum, ...thalamus, ...hypothalamus, ...limbicAll], focus: hippocampus, angle: 75 },
    ),
    choose(
      'Which diencephalon region directly below the thalamus regulates body temperature, hunger, thirst and pituitary hormones?',
      ['Corpus callosum', 'Hypothalamus', 'Globus pallidus', 'Putamen'],
      1,
      'The hypothalamus sits immediately beneath the thalamus and serves as the master homeostatic and neuroendocrine control center.',
      { only: [...diencephalonContext, ...basalAll], focus: [...thalamus, ...hypothalamus, 'FJ1796'], angle: 45 },
    ),
    choose(
      'What is the main function of the basal nuclei (caudate, putamen and globus pallidus)?',
      [
        'Carrying signals from the eyes to the back of the brain',
        'Making the fluid that fills the ventricles of the brain',
        'Choosing and smoothing the movements you want to make',
        'Setting the rhythm of breathing during sleep',
      ],
      2,
      'The basal nuclei form feedback loops with the cortex and thalamus to initiate desired movements and inhibit competing ones.',
      { only: [...basalAll, ...thalamus, ...midbrain], focus: [...basalAll, ...thalamus], angle: 25 },
    ),
  ],
  sources: [
    openstax('The central nervous system', '13-2-the-central-nervous-system'),
  ],
});

// 7. Lungs, lobes, hilum and pleural cavities (Female HRA)
const rightUpperLobe = hra(762, 763, 764);
const rightMiddleLobe = hra(759, 760);
const rightLowerLobe = hra(753, 754, 755, 756, 757);
const rightLungAll = [...rightUpperLobe, ...rightMiddleLobe, ...rightLowerLobe];
const leftUpperProper = hra(742, 743, 744);
const leftLingula = hra(741, 745);
const leftLowerLobe = hra(746, 747, 748, 749, 750);
const leftLungAll = [...leftUpperProper, ...leftLingula, ...leftLowerLobe];
const femaleAirways = hra(773, 775, 776, 778, 797, 796, 798, 782, 783);
const femalePulmArteries = hra(727, 728, 726);
const femalePulmVeins = hra(704, 703, 702, 705);

export const lungsPleuraLab: Practical = {
  id: 'ug-lungs-pleura',
  blockId: 'ug-lungs-pleura',
  sex: 'female',
  title: 'Inside the lungs and their linings',
  region: 'Thorax',
  minutes: 9,
  summary:
    'Compare the three-lobed right lung with the two-lobed left lung, inspect the airway and vessels at the hilum, and see how pleural cavities keep each lung inflated.',
  objectives: [
    'Explain how separate pleural cavities and the diaphragm support lung expansion.',
    'Contrast the three lobes of the right lung with the two lobes and cardiac notch of the left lung.',
    'Identify the main bronchi, pulmonary arteries and pulmonary veins entering the lung root.',
  ],
  notes: [
    { ids: rightUpperLobe, name: 'Right superior lobe', facts: [['Fissure', 'Separated from the middle lobe by the horizontal fissure.']] },
    { ids: rightMiddleLobe, name: 'Right middle lobe', facts: [['Position', 'Wedge-shaped lobe on the front and side of the right lung.']] },
    { ids: rightLowerLobe, name: 'Right inferior lobe', facts: [['Position', 'Rested on the right dome of the diaphragm behind the oblique fissure.']] },
    { ids: leftLingula, name: 'Lingula of left lung', facts: [['Landmark', 'Tongue-like projection of the left upper lobe below the cardiac notch.']] },
    { ids: ['HRAF0773'], name: 'Trachea', facts: [['Division', 'Splits at the carina into the right and left main bronchi.']] },
    { ids: ['HRAF0775'], name: 'Carina', facts: [['Landmark', 'Internal cartilage ridge at the lower end of the trachea where the airway forks.']] },
    { ids: ['HRAF0776', 'HRAF0778'], name: 'Main bronchi', facts: [['Asymmetry', 'The right main bronchus is wider, shorter and steeper than the left.']] },
    { ids: femalePulmArteries, name: 'Pulmonary arteries', facts: [['Blood', 'Carry deoxygenated blood from the right ventricle into each lung hilum.']] },
    { ids: femalePulmVeins, name: 'Pulmonary veins', facts: [['Blood', 'Return oxygenated blood from both lungs to the left atrium.']] },
    { ids: ['FIT:diaphragm'], name: 'Diaphragm', facts: [['Role', 'Primary breathing muscle forming the floor beneath both pleural cavities.']] },
  ],
  names: [
    { ids: rightMiddleLobe, name: 'Right middle lobe', step: 2, hint: 'Find the wedge-shaped lobe sitting between the upper and lower lobes on the right.', fact: 'Only the right lung has a middle lobe.' },
    { ids: leftLingula, name: 'Lingula', aliases: ['Lingula of left lung', 'Lingula of the left upper lobe'], step: 3, hint: 'Find the tongue-shaped lower tip of the left upper lobe beside the heart.', fact: 'It borders the cardiac notch where the heart leans left.' },
    { ids: ['HRAF0776'], name: 'Right main bronchus', step: 4, hint: 'Find the shorter, steeper main airway leaving the carina to the right.', fact: 'Its steep angle makes aspirated objects more likely to enter the right lung.' },
    { ids: ['HRAF0728'], name: 'Right pulmonary artery', step: 5, hint: 'Find the vessel carrying blood from the pulmonary trunk toward the right lung root.', fact: 'Pulmonary arteries carry deoxygenated blood to the lungs for gas exchange.' },
  ],
  steps: [
    {
      title: 'Frame the lungs inside their pleural cavities',
      short: 'Pleural cavities',
      only: [...rightLungAll, ...leftLungAll, ...heartChambers, 'HRAF0773', 'FIT:diaphragm'],
      highlight: [...rightLungAll, ...leftLungAll],
      focus: [...rightLungAll, ...leftLungAll, ...heartChambers],
      angle: 0,
      ...spoken(
        { text: 'Each lung sits inside its own pleural cavity on either side of the heart, resting directly above the dome of the diaphragm.', labels: [['HRAF0762', 'Right lung'], ['HRAF0742', 'Left lung'], ['FIT:diaphragm', 'Diaphragm']] },
        { text: 'Visceral pleura hugs the lung surface while parietal pleura lines the chest wall. Negative pressure and a thin fluid film between them keep each lung expanded.', labels: [['HRAF0617', 'Heart'], ['HRAF0773', 'Trachea']] },
      ),
      cue: 'Notice how the heart sits between the two lungs and tilts slightly toward the left.',
      clinical: 'Because the two pleural cavities are separate, air entering one cavity (a pneumothorax) can collapse that lung while the opposite lung stays inflated.',
    },
    {
      title: 'Count the three lobes of the right lung',
      short: 'Right lung',
      only: [...rightLungAll, 'HRAF0773', 'HRAF0775', 'HRAF0776'],
      highlight: rightMiddleLobe,
      focus: rightLungAll,
      angle: -60,
      ...spoken(
        { text: 'The right lung is shorter and wider to leave room for the liver beneath the diaphragm. Two fissures divide it into three lobes: superior, middle and inferior.', labels: [['HRAF0763', 'Superior lobe'], ['HRAF0759', 'Middle lobe'], ['HRAF0755', 'Inferior lobe']] },
        { text: 'The highlighted right middle lobe sits toward the front and side between the horizontal fissure above and the oblique fissure below.', labels: [['HRAF0759', 'Right middle lobe'], ['HRAF0760', 'Lateral segment']] },
      ),
      cue: 'Turn the right lung from front to back to see how the middle lobe faces anteriorly while the lower lobe dominates the back.',
    },
    {
      title: 'Spot the cardiac notch on the two-lobed left lung',
      short: 'Left lung',
      only: [...leftLungAll, ...heartChambers, 'HRAF0773', 'HRAF0778'],
      highlight: leftLingula,
      focus: [...leftLungAll, ...heartChambers],
      angle: 40,
      ...spoken(
        { text: 'The left lung is slightly narrower because the heart leans to the left, carving a curved cardiac notch out of its front border.', labels: [['HRAF0742', 'Left superior lobe'], ['HRAF0617', 'Left ventricle']] },
        { text: 'A single oblique fissure divides the left lung into just two lobes: superior and inferior. Just below the cardiac notch sits the tongue-like lingula.', labels: [['HRAF0741', 'Lingula'], ['HRAF0748', 'Left inferior lobe']] },
      ),
      cue: 'Look at how the heart nestles into the cardiac notch just above the highlighted lingula.',
    },
    {
      title: 'Follow the trachea and main bronchi into the hilum',
      short: 'Airway entry',
      only: femaleAirways,
      highlight: ['HRAF0775', 'HRAF0776', 'HRAF0778'],
      focus: ['HRAF0773', 'HRAF0775', 'HRAF0776', 'HRAF0778'],
      angle: -15,
      ...spoken(
        { text: 'Air leaves the upper airway and descends the trachea into the chest. At the carina, the trachea splits into the right and left main bronchi.', labels: [['HRAF0773', 'Trachea'], ['HRAF0775', 'Carina']] },
        { text: 'The right main bronchus is wider and more vertical before dividing into three lobar bronchi, while the longer left main bronchus divides into two.', labels: [['HRAF0776', 'Right main bronchus'], ['HRAF0778', 'Left main bronchus']] },
      ),
      cue: 'Compare the angle of the right main bronchus with the longer, flatter left main bronchus.',
    },
    {
      title: 'Inspect the pulmonary vessels at the lung root',
      short: 'Lung root',
      only: ['HRAF0773', 'HRAF0775', 'HRAF0776', 'HRAF0778', ...femalePulmArteries, ...femalePulmVeins, ...heartChambers],
      highlight: femalePulmArteries,
      focus: ['HRAF0775', 'HRAF0776', 'HRAF0778', ...femalePulmArteries, ...femalePulmVeins],
      angle: 20,
      ...spoken(
        { text: 'At each lung hilum, airways and vessels enter together as the lung root. The pulmonary trunk splits into right and left pulmonary arteries carrying deoxygenated blood.', labels: [['HRAF0727', 'Pulmonary trunk'], ['HRAF0728', 'Right pulmonary artery'], ['HRAF0726', 'Left pulmonary artery']] },
        { text: 'After gas exchange, four pulmonary veins exit the hila and return oxygen-rich blood directly into the left atrium on the back of the heart.', labels: [['HRAF0704', 'Right pulmonary vein'], ['HRAF0702', 'Left pulmonary vein'], ['HRAF0616', 'Left atrium']], highlight: femalePulmVeins, angle: 165 },
      ),
      cue: 'Orbit from front to back to see the pulmonary arteries branching in front and the four pulmonary veins entering the left atrium behind.',
    },
  ],
  questions: [
    tap(
      'Select the right middle lobe tucked between the superior and inferior lobes of the right lung.',
      rightMiddleLobe,
      'Right middle lobe',
      'Only the right lung has three lobes; its middle lobe lies anteriorly between the horizontal and oblique fissures.',
      { only: [...rightLungAll, 'HRAF0773', 'HRAF0776'], focus: rightLungAll, angle: -60 },
    ),
    tap(
      'Select the tongue-shaped lingula of the left upper lobe that borders the cardiac notch.',
      leftLingula,
      'Lingula of the left upper lobe',
      'The lingula projects from the lower edge of the left superior lobe beside the heart.',
      { only: [...leftLungAll, ...heartChambers, 'HRAF0778'], focus: [...leftLungAll, ...heartChambers], angle: 40 },
    ),
    choose(
      'Why is the left lung smaller than the right?',
      [
        'The liver pushes up under the left side of the chest',
        'The heart leans to the left and takes up some of the room',
        'The left main bronchus does not branch inside the lung',
        'The stomach holds the left side of the diaphragm up high',
      ],
      1,
      'The heart leans into the left side of the chest. The left lung is smaller, has a notch for the heart and has two lobes.',
      { only: [...leftLungAll, ...heartChambers, 'HRAF0773', 'HRAF0778'], focus: [...leftLungAll, ...heartChambers], angle: 40 },
    ),
    tap(
      'Select the right pulmonary artery carrying deoxygenated blood from the pulmonary trunk toward the right lung hilum.',
      ['HRAF0728'],
      'Right pulmonary artery',
      'The right pulmonary artery branches from the pulmonary trunk to deliver deoxygenated blood into the right lung root.',
      { only: ['HRAF0773', 'HRAF0775', 'HRAF0776', 'HRAF0778', ...femalePulmArteries, ...femalePulmVeins], focus: ['HRAF0775', ...femalePulmArteries], angle: 20 },
    ),
    choose(
      'What keeps each lung expanded against the chest wall during normal breathing?',
      [
        'Tough ligaments that tie each lobe of the lung to the ribs',
        'Low pressure and a thin film of fluid between its two linings',
        'Muscle fibers in the air sacs that pull the lung outward',
        'Air trapped under high pressure around the lung',
      ],
      1,
      'The pressure between the two layers of pleura is lower than the air outside. With the thin fluid film, it holds the lung against the chest wall.',
      { only: [...rightLungAll, ...leftLungAll, ...heartChambers, 'FIT:diaphragm'], angle: 0 },
    ),
  ],
  sources: [
    openstax('Organs and structures of the respiratory system', '22-1-organs-and-structures-of-the-respiratory-system'),
    openstax('The lungs', '22-2-the-lungs'),
  ],
};

// 8. Small and large intestines and mesenteric supply (Female HRA)
const smallIntestineAll = [...duodenumF, 'HRAF0512', 'HRAF0513', 'HRAF0514'];
const ileocecalGroup = ['HRAF0514', 'HRAF0522', 'HRAF0523', 'HRAF0520', 'HRAF0519'];
const colonFrame = ['HRAF0523', 'HRAF0520', 'HRAF0519', 'HRAF0517', 'HRAF0518', 'HRAF0526', 'HRAF0521', 'HRAF0525', 'HRAF0524'];
const smaBranches = hra(679, 675, 674, 676);
const imaBranches = hra(680, 673, 682, 683, 684, 678);
const marginalArtery = 'HRAF0681';

export const intestinesLab: Practical = {
  id: 'ug-intestines',
  blockId: 'ug-intestines',
  sex: 'female',
  title: 'The small and large intestines',
  region: 'Abdomen',
  minutes: 10,
  summary:
    'Trace chyme from the duodenum, jejunum and ileum across the ileocecal valve into the colon and rectum, then match each bowel region to its mesenteric artery.',
  objectives: [
    'Order the duodenum, jejunum and ileum and summarize where most nutrient absorption occurs.',
    'Locate the ileocecal valve, cecum, vermiform appendix and each segment of the large intestine.',
    'Match the superior and inferior mesenteric arteries to the regions of bowel they supply.',
  ],
  notes: [
    { ids: duodenumF, name: 'Duodenum', facts: [['Order', 'First, C-shaped segment of the small intestine.'], ['Role', 'Mixes chyme with bile and pancreatic enzymes.']] },
    { ids: ['HRAF0512'], name: 'Jejunum', facts: [['Order', 'Middle segment of the small intestine.'], ['Role', 'Primary site of chemical digestion and nutrient absorption.']] },
    { ids: ['HRAF0513', 'HRAF0514'], name: 'Ileum', facts: [['Order', 'Final, longest segment of the small intestine.'], ['Role', 'Absorbs vitamin B12 and bile salts before joining the cecum.']] },
    { ids: ['HRAF0522'], name: 'Ileocecal valve', facts: [['Role', 'One-way sphincter regulating flow from the terminal ileum into the cecum.']] },
    { ids: ['HRAF0523'], name: 'Cecum', facts: [['Position', 'Pouch in the lower right abdomen starting the large intestine.'], ['Attachment', 'Holds the vermiform appendix.']] },
    { ids: ['HRAF0520'], name: 'Vermiform appendix', facts: [['Role', 'Blind lymphoid pouch attached to the base of the cecum.']] },
    { ids: ['HRAF0519', 'HRAF0518', 'HRAF0521'], name: 'Colon', facts: [['Segments', 'Ascending, transverse, descending and sigmoid colon.'], ['Role', 'Absorbs water and electrolytes while compacting waste.']] },
    { ids: ['HRAF0525', 'HRAF0524'], name: 'Sigmoid colon and rectum', facts: [['Role', 'S-shaped sigmoid enters the pelvis and leads to the rectum for temporary storage.']] },
    { ids: smaBranches, name: 'Superior mesenteric artery', facts: [['Supplies', 'Small intestine, cecum, ascending colon and most of the transverse colon.']] },
    { ids: imaBranches, name: 'Inferior mesenteric artery', facts: [['Supplies', 'Distal transverse colon, descending colon, sigmoid colon and upper rectum.']] },
  ],
  names: [
    { ids: ['HRAF0512'], name: 'Jejunum', step: 1, hint: 'Find the upper coiled loops of the small intestine right after the duodenum.', fact: 'Most carbohydrate, protein and fat absorption happens in the jejunum.' },
    { ids: ['HRAF0523'], name: 'Cecum', aliases: ['Caecum'], step: 2, hint: 'Find the pouch at the start of the large intestine in the lower right abdomen.', fact: 'Chyme enters this pouch through the ileocecal valve.' },
    { ids: ['HRAF0518'], name: 'Transverse colon', step: 3, hint: 'Find the horizontal segment crossing the upper abdomen between the two flexures.', fact: 'It runs from the right hepatic flexure to the left splenic flexure.' },
    { ids: ['HRAF0525'], name: 'Sigmoid colon', step: 4, hint: 'Find the S-shaped loop curving from the left lower abdomen into the pelvis.', fact: 'It connects the descending colon to the rectum.' },
  ],
  steps: [
    {
      title: 'Follow nutrient absorption through the small intestine',
      short: 'Small intestine',
      only: [...smallIntestineAll, 'HRAF0523'],
      highlight: ['HRAF0512'],
      focus: smallIntestineAll,
      angle: 0,
      ...spoken(
        { text: 'Food leaves the stomach into the C-shaped duodenum, where bile and pancreatic juice begin breakdown. It then enters the coiled jejunum, the main engine of nutrient absorption.', labels: [['HRAF0508', 'Duodenum'], ['HRAF0512', 'Jejunum']] },
        { text: 'From the jejunum, remaining chyme winds through the longer ileum toward the lower right abdomen, absorbing vitamin B12 and recycling bile salts along the way.', labels: [['HRAF0513', 'Ileum'], ['HRAF0514', 'Terminal ileum']], highlight: ['HRAF0513', 'HRAF0514'] },
      ),
      cue: 'Trace the small intestine from the upper C-shaped duodenum down through the jejunum to the lower ileum.',
    },
    {
      title: 'Cross the ileocecal junction into the cecum',
      short: 'Ileocecal junction',
      only: ileocecalGroup,
      highlight: ['HRAF0523', 'HRAF0522', 'HRAF0520'],
      focus: ileocecalGroup,
      angle: -10,
      ...spoken(
        { text: 'In the lower right quadrant, the terminal ileum meets the large intestine at the ileocecal valve. This muscular sphincter opens to let chyme enter the cecum while blocking backflow.', labels: [['HRAF0514', 'Terminal ileum'], ['HRAF0522', 'Ileocecal valve'], ['HRAF0523', 'Cecum']] },
        { text: 'Hanging off the base of the cecum is the vermiform appendix, a slender tube rich in immune tissue.', labels: [['HRAF0520', 'Appendix'], ['HRAF0519', 'Ascending colon']] },
      ),
      cue: 'Zoom around the cecum to spot the ileocecal valve on its medial side and the narrow appendix below.',
      clinical: 'Blockage of the narrow appendix can cause inflammation (appendicitis), classically causing pain that settles in the lower right abdomen.',
    },
    {
      title: 'Frame the ascending, transverse and descending colon',
      short: 'Colon frame',
      only: [...colonFrame, 'HRAF0514'],
      highlight: ['HRAF0519', 'HRAF0517', 'HRAF0518', 'HRAF0526', 'HRAF0521'],
      focus: colonFrame,
      angle: 0,
      ...spoken(
        { text: 'From the cecum, waste climbs the ascending colon to the right hepatic flexure under the liver, then crosses horizontally through the transverse colon.', labels: [['HRAF0519', 'Ascending colon'], ['HRAF0517', 'Hepatic flexure'], ['HRAF0518', 'Transverse colon']] },
        { text: 'At the left splenic flexure near the spleen, the bowel turns downward as the descending colon. Along this whole frame, the colon absorbs water and electrolytes.', labels: [['HRAF0526', 'Splenic flexure'], ['HRAF0521', 'Descending colon']] },
      ),
      cue: 'Follow the colon clockwise around the abdomen from the lower right pouch up, across and down the left side.',
    },
    {
      title: 'Trace the sigmoid colon into the rectum',
      short: 'Sigmoid and rectum',
      only: colonFrame,
      highlight: ['HRAF0525', 'HRAF0524'],
      focus: ['HRAF0521', 'HRAF0525', 'HRAF0524'],
      angle: 15,
      ...spoken(
        { text: 'In the lower left abdomen, the descending colon curves medially as the S-shaped sigmoid colon, carrying compacted feces into the pelvic cavity.', labels: [['HRAF0521', 'Descending colon'], ['HRAF0525', 'Sigmoid colon']] },
        { text: 'The sigmoid colon straightens into the rectum in front of the sacrum, which stores feces until stretch receptors trigger the defecation reflex.', labels: [['HRAF0524', 'Rectum'], ['HRAF0525', 'Sigmoid colon']] },
      ),
      cue: 'Follow the S-shaped curve of the sigmoid colon as it dips into the midline rectum.',
    },
    {
      title: 'Match the bowel to its mesenteric arteries',
      short: 'Mesenteric supply',
      only: [...colonFrame, ...smaBranches, ...imaBranches, marginalArtery],
      highlight: smaBranches,
      focus: [...colonFrame, ...smaBranches, ...imaBranches],
      angle: 170,
      ...spoken(
        { text: 'Viewed from behind, two unpaired aortic branches feed the intestines. The superior mesenteric artery supplies the small intestine, cecum, ascending colon and most of the transverse colon.', labels: [['HRAF0679', 'Superior mesenteric artery'], ['HRAF0675', 'Ileocolic artery']] },
        { text: 'The inferior mesenteric artery takes over near the splenic flexure to supply the descending colon, sigmoid colon and upper rectum, linked by the marginal artery along the border.', labels: [['HRAF0680', 'Inferior mesenteric artery'], ['HRAF0681', 'Marginal artery']], highlight: [...imaBranches, marginalArtery], angle: -165 },
      ),
      cue: 'Compare the upper territory of the superior mesenteric artery on the right with the inferior mesenteric artery on the left.',
    },
  ],
  questions: [
    tap(
      'Select the middle segment of the small intestine where most chemical digestion and nutrient absorption occur.',
      ['HRAF0512'],
      'Jejunum',
      'The jejunum sits between the duodenum and ileum and performs the largest share of nutrient absorption.',
      { only: [...smallIntestineAll, 'HRAF0523'], focus: smallIntestineAll, angle: 0 },
    ),
    tap(
      'Select the pouch at the start of the large intestine where the vermiform appendix attaches.',
      ['HRAF0523'],
      'Cecum',
      'The cecum sits in the lower right abdomen just beyond the ileocecal valve and carries the appendix at its base.',
      { only: [...colonFrame, 'HRAF0514'], focus: ['HRAF0523', 'HRAF0520', 'HRAF0519', 'HRAF0514'], angle: -10 },
    ),
    tap(
      'Select the segment of the large intestine that crosses horizontally across the upper abdomen.',
      ['HRAF0518'],
      'Transverse colon',
      'The transverse colon spans from the hepatic flexure on the right to the splenic flexure on the left.',
      { only: [...colonFrame, 'HRAF0514'], focus: colonFrame, angle: 0 },
    ),
    choose(
      'What is the main digestive role of the large intestine as chyme moves from the cecum to the rectum?',
      [
        'Secreting digestive enzymes to break down proteins into amino acids',
        'Producing bile salts to emulsify dietary fats',
        'Absorbing water and electrolytes while compacting waste into feces',
        'Absorbing nearly all dietary glucose and fatty acids',
      ],
      2,
      'Most nutrients are absorbed in the small intestine; the large intestine reclaims water and electrolytes and forms feces.',
      { only: colonFrame, focus: ['HRAF0521', 'HRAF0525', 'HRAF0524'], angle: 15 },
    ),
    choose(
      'Which major artery supplies the small intestine along with the ascending and most of the transverse colon?',
      [
        'Celiac trunk',
        'Superior mesenteric artery',
        'Inferior mesenteric artery',
        'Internal iliac artery',
      ],
      1,
      'The superior mesenteric artery supplies the midgut territory from the distal duodenum through the first two-thirds of the transverse colon.',
      { only: [...colonFrame, ...smaBranches, ...imaBranches, marginalArtery], focus: [...colonFrame, ...smaBranches], angle: 170 },
    ),
  ],
  sources: [
    openstax('The small and large intestines', '23-5-the-small-and-large-intestines'),
  ],
};

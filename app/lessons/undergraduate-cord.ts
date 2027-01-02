import { hips, skull } from './basics.ts';
import { choose, fj, lab, openstax, tap, type Box } from './lab-kit.ts';
import { spoken } from './spoken.ts';

// The cord and its roots are fitted from Z-Anatomy. Only the lumbar part of the cauda equina is there.
const white = 'ZA:cns-cord-white', anterior = 'ZA:cns-cord-anterior-horns', posterior = 'ZA:cns-cord-posterior-horns', cauda = 'ZA:cns-cauda-equina';
const cord = [white, anterior, posterior], base = [...skull, ...hips, 'FJ3393'];
const sides = (name: string) => [`ZA:${name}-r`, `ZA:${name}-l`];
const arm = sides('nerve-brachial-plexus'), trunk = sides('intercostal-nerves'), leg = [...sides('nerve-femoral'), ...sides('nerve-sciatic')];
const femoral = 'ZA:nerve-femoral-r', quadriceps = fj(1433, 1441, 1442, 1443), ligament = 'FJ1433:patellar-ligament', knee = [...fj(3365, 3381, 3387), ligament];
// The first two lumbar vertebrae mark the end of the cord, and the fourth marks a safe level for a needle.
const l1 = 'FJ3157', l2 = 'FJ3159', l4 = 'FJ3165';
const whole: Box = [[-0.1, 1.0, -0.12], [0.1, 1.56, 0.06]], ribs: Box = [[-0.12, 1.12, -0.1], [0.12, 1.5, 0.08]], low: Box = [[-0.12, 0.96, -0.1], [0.12, 1.22, 0.05]];
const tight: Box = [[-0.0085, 1.312, -0.0785], [0.0067, 1.3275, -0.063]];
const close: Box = [[-0.03, 1.28, -0.08], [0.03, 1.36, -0.02]], thigh: Box = [[-0.17, 0.36, -0.1], [0.06, 1.2, 0.07]];

export const spinalCord = lab('ug-spinal-cord', {
  title: 'The spinal cord and reflexes', region: 'Back', minutes: 9,
  summary: 'Follow the cord down the back, see which way signals travel, and find out why a knee kicks before you think.',
  objectives: [
    'Say where the spinal cord begins and ends.',
    'Tell the way in for signals from the skin from the way out to the muscles.',
    'Trace the knee-jerk reflex.',
  ],
  notes: [
    { ids: cord, name: 'Spinal cord', facts: [['Runs from', 'The base of the skull to about L1 or L2.'], ['Protected by', 'The vertebrae, the meninges and fluid.']] },
    { ids: [cauda], name: 'Cauda equina', facts: [['Is', 'Nerve roots below the end of the cord.'], ['Name means', 'Horse’s tail.']] },
    { ids: arm, name: 'Brachial plexus', facts: [['From', 'C5 to T1.'], ['Serves', 'The shoulder, arm and hand.']] },
    { ids: trunk, name: 'Intercostal nerves', facts: [['From', 'The thoracic levels.'], ['Serve', 'The chest and belly walls.']] },
    { ids: [femoral, 'ZA:nerve-femoral-l'], name: 'Femoral nerve', facts: [['From', 'L2 to L4.'], ['Moves', 'The muscles that straighten the knee.']] },
    { ids: quadriceps, name: 'Quadriceps', facts: [['Action', 'Straightens the knee.'], ['Nerve', 'Femoral nerve.']] },
  ],
  names: [
    { ids: [white], name: 'Spinal cord', aliases: ['Cord'], step: 1, hint: 'It runs down from the base of the skull.', fact: 'It ends well above the bottom of the spine.' },
    { ids: [cauda], name: 'Cauda equina', aliases: ['Horse’s tail'], step: 1, hint: 'Find the loose nerve roots below the cord.', fact: 'These roots serve the legs, bladder and bowel.' },
    { ids: [anterior], name: 'Anterior horn', aliases: ['Anterior horns', 'Ventral horn', 'Ventral horns'], step: 3, hint: 'It is the gray matter nearer the front.', fact: 'Its neurons send the signals that move your muscles.' },
    { ids: [posterior], name: 'Posterior horn', aliases: ['Posterior horns', 'Dorsal horn', 'Dorsal horns'], step: 3, hint: 'It is the gray matter nearer the back.', fact: 'Pain signals are passed on here.' },
  ],
  steps: [
    { title: 'Follow it down', short: 'Path', only: [...base, white, cauda, l1, l2], focusBounds: whole, highlight: [white], angle: 180, ...spoken(
      { text: 'The spinal cord leaves the brain at the base of the skull and runs down inside the spine. Most of the vertebrae are hidden here.', labels: [[white, 'Spinal cord']] },
      { text: 'The cord stops sooner than you might expect, near the first or second lumbar vertebra.', labels: [[l1, 'L1'], [l2, 'L2']], highlight: [white, l1, l2] },
      { text: 'Below that, long nerve roots hang down like a horse’s tail. That is what cauda equina means. Only its upper part is modeled.', labels: [[cauda, 'Cauda equina']], highlight: [cauda] },
    ), cue: 'Put your hands on your hips and move your thumbs to your spine. Your cord ends several finger widths above them.' },
    { title: 'See the nerves leave', short: 'Nerves', only: [...base, white, cauda, ...arm, ...trunk, ...leg], focusBounds: ribs, highlight: [...arm, ...trunk, ...leg], target: 'Nerves of the arms, trunk and legs', angle: 0, ...spoken(
      { text: 'Thirty-one pairs of spinal nerves leave the cord, one after another, between the vertebrae.', labels: [[white, 'Spinal cord'], [trunk[0], 'Intercostal nerves']] },
      { text: 'Their order follows the body. Nerves from the neck serve the arms.', labels: [[arm[0], 'Brachial plexus']], highlight: arm },
      { text: 'Nerves from the chest serve the trunk. Those from the lower back and sacrum serve the legs.', labels: [[trunk[0], 'Intercostal nerves'], [femoral, 'Femoral nerve']], highlight: [...trunk, ...leg] },
    ), cue: 'Touch your shoulder, your belly button and your knee. You are moving down the cord, one level after another.' },
    { title: 'Look inside', short: 'Inside', only: [anterior, posterior], focusBounds: close, highlight: [anterior, posterior], angle: 60, ...spoken(
      { text: 'The outside of the cord is white matter, the long cables to and from the brain. It is hidden here to show the gray matter inside.', labels: [[anterior, 'Gray matter']] },
      { text: 'Signals from the skin come in at the back. Pain is passed on in the posterior horns. Much of touch goes straight up toward the brain.', labels: [[posterior, 'Posterior horn']], highlight: [posterior] },
      { text: 'Orders to the muscles leave from the front. The neurons that send them sit in the anterior horns.', labels: [[anterior, 'Anterior horn']], highlight: [anterior] },
    ), cue: 'Remember it this way: signals come in at the back and go out at the front.' },
    { title: 'Trace a knee jerk', short: 'Reflex', only: [white, cauda, femoral, ...quadriceps, ...knee, 'FJ3152', 'FJ3393'], focusBounds: thigh, highlight: [...quadriceps, ligament], angle: 0, ...spoken(
      { text: 'A tap below the kneecap stretches the quadriceps, the big muscle on the front of the thigh.', labels: [['FJ1433', 'Quadriceps'], ['FJ3381', 'Kneecap (patella)'], [ligament, 'Patellar ligament']] },
      { text: 'The femoral nerve carries that signal to the cord. There it passes straight to the neurons that move the same muscle.', labels: [[femoral, 'Femoral nerve'], [white, 'Spinal cord']], highlight: [femoral, white] },
      { text: 'The order returns through the femoral nerve, and the leg kicks. Your brain does not have to decide. It hears about it afterward.', labels: [[femoral, 'Femoral nerve'], ['FJ1433', 'Quadriceps']], highlight: [femoral, ...quadriceps] },
    ), cue: 'Cross your legs and have someone tap just below your kneecap. A relaxed leg kicks best.' },
    { title: 'When the cord is hurt', short: 'Injury', only: [...base, white, cauda, l4, ...arm, ...leg], focusBounds: whole, highlight: [white, ...arm], target: 'Spinal cord and the nerves to the arm', angle: 180, ...spoken(
      { text: 'A cut through the cord blocks messages between the brain and everything below. Injury in the neck can affect the arms and legs. In the chest, it usually spares the arms.', labels: [[white, 'Spinal cord'], [arm[0], 'Nerves to the arm']] },
      { text: 'To sample the fluid around the cord, doctors put a needle in low, often near L4. In adults, the cord has already ended, and the loose roots tend to move aside.', labels: [[l4, 'L4'], [cauda, 'Cauda equina']], highlight: [l4, cauda] },
    ), cue: 'New numbness where a saddle would touch, with trouble passing urine or holding stool, is an emergency. The cauda equina may be squeezed.' },
  ],
  questions: [
    choose('The cord ends high in the lower back. What are the loose strands below it?', ['Nerve roots on their way out', 'Blood vessels', 'Ligaments that hold up the spine', 'The lower half of the cord'], 0, 'They are the cauda equina, the nerve roots that run down to their own exits. They serve the legs, bladder and bowel.', { only: [...base, white, cauda], focusBounds: low, angle: 180 }),
    choose('A fall cuts the spinal cord in the middle of the chest. What can the person still move on purpose?', ['Neither the arms nor the legs', 'Only the legs', 'The arms', 'Only the toes'], 2, 'The nerves to the arms leave the cord in the neck and just below it, above the injury. Those to the legs leave below it, so their signals are blocked.', { only: [...base, white, cauda, ...arm, ...leg], focusBounds: whole, angle: 180 }),
    tap('A disease destroys the neurons that tell muscles to move. Select the part of the gray matter where they sit.', [anterior], 'Anterior horn', 'Motor neurons sit in the anterior horns, toward the front of the cord. The posterior horns handle incoming signals, such as pain.', { only: [anterior, posterior], focusBounds: tight, angle: 60 }),
    choose('Why does your knee kick before you decide to move it?', ['The muscle acts without any nerve', 'The signal turns around in the spinal cord', 'The brain works faster than usual', 'The bone pulls the muscle'], 1, 'The signal goes to the cord and straight back to the muscle. The brain is told, but it does not have to give the order.', { only: [white, cauda, femoral, ...quadriceps, ...knee, 'FJ3152', 'FJ3393'], focusBounds: thigh }),
    choose('Why is a needle for a spinal tap put in near L4 rather than near T12?', ['There is no fluid higher up', 'The bones are softer there', 'The skin has no feeling there', 'The cord has already ended there'], 3, 'In adults the cord ends near L1 or L2. Lower down, there is fluid and loose roots but no cord to injure.', { only: [...base, white, cauda, l1, l2, l4], focusBounds: low, angle: 180 }),
  ],
  sources: [openstax('The central nervous system', '13-2-the-central-nervous-system'), openstax('The peripheral nervous system', '13-4-the-peripheral-nervous-system'), openstax('Motor responses', '14-3-motor-responses'), openstax('Central processing', '14-2-central-processing'), openstax('Circulation and the central nervous system', '13-3-circulation-and-the-central-nervous-system'), { title: 'AAOS · Cauda equina syndrome', url: 'https://www.orthoinfo.org/bodypart/back/cauda-equina-syndrome/' }],
});

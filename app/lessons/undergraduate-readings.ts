import type { CourseBlock } from '../course-content.ts';

// Short, plain readings for the undergraduate level, organized into a
// two-semester OpenStax A&P I & II systemic sequence. English only, like the labs.
export type UndergraduateBlock = CourseBlock & {
  semester: 1 | 2; objectives: string[] };

const openStax = 'https://openstax.org/books/anatomy-and-physiology-2e/pages/';
const texas = 'https://anatomy.ttuhscep.edu/';

export const UNDERGRADUATE_BLOCKS: UndergraduateBlock[] = [
  {
    id: 'ug-orientation',
    semester: 1,
    title: 'Organization and body cavities',
    summary:
      'Learn how to describe where structures sit, then map the organ systems, body regions, planes and main cavities.',
    systems: ['Directions', 'Planes', 'Body cavities'],
    objectives: [
      'Use anatomical position and directional terms consistently from any viewing angle.',
      'Divide the body by planes, surface regions and abdominal quadrants.',
      'Distinguish the thoracic, abdominopelvic and serous cavities and their membranes.',
    ],
    lessons: [
      'body-directions',
      'ug-body-systems',
      'ug-body-regions',
      'ug-planes',
      'ug-cavities',
      'ug-belly-map',
      'ug-thoracic-map',
    ],
    sections: [
      {
        title: 'Left means the patient’s left',
        text: 'Picture someone standing and facing you, arms at their sides, palms forward. This is the anatomical position, and every direction starts from it. Their right side is on your left. Anterior means toward the front of the body. Posterior means toward the back.',
      },
      {
        title: 'The trunk has two big spaces',
        text: 'The chest is the thoracic cavity. It holds the heart and lungs. Below it is the abdominopelvic cavity, which holds the stomach, liver, bowel and bladder. A dome of muscle called the diaphragm separates the two.',
      },
      {
        title: 'Between the lungs is the mediastinum',
        text: 'Each lung sits in its own sac, one on each side. The space between them is the mediastinum. The heart is there, and the esophagus, the tube to your stomach, runs down behind it.',
      },
      {
        title: 'Organs slide inside thin sacs',
        text: 'Push your fist into a soft balloon. One layer touches your fist and another faces out, with a thin space between them. The lungs and heart sit in sacs like this. A little fluid between the layers lets them slide as you breathe and as your heart beats.',
      },
    ],
    sources: [
      { title: 'OpenStax · Structural organization of the human body', url: openStax + '1-2-structural-organization-of-the-human-body' },
      { title: 'OpenStax · Anatomical terminology', url: openStax + '1-6-anatomical-terminology' },
      { title: 'OpenStax · Medical imaging', url: openStax + '1-7-medical-imaging' },
    ],
  },
  {
    id: 'ug-skeletal',
    semester: 1,
    title: 'Skeletal system and joints',
    summary:
      'Tour the axial and appendicular skeleton, inspect the skull and stacked vertebrae, and see how joints trade stability for motion.',
    systems: ['Axial skeleton', 'Appendicular skeleton', 'Joints'],
    objectives: [
      'Distinguish axial bones that protect organs from appendicular bones that move the limbs.',
      'Identify the major bones of the skull and the cervical, thoracic and lumbar regions of the spine.',
      'Relate joint shape, ligaments and sockets to range of motion and stability.',
    ],
    lessons: ['ug-skeleton', 'ug-skull', 'ug-spinal-column', 'ug-joints', 'ug-knee-joint'],
    sections: [
      {
        title: 'Most of the skull does not move',
        text: 'The skull is many bones locked together at seams called sutures. They form a hard case around the brain and the frame of the face. The lower jaw is the exception. It moves at a joint just in front of each ear.',
      },
      {
        title: 'What a vertebra looks like',
        text: 'Each bone of the spine is a vertebra. The thick block in front, the body, carries weight. The arch behind it protects the spinal cord. The bumps you can feel down the middle of your back are the spinous processes.',
      },
      {
        title: 'Three regions to count',
        text: 'Most people have 7 vertebrae in the neck, 12 in the chest and 5 in the lower back. Their names are cervical, thoracic and lumbar. Ribs join the thoracic ones. The lumbar ones are the largest because they carry the most weight.',
      },
      {
        title: 'Joints trade grip for reach',
        text: 'The shoulder pairs a round humeral head with a shallow socket on the scapula, giving wide reach at the cost of easier dislocation. The hip sits in a deep socket on the pelvis. It cannot move as far, but it carries your full body weight steadily.',
      },
    ],
    sources: [
      { title: 'OpenStax · Divisions of the skeletal system', url: openStax + '7-1-divisions-of-the-skeletal-system' },
      { title: 'OpenStax · The skull', url: openStax + '7-2-the-skull' },
      { title: 'OpenStax · The vertebral column', url: openStax + '7-3-the-vertebral-column' },
      { title: 'OpenStax · Synovial joints', url: openStax + '9-4-synovial-joints' },
    ],
  },
  {
    id: 'ug-muscular',
    semester: 1,
    title: 'Muscular system',
    summary:
      'Follow the major muscle groups across the back, shoulder, arm, abdominal wall, hip and leg to see how attachments produce movement.',
    systems: ['Axial muscles', 'Upper limb muscles', 'Lower limb muscles'],
    objectives: [
      'Predict a muscle’s action from the joint it crosses and the side it pulls on.',
      'Group back, shoulder, forearm, abdominal, hip and leg muscles into functional compartments.',
      'Connect tendon and muscle anatomy to common findings such as scapular winging and carpal tunnel compression.',
    ],
    lessons: [
      'ug-muscles',
      'ug-back',
      'ug-rotator-cuff',
      'ug-scapular-winging',
      'ug-forearm',
      'ug-wrist-hand',
      'ug-belly-wall',
      'ug-hip-thigh',
      'ug-lower-leg',
    ],
    sections: [
      {
        title: 'Four muscles keep the shoulder centered',
        text: 'The deltoid is the big muscle that lifts your arm. Under it are four smaller ones called the rotator cuff. They turn the arm in and out, and they hold the ball against the socket while the deltoid pulls.',
      },
      {
        title: 'One muscle bends, another straightens',
        text: 'At the elbow, the biceps and brachialis bend your arm and the triceps straightens it. The forearm follows a similar plan. Most muscles on the palm side bend the wrist and fingers. Most on the back straighten them.',
      },
      {
        title: 'Why typing can make fingers tingle',
        text: 'At the wrist, the median nerve shares a narrow tunnel with nine tendons. If the tunnel gets tight, the nerve is squeezed. The thumb, index and middle fingers can tingle. This is carpal tunnel syndrome.',
      },
      {
        title: 'Standing on one leg takes work',
        text: 'Lift your left foot. Your left hip wants to drop because nothing is holding it up from below. Muscles on the outside of your right hip pull to keep you level. If they are weak, the left hip drops with each step on the right.',
      },
    ],
    sources: [
      { title: 'OpenStax · Naming skeletal muscles', url: openStax + '11-2-naming-skeletal-muscles' },
      { title: 'OpenStax · Axial muscles of the abdominal wall and thorax', url: openStax + '11-4-axial-muscles-of-the-abdominal-wall-and-thorax' },
      { title: 'OpenStax · Muscles of the pectoral girdle and upper limbs', url: openStax + '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs' },
      { title: 'OpenStax · Muscles of the pelvic girdle and lower limbs', url: openStax + '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs' },
    ],
  },
  {
    id: 'ug-nervous',
    semester: 1,
    title: 'Nervous system and special senses',
    summary:
      'Trace signals from the brain and fluid spaces down the spinal cord, out through cranial and limb nerves, and into the eye.',
    systems: ['Central nervous system', 'Peripheral nerves', 'Special senses'],
    objectives: [
      'Locate the major regions of the brain, the ventricles and the path of cerebrospinal fluid.',
      'Follow spinal nerves and major limb plexuses to the muscle groups they control.',
      'Identify the main structures of the eye and explain how nerve injuries cause predictable deficits.',
    ],
    lessons: [
      'ug-brain-regions',
      'ug-deep-brain',
      'ug-csf-pathways',
      'ug-head-nerves',
      'ug-spinal-cord',
      'ug-autonomic',
      'ug-arm-network',
      'ug-axillary-injury',
      'ug-thigh-compartments',
      'ug-foot-drop',
      'ug-eye',
    ],
    sections: [
      {
        title: 'Each part of the brain has its jobs',
        text: 'The large, wrinkled part helps you think, move, feel and see. Behind and below it, the cerebellum keeps your movements smooth. The brainstem joins the brain to the spinal cord and helps control breathing and heartbeat.',
      },
      {
        title: 'The brain has fluid inside it',
        text: 'The brain has four connected spaces called ventricles. They hold cerebrospinal fluid, or CSF. The fluid flows from the two large ones into the third, down a narrow channel into the fourth, and then out around the brain and spinal cord.',
      },
      {
        title: 'Nerves leave between the bones',
        text: 'Stack two vertebrae and a small opening appears on each side. A spinal nerve leaves through it. In most adults the cord itself ends near the top of the lower back, so the lowest nerves travel farther down inside the canal before they exit.',
      },
      {
        title: 'A nerve you can bump',
        text: 'The common fibular nerve wraps around the outside of the leg just below the knee, close to the skin. It serves the muscles that lift your foot. If it is injured there, the toes can drag when you walk. This is called foot drop.',
      },
    ],
    sources: [
      { title: 'OpenStax · The central nervous system', url: openStax + '13-2-the-central-nervous-system' },
      { title: 'OpenStax · Circulation and the central nervous system', url: openStax + '13-3-circulation-and-the-central-nervous-system' },
      { title: 'OpenStax · The peripheral nervous system', url: openStax + '13-4-the-peripheral-nervous-system' },
      { title: 'OpenStax · Sensory perception', url: openStax + '14-1-sensory-perception' },
      { title: 'OpenStax · Divisions of the autonomic nervous system', url: openStax + '15-1-divisions-of-the-autonomic-nervous-system' },
    ],
  },
  {
    id: 'ug-endocrine',
    semester: 1,
    title: 'Endocrine system',
    summary:
      'Locate the hormone-producing glands from the base of the brain and neck down to the abdomen and pelvis.',
    systems: ['Endocrine glands', 'Hormonal signaling'],
    objectives: [
      'Locate the major endocrine glands in the head, neck, abdomen and pelvis.',
      'Contrast ductless hormone release into the bloodstream with exocrine ducts.',
    ],
    lessons: ['ug-glands', 'ug-hormone-chain'],
    sections: [
      {
        title: 'Chemical messages travel in the blood',
        text: 'Unlike nerves, which wire signals to one spot, endocrine glands release hormones straight into the bloodstream. Any tissue with the right receptor can respond. That lets a small gland in the head or neck steer growth, metabolism and stress across the whole body.',
      },
      {
        title: 'Glands sit in several regions',
        text: 'The pituitary and pineal glands lie inside the skull, under the brain. The thyroid wraps around the front of the windpipe in the neck. Deeper in the trunk, the adrenal glands cap the kidneys and the pancreas lies tucked behind the stomach.',
      },
    ],
    sources: [
      { title: 'OpenStax · An overview of the endocrine system', url: openStax + '17-1-an-overview-of-the-endocrine-system' },
      { title: 'OpenStax · The thyroid gland', url: openStax + '17-4-the-thyroid-gland' },
    ],
  },
  {
    id: 'ug-cardiovascular',
    semester: 2,
    title: 'Cardiovascular system',
    summary:
      'Follow blood through the four chambers and valves of the heart, out along the major arteries and back through the veins.',
    systems: ['Heart', 'Arteries', 'Veins'],
    objectives: [
      'Trace blood in order through the right and left sides of the heart and their valves.',
      'Follow the major systemic arteries from the aorta and locate clinically useful pulse points in the arm.',
      'Compare how systemic veins return blood to the right atrium via the venae cavae.',
    ],
    lessons: ['ug-cardiac-flow', 'ug-coronary', 'ug-arteries', 'ug-veins', 'ug-arm-pulses'],
    sections: [
      {
        title: 'The heart is two pumps side by side',
        text: 'The right side sends blood to the lungs to pick up oxygen. The left side sends that blood to the rest of the body. On each side, blood enters an upper chamber, the atrium, and leaves from a lower one, the ventricle.',
      },
      {
        title: 'Valves keep blood moving one way',
        text: 'A valve closes behind each push so blood does not slip back. If the valve on the left between the atrium and ventricle gets too narrow, blood backs up toward the lungs. That is how a heart problem can leave someone short of breath.',
      },
      {
        title: 'Arteries carry blood away, veins bring it back',
        text: 'The aorta arches out of the left ventricle and sends branches to the head, arms, trunk and legs. Where an artery passes close to bone, you can feel a pulse, as at the wrist. Veins collect blood from tissues and empty into the venae cavae.',
      },
    ],
    sources: [
      { title: 'OpenStax · Circulatory pathways', url: openStax + '20-5-circulatory-pathways' },
      { title: 'NHLBI · How blood flows through the heart', url: 'https://www.nhlbi.nih.gov/health/heart/blood-flow' },
    ],
  },
  {
    id: 'ug-lymphatic',
    semester: 2,
    title: 'Lymphatic and immune system',
    summary:
      'See how lymphatic vessels, lymph nodes, the spleen and the thymus return tissue fluid and filter it for immune defense.',
    systems: ['Lymphatic vessels', 'Lymphoid organs'],
    objectives: [
      'Locate the spleen, thymus and major groups of lymph nodes in the trunk and neck.',
      'Explain how lymph nodes filter fluid before it returns to the bloodstream.',
    ],
    lessons: ['ug-lymph', 'ug-lymph-node'],
    sections: [
      {
        title: 'Extra tissue fluid needs a way home',
        text: 'As blood moves through tiny capillaries, a little fluid leaks into the surrounding tissue. Lymphatic vessels collect this extra fluid, now called lymph, and carry it steadily back toward large veins near the base of the neck.',
      },
      {
        title: 'Nodes and organs check what passes through',
        text: 'Along the way, lymph passes through small bean-shaped checkpoints called lymph nodes, where immune cells screen for infection. Larger organs help too: the thymus sits behind the sternum and trains T cells, while the spleen filters blood on the left side of the abdomen.',
      },
    ],
    sources: [
      { title: 'OpenStax · Anatomy of the lymphatic and immune systems', url: openStax + '21-1-anatomy-of-the-lymphatic-and-immune-systems' },
    ],
  },
  {
    id: 'ug-respiratory',
    semester: 2,
    title: 'Respiratory system',
    summary:
      'Follow air through the voice box and windpipe into the branching airways and lungs, and see how the chest wall drives each breath.',
    systems: ['Upper airway', 'Lungs', 'Mechanics of breathing'],
    objectives: [
      'Identify the larynx, trachea, main bronchi and the lobes of the right and left lungs.',
      'Explain how the diaphragm and rib cage change chest volume during breathing.',
    ],
    lessons: ['ug-larynx-neck', 'ug-breathing', 'ug-bronchial-tree', 'ug-lungs-pleura'],
    sections: [
      {
        title: 'Two tubes, one in front of the other',
        text: 'The windpipe runs down the front of the neck. The esophagus runs behind it. The voice box, the larynx, sits at the top of the windpipe. A flap called the epiglottis helps keep food out of the airway when you swallow.',
      },
      {
        title: 'How the voice works',
        text: 'Two vocal folds stretch across the larynx. They open wide when you breathe in. When you speak, they come together and air makes them vibrate. Stretching them tighter raises the pitch.',
      },
      {
        title: 'Air travels down a branching tree',
        text: 'Air goes down the windpipe, the trachea, which splits into two main bronchi. Each one keeps branching into smaller tubes. The smallest lead to tiny air sacs called alveoli, where oxygen moves into the blood.',
      },
      {
        title: 'The two lungs do not match',
        text: 'The right lung has three lobes and the left has two. The heart leans to the left, so the left lung has a little less room. Underneath both lungs, the diaphragm flattens as it contracts to pull air into the chest.',
      },
    ],
    sources: [
      { title: 'OpenStax · The lungs', url: openStax + '22-2-the-lungs' },
      { title: 'OpenStax · The process of breathing', url: openStax + '22-3-the-process-of-breathing' },
    ],
  },
  {
    id: 'ug-digestive',
    semester: 2,
    title: 'Digestive system',
    summary:
      'Follow food from the mouth and stomach through the intestines, and see how the liver, gallbladder and pancreas support digestion.',
    systems: ['Digestive tract', 'Accessory organs'],
    objectives: [
      'Trace the digestive tract in sequence from the oral cavity to the large intestine.',
      'Describe how the peritoneum suspends bowel loops while anchoring organs like the pancreas.',
      'Relate the stomach, duodenum, pancreas and liver to their neighboring vessels and ducts.',
    ],
    lessons: ['ug-mouth', 'ug-digestive-tour', 'ug-stomach', 'ug-intestines', 'ug-liver-biliary', 'ug-pancreatic-relations'],
    sections: [
      {
        title: 'Some organs hang, others stay put',
        text: 'A thin lining called the peritoneum covers much of the bowel. Most of the small intestine hangs from a fold of it and can shift around. The kidneys and most of the pancreas lie behind the lining, against the back wall.',
      },
      {
        title: 'The pancreas has two jobs',
        text: 'The pancreas lies behind the stomach, with its head tucked into the curve of the duodenum. It sends digestive juice into the bowel through a duct. It also releases hormones such as insulin into the blood.',
      },
      {
        title: 'Blood from the bowel visits the liver first',
        text: 'Blood leaving the bowel carries the nutrients you just absorbed. The portal vein takes it to the liver before it returns to the heart. The liver can store, change or break down what arrives.',
      },
    ],
    sources: [
      { title: 'OpenStax · Overview of the digestive system', url: openStax + '23-1-overview-of-the-digestive-system' },
      { title: 'OpenStax · The mouth, pharynx and esophagus', url: openStax + '23-3-the-mouth-pharynx-and-esophagus' },
      { title: 'OpenStax · The stomach', url: openStax + '23-4-the-stomach' },
      { title: 'OpenStax · The small and large intestines', url: openStax + '23-5-the-small-and-large-intestines' },
    ],
  },
  {
    id: 'ug-urinary',
    semester: 2,
    title: 'Urinary system',
    summary:
      'Trace urine from the inner structures of the kidney through the calyces, renal pelvis and ureter down to the bladder.',
    systems: ['Kidneys', 'Urinary tract'],
    objectives: [
      'Identify the renal cortex, pyramids, calyces, renal pelvis and ureter inside and below the kidney.',
      'Explain why an obstruction in the ureter causes upstream swelling of the collecting system.',
    ],
    lessons: ['ug-urinary-tract', 'ug-renal-drainage'],
    sections: [
      {
        title: 'Kidneys sit against the back wall',
        text: 'The two kidneys lie high on the posterior abdominal wall, tucked behind the peritoneum and partly sheltered by the lower ribs. Each kidney filters blood continuously, adjusting water and salt balance while removing waste products as urine.',
      },
      {
        title: 'Urine only goes one way',
        text: 'Urine drips from the inner part of the kidney into small cups called calyces. These join into a funnel, the renal pelvis, which drains into a long tube, the ureter, and then the bladder. If the way out is blocked, the parts above it swell.',
      },
    ],
    sources: [
      { title: 'OpenStax · Gross anatomy of the kidney', url: openStax + '25-3-gross-anatomy-of-the-kidney' },
    ],
  },
  {
    id: 'ug-reproductive',
    semester: 2,
    title: 'Reproductive system',
    summary:
      'See how the reproductive organs sit alongside the bladder and rectum inside the bony pelvis and muscular pelvic floor.',
    systems: ['Male reproductive', 'Female reproductive', 'Pelvic floor'],
    objectives: [
      'Orient the pelvic organs from front to back using the bladder and rectum as landmarks.',
      'Trace the reproductive ducts and glands in both the male and female pelvis.',
    ],
    lessons: ['ug-male-reproductive', 'ug-male-pelvic-organs', 'ug-pelvic-relations'],
    sections: [
      {
        title: 'A ring of bone with a muscular floor',
        text: 'The hip bones meet in front at the pubic symphysis and join the sacrum behind. Muscles stretch across the bottom like a sling. They hold the organs up and leave openings for the passages that lead out.',
      },
      {
        title: 'The bladder in front, the rectum behind',
        text: 'This order is the same in both sexes, so use it to find your way. In the female pelvis, the uterus sits between them. In the male pelvis, the prostate sits just below the bladder.',
      },
      {
        title: 'Where two paths meet',
        text: 'In the male pelvis, the urethra runs through the prostate. The ducts that carry semen open into it there, so urine and semen share the rest of the way out. If the prostate grows, it can squeeze the urethra and slow the stream.',
      },
      {
        title: 'The path of an egg',
        text: 'In the female pelvis, an ovary lies on each side of the uterus. An egg leaves the ovary and enters the uterine tube, which leads to the uterus. From there, the cervix opens into the vagina below.',
      },
    ],
    sources: [
      { title: 'Texas Tech · Pelvic viscera', url: texas + 'reproductive_system/pelvicvisc_ans.html' },
      { title: 'Texas Tech · Male reproductive anatomy', url: texas + 'schemes/malerepro_ans.html' },
      { title: 'NIDDK · Enlarged prostate', url: 'https://www.niddk.nih.gov/health-information/urologic-diseases/prostate-problems/enlarged-prostate-benign-prostatic-hyperplasia' },
    ],
  },
];

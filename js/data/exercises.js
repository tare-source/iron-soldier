// Exercise library. Bodyweight only, unless `equip` names an optional upgrade the user owns.
// `needs` lists household items (wall, sturdy chair) where an exercise uses one.

export const CATEGORIES = [
  ['chest', 'Chest'], ['shoulders', 'Shoulders'], ['back', 'Back'], ['biceps', 'Biceps'],
  ['triceps', 'Triceps'], ['legs', 'Legs'], ['glutes', 'Glutes'], ['abs', 'Abs'],
  ['full', 'Full body'], ['military', 'Military conditioning'], ['mobility', 'Mobility'],
];

export const REGIONS = {
  neck: 'Neck', shoulder: 'Shoulder', elbow: 'Elbow', wrist: 'Wrist or hand', upper_back: 'Upper back',
  lower_back: 'Lower back', chest: 'Chest muscle', abdomen: 'Abdomen', hip: 'Hip or groin',
  knee: 'Knee', ankle: 'Ankle or foot', thigh: 'Thigh or hamstring', calf: 'Calf or shin',
};

export const EQUIPMENT = { bar: 'Pull-up bar', band: 'Resistance band', dumbbells: 'Dumbbells' };

export const LEVELS = ['', 'Basic', 'Standard', 'Intermediate', 'Advanced', 'Expert'];

export const PER_LABEL = { leg: 'each leg', arm: 'each arm', side: 'each side', position: 'each position' };
export const PER_FACTOR = { leg: 2, arm: 2, side: 2, position: 3 };

const LIST = [];
const x = (id, name, o) => LIST.push({ id, name, unit: 'reps', per: null, needs: null, equip: null, prereq: null, sec: [], regions: [], cues: [], mistakes: [], ...o });

// ---------- Chest and triceps ----------
x('pushup', 'Standard push-up', {
  cat: ['chest', 'triceps'], prim: ['Chest'], sec: ['Front shoulders', 'Triceps', 'Core'], lvl: 2,
  desc: 'The base of bodyweight chest training. Your body moves as one rigid line from head to heels.',
  steps: [
    'Place your hands on the floor slightly wider than your shoulders, fingers pointing forward.',
    'Walk your feet back until your body forms a straight line from head to heels.',
    'Brace your abs and squeeze your glutes.',
    'Lower your chest under control until it is about a fist above the floor.',
    'Press the floor away until your arms are straight.',
  ],
  cues: ['Elbows about 45° from your body, not flared to the sides.', 'Ribs down and glutes tight so the hips stay level.', 'Look at the floor just ahead of your hands.', 'Use the full range on every rep.'],
  mistakes: ['Hips sagging or piking up.', 'Half reps that stop far above the floor.', 'Elbows flaring straight out.', 'Head dropping before the chest.'],
  easier: 'knee_pushup', harder: 'decline_pushup', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('wide_pushup', 'Wide push-up', {
  cat: ['chest'], prim: ['Chest'], sec: ['Front shoulders', 'Core'], lvl: 2, grip: 'wide',
  desc: 'A wider hand position shifts more of the work to the chest and less to the triceps.',
  steps: [
    'Set your hands about one and a half shoulder-widths apart, fingers forward or slightly out.',
    'Form a straight plank from head to heels.',
    'Lower your chest between your hands with control.',
    'Press back up without letting the hips drop.',
  ],
  cues: ['Keep your forearms close to vertical at the bottom.', 'Squeeze your chest as you press up.', 'Control the lowering for about two seconds.'],
  mistakes: ['Hands so wide that the shoulders pinch.', 'Dropping fast into the bottom.', 'Shortening the range.'],
  easier: 'incline_pushup', harder: 'archer_pushup', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('close_pushup', 'Close-grip push-up', {
  cat: ['chest', 'triceps'], prim: ['Triceps', 'Inner chest'], sec: ['Front shoulders', 'Core'], lvl: 2, grip: 'close',
  desc: 'Hands under the shoulders and elbows tucked: the triceps take a larger share of the work.',
  steps: [
    'Place your hands directly under your shoulders, a little narrower than a standard push-up.',
    'Form a straight plank.',
    'Lower with your elbows brushing your ribs.',
    'Press up to straight arms.',
  ],
  cues: ['Elbows travel back along your sides.', 'Keep the wrists stacked under the shoulders.', 'Full lockout at the top for the triceps.'],
  mistakes: ['Elbows flaring out.', 'Hips sagging as the triceps tire.', 'Hands drifting forward of the shoulders.'],
  easier: 'knee_pushup', harder: 'diamond_pushup', regions: ['shoulder', 'elbow', 'wrist'],
});
x('knee_pushup', 'Knee push-up', {
  cat: ['chest', 'triceps'], prim: ['Chest'], sec: ['Front shoulders', 'Triceps'], lvl: 1,
  desc: 'Pivoting on the knees reduces the load so you can train good form and more reps.',
  steps: [
    'Kneel and place your hands slightly wider than your shoulders.',
    'Move your hips forward until there is a straight line from knees to head.',
    'Lower your chest toward the floor.',
    'Press back up.',
  ],
  cues: ['Hips stay in line with the body, not bent.', 'Same elbow angle as a full push-up.', 'Use a folded towel under the knees if needed.'],
  mistakes: ['Bending at the hips and pushing the backside up.', 'Short range of motion.'],
  easier: 'incline_pushup', harder: 'pushup', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('incline_pushup', 'Incline push-up', {
  cat: ['chest', 'triceps'], prim: ['Lower chest'], sec: ['Front shoulders', 'Triceps'], lvl: 1,
  needs: 'A sturdy raised surface: bed edge, sofa arm, kitchen counter or stair',
  desc: 'Hands on a raised, stable surface. The higher the surface, the easier the push-up.',
  steps: [
    'Place your hands on the edge of a stable surface, slightly wider than your shoulders.',
    'Walk your feet back into a straight plank.',
    'Lower your chest to the edge.',
    'Press back to straight arms.',
  ],
  cues: ['Make sure the surface cannot slide or tip.', 'Body stays one straight line.', 'Lower surface = harder.'],
  mistakes: ['Using a chair that can slide away.', 'Letting the hips drop.'],
  easier: 'wall_pushup', harder: 'pushup', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('wall_pushup', 'Wall push-up', {
  cat: ['chest'], prim: ['Chest'], sec: ['Front shoulders', 'Triceps'], lvl: 1, needs: 'A wall',
  desc: 'The easiest push-up variation. Useful to restart after pain or a long break.',
  steps: ['Stand an arm\'s length from a wall and place your palms on it at shoulder height.', 'Step your feet back slightly and lean in a straight line.', 'Bend your elbows to bring your chest toward the wall.', 'Push back to straight arms.'],
  cues: ['Keep the body straight from head to heels.', 'Step further back to make it harder.'],
  mistakes: ['Bending at the hips.', 'Hands placed too high.'],
  easier: 'Stand closer to the wall', harder: 'incline_pushup', regions: ['shoulder', 'elbow', 'wrist'],
});
x('diamond_pushup', 'Diamond push-up', {
  cat: ['triceps', 'chest'], prim: ['Triceps'], sec: ['Inner chest', 'Front shoulders'], lvl: 3, grip: 'diamond',
  desc: 'Hands together under the chest, forming a diamond with thumbs and index fingers. A strong triceps builder.',
  steps: ['Place your hands together under your chest with thumbs and index fingers touching.', 'Set a straight plank, feet hip-width apart.', 'Lower your chest toward your hands, elbows back along your sides.', 'Press up to full lockout.'],
  cues: ['Elbows point back, not out.', 'Lower slowly; this variation is hard on the elbows if rushed.', 'Feet wider gives more stability.'],
  mistakes: ['Elbows flaring wide.', 'Dropping the head to reach the hands.', 'Stopping halfway down.'],
  easier: 'close_pushup', harder: 'Diamond push-up with a 3-second lowering, or feet elevated', regions: ['elbow', 'wrist', 'shoulder'],
});
x('decline_pushup', 'Decline push-up', {
  cat: ['chest', 'shoulders'], prim: ['Upper chest'], sec: ['Front shoulders', 'Triceps', 'Core'], lvl: 3,
  needs: 'A sturdy chair, bed or sofa for your feet', prereq: { ex: 'pushup', reps: 15 },
  desc: 'Feet raised on a stable surface. More bodyweight goes to the hands and the upper chest works harder.',
  steps: ['Place your feet on a stable surface behind you, hands on the floor slightly wider than your shoulders.', 'Form a straight line from heels to head.', 'Lower your chest to the floor under control.', 'Press back up.'],
  cues: ['Keep the core tight so the lower back does not sag.', 'A higher surface is harder.', 'Hands slightly in front of the shoulders.'],
  mistakes: ['Hips sagging.', 'Using a surface that can move.', 'Neck craning forward.'],
  easier: 'pushup', harder: 'archer_pushup', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('archer_pushup', 'Archer push-up', {
  cat: ['chest'], prim: ['Chest'], sec: ['Triceps', 'Front shoulders', 'Core'], lvl: 4, per: 'side', grip: 'archer',
  prereq: { ex: 'pushup', reps: 18 },
  desc: 'A one-sided push-up: you lower toward one hand while the other arm stays straight to the side. A bridge toward one-arm strength.',
  steps: ['Set your hands very wide, fingers pointing slightly out.', 'Lower toward your right hand, bending only the right elbow.', 'Keep the left arm straight as a support.', 'Press back to the centre and repeat on the other side.'],
  cues: ['Hips stay square to the floor.', 'The straight arm assists as little as you can manage.', 'Move slowly.'],
  mistakes: ['Twisting the hips.', 'Bending both arms equally (turns into a wide push-up).'],
  easier: 'wide_pushup', harder: 'Assisted one-arm push-up: the straight arm only touches with the fingertips', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
x('pseudo_planche_pushup', 'Pseudo-planche push-up', {
  cat: ['chest', 'shoulders'], prim: ['Front shoulders', 'Chest'], sec: ['Triceps', 'Core', 'Wrists'], lvl: 4, grip: 'pseudo',
  prereq: { ex: 'pushup', reps: 20 },
  desc: 'Hands placed by the waist with the body leaning forward. Very demanding for the shoulders and chest.',
  steps: ['Place your hands beside your lower ribs, fingers turned out or back.', 'Lean your shoulders forward past your hands.', 'Keep the lean as you lower your chest.', 'Press up while holding the forward lean.'],
  cues: ['Warm up the wrists first.', 'Protract the shoulder blades (push the floor away) at the top.', 'Start with a small lean.'],
  mistakes: ['Losing the lean on the way up.', 'Hips piking.', 'Ignoring wrist discomfort.'],
  easier: 'pushup', harder: 'Bring the hands lower toward the hips and lean further forward', regions: ['wrist', 'shoulder', 'elbow'],
});
x('sphinx_pushup', 'Sphinx push-up', {
  cat: ['triceps'], prim: ['Triceps'], sec: ['Core', 'Shoulders'], lvl: 3,
  desc: 'From a forearm plank, press through the palms until the elbows leave the floor. Isolates the triceps without weights.',
  steps: ['Start in a forearm plank with hands flat and elbows under the shoulders.', 'Press your palms into the floor and straighten the elbows.', 'Lift your forearms until the arms are straight.', 'Lower back to the forearms under control.'],
  cues: ['Keep the body rigid like a plank.', 'Hands stay in place the whole time.', 'Elbows point back toward the feet.'],
  mistakes: ['Hips rising to cheat the movement.', 'Dropping onto the elbows.'],
  easier: 'Sphinx push-up from the knees', harder: 'Start with the elbows slightly in front of the shoulders', regions: ['elbow', 'wrist', 'shoulder'],
});
x('floor_dip', 'Floor triceps dip', {
  cat: ['triceps'], prim: ['Triceps'], sec: ['Front shoulders'], lvl: 2,
  desc: 'Seated on the floor with hands behind you, bend and straighten the elbows to work the triceps.',
  steps: ['Sit with knees bent and feet flat; place your hands behind you, fingers pointing toward your hips.', 'Lift your hips a few centimetres off the floor.', 'Bend your elbows to lower your body.', 'Straighten your arms to press back up.'],
  cues: ['Elbows point straight back.', 'Shoulders down, away from the ears.', 'Keep the hips lifted between reps.'],
  mistakes: ['Shrugging the shoulders.', 'Using the legs to push.'],
  easier: 'Keep the hips on the floor and only straighten the arms', harder: 'chair_dip', regions: ['elbow', 'wrist', 'shoulder'],
});
x('chair_dip', 'Chair dip', {
  cat: ['triceps', 'chest'], prim: ['Triceps'], sec: ['Lower chest', 'Front shoulders'], lvl: 3,
  needs: 'A sturdy chair or bench pushed against a wall so it cannot slide',
  desc: 'Hands on the edge of a stable chair behind you. More range and load than the floor dip.',
  steps: ['Sit on the front of the chair and grip the edge beside your hips.', 'Slide forward off the seat with knees bent and feet flat.', 'Lower until your upper arms are about parallel to the floor.', 'Press back up to straight arms.'],
  cues: ['Keep your back close to the chair.', 'Do not go lower than upper arms parallel.', 'Stop if the front of the shoulder pinches.'],
  mistakes: ['Dropping too low.', 'Using a chair that can slide or tip.', 'Elbows flaring out.'],
  easier: 'floor_dip', harder: 'Straighten the legs, or place your feet on a second stable chair', regions: ['shoulder', 'elbow', 'wrist'],
});

// ---------- Shoulders ----------
x('pike_pushup', 'Pike push-up', {
  cat: ['shoulders', 'triceps'], prim: ['Shoulders'], sec: ['Triceps', 'Upper chest'], lvl: 2,
  desc: 'Hips high in an upside-down V, head travels toward the floor. The main bodyweight shoulder press.',
  steps: ['From a push-up position, walk your feet in and lift your hips high.', 'Hands shoulder-width, head between the arms.', 'Bend your elbows and lower the top of your head toward a point just in front of your hands.', 'Press back to straight arms.'],
  cues: ['Head and hands form a triangle at the bottom.', 'Elbows track back, not out.', 'The more upright the torso, the harder.'],
  mistakes: ['Lowering the chest instead of the head (turns into a push-up).', 'Elbows flaring.', 'Bouncing off the floor with the head.'],
  easier: 'Smaller pike angle with feet further back, or plank to downward dog', harder: 'elevated_pike_pushup', regions: ['shoulder', 'elbow', 'wrist', 'neck'],
});
x('elevated_pike_pushup', 'Elevated pike push-up', {
  cat: ['shoulders', 'triceps'], prim: ['Shoulders'], sec: ['Triceps', 'Upper back'], lvl: 4,
  needs: 'A sturdy chair, bed or sofa for your feet', prereq: { ex: 'pike_pushup', reps: 12 },
  desc: 'Feet raised so the torso is close to vertical. The step before a handstand push-up.',
  steps: ['Place your feet on a stable surface and walk your hands back toward it.', 'Hips stacked as high above the shoulders as possible.', 'Lower your head toward the floor in front of your hands.', 'Press back up.'],
  cues: ['Lower slowly; the load is high.', 'Keep the neck neutral.', 'Walk the hands closer to the surface to make it harder.'],
  mistakes: ['Feet slipping off the surface.', 'Rushing the descent.'],
  easier: 'pike_pushup', harder: 'Feet higher, toward a wall-supported handstand push-up (only once this is easy)', regions: ['shoulder', 'elbow', 'wrist', 'neck'],
});
x('shoulder_taps', 'Shoulder taps', {
  cat: ['shoulders', 'abs'], prim: ['Core', 'Shoulders'], sec: ['Chest', 'Triceps'], lvl: 2,
  desc: 'In a high plank, tap each hand to the opposite shoulder without letting the hips rock.',
  steps: ['Start in a high plank with feet a little wider than hip-width.', 'Lift your right hand and tap your left shoulder.', 'Place it back and tap with the left hand.', 'Count each tap as one rep.'],
  cues: ['Hips stay still; imagine a glass of water on your lower back.', 'Squeeze glutes and abs.', 'Move slowly.'],
  mistakes: ['Hips swinging side to side.', 'Feet too close together.', 'Rushing the taps.'],
  easier: 'Feet wider apart, or from the knees', harder: 'Feet together with a 2-second pause on each tap', regions: ['shoulder', 'wrist'],
});
x('prone_ytw', 'Prone Y-T-W raises', {
  cat: ['shoulders', 'back'], prim: ['Rear shoulders', 'Lower trapezius'], sec: ['Rhomboids', 'Rotator cuff'], lvl: 1, per: 'position',
  desc: 'Lying face down, raise the arms in a Y, then a T, then a W. Builds the small muscles that keep shoulders healthy and posture strong.',
  steps: ['Lie face down, forehead on a folded towel, arms overhead in a Y with thumbs up.', 'Lift the arms a few centimetres, hold one second, lower. That is one Y.', 'Do the reps in a T (arms straight out to the sides).', 'Then in a W (elbows bent, squeezing the shoulder blades down and together).'],
  cues: ['Thumbs point to the ceiling.', 'Squeeze the shoulder blades, not the lower back.', 'Small, controlled lifts.'],
  mistakes: ['Lifting the chest high off the floor.', 'Shrugging toward the ears.', 'Swinging the arms.'],
  easier: 'Fewer reps per letter, or only Y and T', harder: 'Hold each lift for 3 seconds', regions: ['shoulder', 'upper_back'],
});
x('arm_circles', 'Arm circles', {
  cat: ['shoulders', 'mobility'], prim: ['Shoulders'], sec: ['Upper back'], lvl: 1, unit: 'sec', view: 'front',
  desc: 'Warm-up for the shoulder joints: small to large circles forward and backward.',
  steps: ['Stand tall with your arms out to the sides at shoulder height.', 'Make small circles forward, gradually larger.', 'Halfway through, reverse the direction.'],
  cues: ['Relax the neck.', 'Keep the ribs down.'],
  mistakes: ['Shrugging the shoulders.', 'Arching the lower back.'],
  easier: 'Smaller circles', harder: 'Larger, slower circles', regions: ['shoulder'],
});
x('plank_to_dog', 'Plank to downward dog', {
  cat: ['shoulders', 'mobility'], prim: ['Shoulders'], sec: ['Hamstrings', 'Calves', 'Core'], lvl: 1,
  desc: 'Move between a high plank and a downward dog. Opens the shoulders and hamstrings and warms up the wrists.',
  steps: ['Start in a high plank.', 'Push the hips up and back into an upside-down V, heels toward the floor.', 'Press the chest toward your thighs.', 'Flow back into the plank.'],
  cues: ['Push the floor away with straight arms.', 'Bend the knees a little if the hamstrings are tight.'],
  mistakes: ['Rounding the back in the dog position.', 'Hips sagging in the plank.'],
  easier: 'Hold each position longer with bent knees', harder: 'Add a push-up in the plank', regions: ['shoulder', 'wrist'],
});

// ---------- Back ----------
x('reverse_snow_angel', 'Reverse snow angels', {
  cat: ['back', 'shoulders'], prim: ['Upper back', 'Rear shoulders'], sec: ['Lower back', 'Rotator cuff'], lvl: 1, view: 'top',
  desc: 'Lying face down, sweep the arms from your hips to overhead while hovering above the floor.',
  steps: ['Lie face down with arms by your sides, palms down, forehead on a towel.', 'Lift your arms and chest slightly off the floor.', 'Sweep the arms out to the sides and overhead in a wide arc.', 'Sweep back to the hips. That is one rep.'],
  cues: ['Squeeze the shoulder blades together.', 'Arms hover the whole time.', 'Slow and controlled, about 4 seconds per rep.'],
  mistakes: ['Lifting the chest too high and straining the lower back.', 'Touching the floor between reps.', 'Rushing the arc.'],
  easier: 'Smaller arc, keeping the hands below shoulder level', harder: 'Pause 3 seconds with the arms overhead', regions: ['shoulder', 'upper_back'],
});
x('superman', 'Superman raises', {
  cat: ['back', 'glutes'], prim: ['Lower back', 'Glutes'], sec: ['Upper back', 'Hamstrings'], lvl: 1,
  desc: 'Lift arms, chest and legs off the floor together to train the muscles along the spine.',
  steps: ['Lie face down with arms extended overhead.', 'Lift your arms, chest and legs a few centimetres off the floor at the same time.', 'Hold for 1–2 seconds.', 'Lower with control.'],
  cues: ['Lift long rather than high: reach the hands and feet away from each other.', 'Keep the neck in line; look at the floor.', 'Squeeze the glutes.'],
  mistakes: ['Cranking the head up.', 'Jerking up and dropping down.', 'Lifting too high and pinching the lower back.'],
  easier: 'bird_dog', harder: 'swimmers', regions: ['lower_back'],
});
x('swimmers', 'Prone swimmers', {
  cat: ['back', 'glutes'], prim: ['Lower back', 'Upper back'], sec: ['Glutes', 'Shoulders'], lvl: 2,
  desc: 'From a superman hold, flutter opposite arm and leg up and down as if swimming.',
  steps: ['Lie face down with arms overhead and lift everything slightly off the floor.', 'Raise the right arm and left leg a little higher while lowering the others.', 'Switch sides in a steady rhythm.', 'Each switch counts as one rep.'],
  cues: ['Keep everything hovering.', 'Breathe steadily.', 'Small, controlled movements.'],
  mistakes: ['Resting on the floor between switches.', 'Bending the knees and elbows.'],
  easier: 'superman', harder: 'Longer sets while holding the lifted position', regions: ['lower_back', 'shoulder'],
});
x('prone_cobra', 'Prone cobra hold', {
  cat: ['back', 'shoulders'], prim: ['Upper back', 'Rear shoulders'], sec: ['Lower back'], lvl: 2, unit: 'sec',
  desc: 'Lying face down, lift the chest with arms by the sides and thumbs turned out, then hold.',
  steps: ['Lie face down, arms by your sides, palms down.', 'Lift the chest slightly and raise the hands off the floor.', 'Rotate the thumbs out and squeeze the shoulder blades back and down.', 'Hold the position.'],
  cues: ['Chin tucked, look at the floor.', 'Squeeze the shoulder blades, not the lower back.'],
  mistakes: ['Lifting too high.', 'Shrugging the shoulders.'],
  easier: 'superman', harder: 'Longer holds with the arms raised higher', regions: ['lower_back', 'upper_back'],
});
x('bird_dog', 'Bird dog', {
  cat: ['abs', 'back'], prim: ['Core', 'Lower back'], sec: ['Glutes', 'Shoulders'], lvl: 1, per: 'side',
  desc: 'On hands and knees, extend the opposite arm and leg while keeping the spine still.',
  steps: ['Start on hands and knees, hands under shoulders and knees under hips.', 'Brace your core.', 'Reach your right arm forward and left leg back until both are level with the body.', 'Hold one second, return, then switch sides.'],
  cues: ['Keep the hips level.', 'Reach long, not high.', 'Move slowly.'],
  mistakes: ['Arching the lower back.', 'Rotating the hips open.'],
  easier: 'Extend only the arm or only the leg', harder: 'Touch elbow to knee under the body between reps', regions: ['lower_back', 'wrist'],
});
x('reverse_plank', 'Reverse plank', {
  cat: ['back', 'glutes', 'abs'], prim: ['Glutes', 'Hamstrings', 'Lower back'], sec: ['Rear shoulders', 'Triceps'], lvl: 2, unit: 'sec',
  desc: 'Sitting with legs straight and hands behind you, lift the hips into a straight line and hold.',
  steps: ['Sit with legs straight and hands on the floor behind your hips, fingers toward your feet.', 'Press through your hands and heels to lift the hips.', 'Form a straight line from shoulders to heels.', 'Hold, then lower under control.'],
  cues: ['Squeeze the glutes to keep the hips high.', 'Shoulders down and back.', 'Look up or slightly forward.'],
  mistakes: ['Hips sagging.', 'Dropping the head back.', 'Bending the elbows.'],
  easier: 'Bent-knee reverse tabletop', harder: 'Lift one leg for part of each hold', regions: ['shoulder', 'wrist', 'lower_back'],
});
x('good_morning', 'Bodyweight good morning', {
  cat: ['back', 'glutes', 'mobility'], prim: ['Hamstrings', 'Glutes'], sec: ['Lower back'], lvl: 1,
  desc: 'A hip hinge without load. Teaches the hips to move back while the spine stays neutral.',
  steps: ['Stand with feet hip-width, hands on your chest or behind your head.', 'Soften your knees and push your hips back.', 'Lower your torso until you feel a stretch in the hamstrings.', 'Drive the hips forward to stand tall.'],
  cues: ['Back flat, chest proud.', 'Hips move back, not down.'],
  mistakes: ['Rounding the back.', 'Bending the knees into a squat.'],
  easier: 'Smaller range', harder: 'Single-leg balance hinge', regions: ['lower_back', 'thigh'],
});

// ---------- Biceps (limited without pulling equipment) ----------
x('self_resisted_curl', 'Self-resisted biceps curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, per: 'arm',
  desc: 'One arm curls while the other hand presses down on the wrist. The effect depends entirely on how hard you resist.',
  steps: ['Stand tall with your working elbow pinned at your side, palm up.', 'Place the other hand on top of the working wrist.', 'Curl up against strong resistance for about 3 seconds.', 'Lower for about 3 seconds while the top hand pushes down.'],
  cues: ['Resist hard enough that each rep is a struggle by rep 8–10.', 'Elbow stays at your side.', 'Resist on the way down too.'],
  mistakes: ['Letting the resisting hand go soft.', 'Swinging the elbow forward.'],
  easier: 'Lighter resistance', harder: 'leg_resisted_curl', regions: ['elbow', 'wrist'],
});
x('leg_resisted_curl', 'Leg-resisted biceps curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms', 'Upper back'], lvl: 2, per: 'arm',
  needs: 'A chair, or sit on the floor',
  desc: 'Seated, clasp your hands under one thigh and curl the leg up. The leg\'s weight, plus as much resistance as you add by pushing down with it, loads the biceps.',
  steps: ['Sit upright on a chair, clasp both hands under one thigh near the knee, palms up.', 'Curl your hands toward your shoulders, lifting the leg.', 'Push down with the leg to make the curl harder.', 'Lower slowly.'],
  cues: ['Keep the upper arms close to the body.', 'Torso stays upright; do not lean back.', 'The harder you push down with the leg, the harder the curl.'],
  mistakes: ['Lifting the leg with the hip instead of the arms.', 'Leaning back to cheat.'],
  easier: 'self_resisted_curl', harder: 'Slow 4-second lowering with the leg pushing down, plus a 3-second pause halfway', regions: ['elbow', 'wrist'],
});

// ---------- Legs and glutes ----------
x('squat', 'Bodyweight squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Hamstrings', 'Core'], lvl: 1,
  desc: 'Sit down between your heels and stand back up. The foundation for all leg training.',
  steps: ['Stand with feet shoulder-width apart, toes turned out slightly.', 'Push the hips back and bend the knees together.', 'Lower until the thighs are at least parallel to the floor.', 'Drive through the whole foot to stand tall.'],
  cues: ['Knees follow the direction of the toes.', 'Chest up, back neutral.', 'Heels stay on the floor.'],
  mistakes: ['Knees collapsing inward.', 'Heels lifting.', 'Rounding the lower back at the bottom.'],
  easier: 'Squat to a chair and stand back up', harder: 'split_squat', regions: ['knee', 'hip', 'ankle'],
});
x('reverse_lunge', 'Reverse lunge', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Hamstrings', 'Adductors'], lvl: 2, per: 'leg',
  desc: 'Step backward into a lunge. Easier on the knees than a forward lunge.',
  steps: ['Stand tall with feet hip-width.', 'Step one foot back and lower the back knee toward the floor.', 'Front shin stays close to vertical.', 'Push through the front heel to return to standing.'],
  cues: ['Torso tall.', 'Both knees bend to about 90°.', 'Control the step back.'],
  mistakes: ['Front knee collapsing inward.', 'Slamming the back knee into the floor.', 'Leaning far forward.'],
  easier: 'split_squat', harder: 'bulgarian_split_squat', regions: ['knee', 'hip', 'ankle'],
});
x('split_squat', 'Split squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Adductors'], lvl: 1, per: 'leg',
  desc: 'A static lunge: feet stay in place while you lower and rise.',
  steps: ['Take a long stride stance, back heel lifted.', 'Lower the back knee toward the floor.', 'Stop just above the floor.', 'Drive up through the front foot.'],
  cues: ['Weight mostly on the front foot.', 'Torso upright.'],
  mistakes: ['Stance too short so the front knee shoots forward.', 'Rocking forward and back.'],
  easier: 'Hold a wall or door frame for balance', harder: 'reverse_lunge', regions: ['knee', 'hip'],
});
x('bulgarian_split_squat', 'Bulgarian split squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Hamstrings', 'Adductors', 'Core'], lvl: 3, per: 'leg',
  needs: 'A sturdy chair, sofa or bed edge behind you',
  desc: 'Rear foot raised behind you on a stable surface. The best bodyweight exercise for building the legs.',
  steps: ['Stand about a stride in front of the surface and rest the top of one foot on it.', 'Lower straight down until the front thigh is about parallel to the floor.', 'Keep most of the weight on the front leg.', 'Drive through the front heel to stand.'],
  cues: ['Find a stance where the front knee stays over the mid-foot.', 'Slight forward lean is fine.', 'Hold a wall for balance at first.'],
  mistakes: ['Pushing off the back foot.', 'Front knee caving in.', 'Standing too close to the surface.'],
  easier: 'split_squat', harder: 'skater_squat', regions: ['knee', 'hip', 'ankle'],
});
x('glute_bridge', 'Glute bridge', {
  cat: ['glutes', 'legs'], prim: ['Glutes'], sec: ['Hamstrings', 'Core'], lvl: 1,
  desc: 'Lying on your back, drive the hips up by squeezing the glutes.',
  steps: ['Lie on your back with knees bent and feet flat, hip-width apart.', 'Press through your heels and squeeze your glutes to lift the hips.', 'Form a line from shoulders to knees.', 'Pause one second, then lower.'],
  cues: ['Ribs down; do not arch the lower back.', 'Push through the heels.'],
  mistakes: ['Overarching at the top.', 'Feet too far from the hips.'],
  easier: 'Smaller range', harder: 'single_leg_bridge', regions: ['hip', 'lower_back'],
});
x('single_leg_bridge', 'Single-leg glute bridge', {
  cat: ['glutes', 'legs'], prim: ['Glutes'], sec: ['Hamstrings', 'Core'], lvl: 2, per: 'leg',
  prereq: { ex: 'glute_bridge', reps: 15 },
  desc: 'A glute bridge on one leg. Doubles the load and exposes left–right differences.',
  steps: ['Lie on your back with one foot flat and the other leg extended or held up.', 'Drive through the planted heel to lift the hips.', 'Keep the hips level.', 'Lower under control.'],
  cues: ['Hips stay level, not tilted.', 'Pause at the top.'],
  mistakes: ['Hips dropping on the free-leg side.', 'Pushing with the lower back.'],
  easier: 'glute_bridge', harder: 'Shoulders raised on a sofa edge (single-leg hip thrust)', regions: ['hip', 'lower_back'],
});
x('calf_raise', 'Calf raise', {
  cat: ['legs'], prim: ['Calves'], sec: ['Ankles'], lvl: 1,
  desc: 'Rise onto the balls of the feet and lower slowly.',
  steps: ['Stand tall, hold a wall lightly for balance.', 'Rise as high as you can onto the balls of your feet.', 'Pause one second at the top.', 'Lower slowly to the floor.'],
  cues: ['Full height at the top.', 'Two seconds down.', 'Use a stair edge for more range.'],
  mistakes: ['Bouncing.', 'Rolling onto the outer edge of the foot.'],
  easier: 'Smaller range with more support', harder: 'single_leg_calf_raise', regions: ['ankle', 'calf'],
});
x('single_leg_calf_raise', 'Single-leg calf raise', {
  cat: ['legs'], prim: ['Calves'], sec: ['Ankles', 'Foot muscles'], lvl: 2, per: 'leg',
  desc: 'A calf raise on one foot for twice the load.',
  steps: ['Stand on one foot, holding a wall for balance.', 'Rise as high as you can.', 'Pause, then lower slowly.'],
  cues: ['Slow, full range.', 'Stand on a stair edge to lower the heel further.'],
  mistakes: ['Bending the knee to bounce.'],
  easier: 'calf_raise', harder: 'On a stair edge with a 3-second lowering', regions: ['ankle', 'calf'],
});
x('wall_sit', 'Wall sit', {
  cat: ['legs'], prim: ['Quadriceps'], sec: ['Glutes'], lvl: 2, unit: 'sec', needs: 'A wall',
  desc: 'Back against a wall, thighs parallel to the floor, hold.',
  steps: ['Stand with your back against a wall, feet a stride forward.', 'Slide down until your knees are at about 90°.', 'Keep your back flat on the wall.', 'Hold, breathing steadily.'],
  cues: ['Knees over the ankles.', 'Weight in the heels.'],
  mistakes: ['Knees in front of the toes.', 'Hands pushing on the thighs.'],
  easier: 'Higher position with knees at about 45°', harder: 'Single-leg wall sit', regions: ['knee'],
});
x('jump_squat', 'Jump squat', {
  cat: ['legs', 'military'], prim: ['Quadriceps', 'Glutes'], sec: ['Calves'], lvl: 3,
  desc: 'A squat finished with an explosive jump and a soft landing.',
  steps: ['Squat to about parallel.', 'Drive up explosively and jump.', 'Land softly on the balls of the feet, knees bending.', 'Flow into the next squat.'],
  cues: ['Land quietly.', 'Knees track over the toes on landing.'],
  mistakes: ['Landing with stiff legs.', 'Knees caving inward on landing.'],
  easier: 'squat', harder: 'Pause 2 seconds at the bottom before each jump', regions: ['knee', 'ankle', 'hip'],
});
x('cossack_squat', 'Cossack squat', {
  cat: ['legs', 'mobility'], prim: ['Adductors', 'Quadriceps', 'Glutes'], sec: ['Hip mobility'], lvl: 3, per: 'side', view: 'front',
  desc: 'A wide side-to-side squat onto one leg while the other leg stays straight.',
  steps: ['Take a very wide stance, toes turned out slightly.', 'Shift onto one leg and squat down while the other leg straightens, toes up.', 'Go as deep as you can with the heel down.', 'Push back to the centre and switch sides.'],
  cues: ['Chest up.', 'Heel of the bent leg stays down.', 'Hold a door frame if needed.'],
  mistakes: ['Heel lifting.', 'Forcing depth the hips do not have yet.'],
  easier: 'Hold a door frame and use a smaller depth', harder: 'Deeper, arms forward, no support', regions: ['knee', 'hip', 'ankle'],
});
x('skater_squat', 'Skater squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Balance', 'Core'], lvl: 4, per: 'leg',
  prereq: { ex: 'bulgarian_split_squat', reps: 10 },
  desc: 'A single-leg squat where the free knee lowers behind you toward the floor.',
  steps: ['Stand on one leg, the other knee bent with the foot behind you.', 'Arms forward for balance.', 'Lower until the back knee lightly touches a folded towel on the floor.', 'Stand back up on the working leg.'],
  cues: ['Lean the chest forward slightly.', 'Control the touch, do not drop.'],
  mistakes: ['Pushing off the back knee.', 'Working knee collapsing inward.'],
  easier: 'bulgarian_split_squat', harder: 'Touch without arm counterbalance, or a slower lowering', regions: ['knee', 'hip'],
});
x('hamstring_walkout', 'Hamstring bridge walkout', {
  cat: ['glutes', 'legs'], prim: ['Hamstrings', 'Glutes'], sec: ['Lower back'], lvl: 2,
  desc: 'From a glute bridge, walk the heels out and back while holding the hips up.',
  steps: ['Lift into a glute bridge.', 'Walk your heels away in small steps while keeping the hips up.', 'Go as far as you can control.', 'Walk back in and lower.'],
  cues: ['Small steps.', 'Hips stay high.'],
  mistakes: ['Hips dropping as you walk out.', 'Hamstring cramp: shorten the range.'],
  easier: 'glute_bridge', harder: 'Single-leg walkout', regions: ['thigh', 'lower_back'],
});

// ---------- Abs and core ----------
x('plank', 'Plank', {
  cat: ['abs'], prim: ['Core'], sec: ['Shoulders', 'Glutes'], lvl: 1, unit: 'sec',
  desc: 'A forearm plank: hold a straight line from head to heels.',
  steps: ['Place your forearms on the floor, elbows under your shoulders.', 'Step your feet back and lift the body into a straight line.', 'Squeeze glutes, brace the abs, push the floor away.', 'Hold, breathing steadily.'],
  cues: ['Tuck the pelvis slightly.', 'Neck neutral.', 'Quality over time.'],
  mistakes: ['Hips sagging.', 'Hips piked high.', 'Holding the breath.'],
  easier: 'Plank from the knees', harder: 'long_lever_plank', regions: ['shoulder', 'lower_back'],
});
x('side_plank', 'Side plank', {
  cat: ['abs'], prim: ['Obliques'], sec: ['Shoulders', 'Glutes'], lvl: 2, unit: 'sec', per: 'side',
  desc: 'Balance on one forearm and the side of the feet with the body in a straight line.',
  steps: ['Lie on your side with the elbow under the shoulder.', 'Stack the feet and lift the hips.', 'Form a straight line from head to feet.', 'Hold, then switch sides.'],
  cues: ['Hips stay high and forward.', 'Top arm on the hip or reaching up.'],
  mistakes: ['Hips sagging.', 'Rolling forward.'],
  easier: 'Bottom knee on the floor', harder: 'Top leg raised', regions: ['shoulder', 'lower_back'],
});
x('reverse_crunch', 'Reverse crunch', {
  cat: ['abs'], prim: ['Lower abs'], sec: ['Hip flexors'], lvl: 1,
  desc: 'Lying on your back, curl the hips off the floor by bringing the knees toward the chest.',
  steps: ['Lie on your back, knees bent at 90°, thighs vertical.', 'Curl your hips off the floor, bringing the knees toward your chest.', 'Lower slowly until the hips touch down.'],
  cues: ['The movement comes from the abs, not momentum.', 'Lower back stays close to the floor.'],
  mistakes: ['Swinging the legs.', 'Dropping the hips fast.'],
  easier: 'Smaller range with hands under the hips', harder: 'leg_raise', regions: ['lower_back', 'abdomen'],
});
x('leg_raise', 'Lying leg raise', {
  cat: ['abs'], prim: ['Lower abs', 'Hip flexors'], sec: ['Core'], lvl: 2,
  desc: 'Lying on your back, raise straight legs to vertical and lower them under control.',
  steps: ['Lie on your back, legs straight, hands under your hips or by your sides.', 'Press the lower back into the floor.', 'Raise the legs to vertical.', 'Lower slowly, stopping just above the floor.'],
  cues: ['Lower back stays flat.', 'Bend the knees slightly if the back arches.'],
  mistakes: ['Arching the lower back.', 'Dropping the legs quickly.'],
  easier: 'reverse_crunch', harder: 'v_up', regions: ['lower_back', 'abdomen', 'hip'],
});
x('dead_bug', 'Dead bug', {
  cat: ['abs'], prim: ['Deep core'], sec: ['Hip flexors', 'Shoulders'], lvl: 1, per: 'side',
  desc: 'On your back with arms up and knees bent, extend the opposite arm and leg while keeping the lower back flat.',
  steps: ['Lie on your back, arms pointing to the ceiling, knees bent at 90° above the hips.', 'Press your lower back into the floor.', 'Slowly extend the right arm overhead and the left leg forward.', 'Return and switch sides.'],
  cues: ['Exhale as you extend.', 'Lower back never leaves the floor.'],
  mistakes: ['Arching the back.', 'Moving too fast.'],
  easier: 'Move only the legs', harder: 'hollow_hold', regions: ['lower_back'],
});
x('hollow_hold', 'Hollow body hold', {
  cat: ['abs'], prim: ['Core'], sec: ['Hip flexors'], lvl: 3, unit: 'sec',
  desc: 'A gymnastics staple: lower back pressed down, shoulders and legs lifted, body in a shallow banana shape.',
  steps: ['Lie on your back and press the lower back into the floor.', 'Lift shoulders and legs off the floor, arms overhead.', 'Hold the shape without letting the back arch.'],
  cues: ['Lower back glued to the floor.', 'Bend the knees or bring the arms to your sides to make it easier.'],
  mistakes: ['Lower back lifting.', 'Holding the breath.'],
  easier: 'dead_bug', harder: 'v_up', regions: ['lower_back', 'abdomen'],
});
x('v_up', 'V-up', {
  cat: ['abs'], prim: ['Abs'], sec: ['Hip flexors'], lvl: 3,
  desc: 'From a hollow position, lift the arms and legs together to meet above the hips.',
  steps: ['Lie flat with arms overhead.', 'Lift your torso and straight legs at the same time.', 'Reach your hands toward your shins.', 'Lower with control.'],
  cues: ['Move with control, not momentum.', 'Exhale on the way up.'],
  mistakes: ['Slamming back down.', 'Pulling with the neck.'],
  easier: 'leg_raise', harder: 'Slow 3-second lowering', regions: ['lower_back', 'abdomen', 'hip'],
});
x('long_lever_plank', 'Long-lever plank', {
  cat: ['abs'], prim: ['Core'], sec: ['Shoulders'], lvl: 3, unit: 'sec', prereq: { ex: 'plank', reps: 60 },
  desc: 'A forearm plank with the elbows placed further forward. Much harder for the abs.',
  steps: ['Set up a forearm plank.', 'Walk the elbows forward until they are in front of your head.', 'Brace hard and hold.'],
  cues: ['Squeeze glutes and abs.', 'Stop the set before the back sags.'],
  mistakes: ['Lower back sagging.'],
  easier: 'plank', harder: 'Plank with alternating arm reaches', regions: ['shoulder', 'lower_back'],
});
x('flutter_kicks', 'Flutter kicks', {
  cat: ['abs'], prim: ['Lower abs', 'Hip flexors'], sec: ['Core'], lvl: 2, unit: 'sec',
  desc: 'Lying on your back, alternate small kicks with straight legs held just off the floor.',
  steps: ['Lie on your back with hands under your hips.', 'Lift both legs a few centimetres.', 'Kick them up and down in small, quick alternations.'],
  cues: ['Lower back pressed down.', 'Small, controlled kicks.'],
  mistakes: ['Back arching off the floor.'],
  easier: 'Hold the legs higher', harder: 'Legs closer to the floor', regions: ['lower_back', 'hip'],
});
x('mountain_climber', 'Mountain climbers', {
  cat: ['abs', 'military', 'full'], prim: ['Core', 'Hip flexors'], sec: ['Shoulders', 'Conditioning'], lvl: 2,
  desc: 'In a high plank, drive the knees toward the chest one after another.',
  steps: ['Start in a high plank.', 'Drive one knee toward your chest.', 'Switch legs in a running rhythm.', 'Each knee drive counts as one rep.'],
  cues: ['Hips level with the shoulders.', 'Shoulders over the hands.'],
  mistakes: ['Hips bouncing high.', 'Toes barely moving.'],
  easier: 'Slow step-ins instead of running', harder: 'Faster pace with hips level', regions: ['shoulder', 'wrist', 'hip'],
});

// ---------- Full body and military conditioning ----------
x('burpee', 'Burpee', {
  cat: ['military', 'full'], prim: ['Full body', 'Conditioning'], sec: ['Chest', 'Legs', 'Core'], lvl: 3,
  desc: 'Squat, kick back to a plank, return and jump. The classic military conditioning drill.',
  steps: ['From standing, squat and place your hands on the floor.', 'Jump or step the feet back into a plank.', 'Jump or step the feet back to your hands.', 'Stand and jump with arms overhead.'],
  cues: ['Plank stays straight; do not let the hips sag.', 'Land softly.', 'Steady rhythm beats speed.'],
  mistakes: ['Sagging hips in the plank.', 'Landing hard on the heels.'],
  easier: 'squat_thrust', harder: 'Add a push-up at the bottom', regions: ['knee', 'shoulder', 'wrist', 'lower_back'],
});
x('squat_thrust', 'Squat thrust', {
  cat: ['military', 'full'], prim: ['Full body'], sec: ['Core', 'Legs'], lvl: 2,
  desc: 'A burpee without the jump: squat, kick back to plank, return, stand.',
  steps: ['Squat and place your hands on the floor.', 'Step or jump the feet back to a plank.', 'Bring the feet back in.', 'Stand up.'],
  cues: ['Keep the plank straight.', 'Step back instead of jumping to make it easier.'],
  mistakes: ['Rounding the back as you stand.'],
  easier: 'Step back instead of jumping', harder: 'burpee', regions: ['knee', 'wrist', 'shoulder'],
});
x('bear_crawl', 'Bear crawl', {
  cat: ['military', 'full', 'shoulders'], prim: ['Shoulders', 'Core'], sec: ['Quadriceps', 'Coordination'], lvl: 2, unit: 'sec',
  desc: 'On hands and feet with the knees hovering just off the floor, crawl forward and back.',
  steps: ['Start on hands and knees, then lift the knees a few centimetres.', 'Move the right hand and left foot forward a short step.', 'Then the left hand and right foot.', 'Crawl forward and back in a small space.'],
  cues: ['Back flat; a glass of water could balance on it.', 'Knees stay low.'],
  mistakes: ['Hips high in the air.', 'Long steps that make the hips sway.'],
  easier: 'Bear plank hold (knees hovering, no stepping)', harder: 'Longer distance, or slower steps', regions: ['shoulder', 'wrist', 'knee'],
});
x('commando_plank', 'Commando plank', {
  cat: ['military', 'abs', 'triceps'], prim: ['Core', 'Triceps'], sec: ['Shoulders', 'Chest'], lvl: 3,
  desc: 'Move from a forearm plank to a high plank one arm at a time, and back down.',
  steps: ['Start in a forearm plank.', 'Place the right hand down and press up, then the left, to reach a high plank.', 'Lower back down to the forearms one arm at a time.', 'Alternate the leading arm. Each up-and-down is one rep.'],
  cues: ['Feet wide for stability.', 'Hips stay level and still.'],
  mistakes: ['Hips rocking side to side.', 'Rushing.'],
  easier: 'From the knees', harder: 'Feet together with no hip sway', regions: ['shoulder', 'elbow', 'wrist'],
});
x('sprawl', 'Sprawl', {
  cat: ['military', 'full'], prim: ['Full body', 'Conditioning'], sec: ['Hips', 'Core'], lvl: 3,
  desc: 'A combat drill: drop the hips to the floor with legs back and chest up, then return to standing.',
  steps: ['From standing, place your hands down.', 'Shoot the legs back and drop the hips toward the floor, chest up.', 'Jump the feet back in.', 'Stand up quickly.'],
  cues: ['Hips go down, not up.', 'Arms straight, chest proud.'],
  mistakes: ['Slamming the hips into the floor.', 'Overarching the lower back.'],
  easier: 'squat_thrust', harder: 'burpee', regions: ['lower_back', 'wrist', 'shoulder', 'knee'],
});
x('jumping_jack', 'Jumping jacks', {
  cat: ['military', 'full'], prim: ['Conditioning'], sec: ['Calves', 'Shoulders'], lvl: 1, unit: 'sec', view: 'front',
  desc: 'Jump the feet apart while raising the arms overhead, then return.',
  steps: ['Stand with feet together and arms by your sides.', 'Jump the feet apart and swing the arms overhead.', 'Jump back to the start.'],
  cues: ['Land on the balls of the feet.', 'Light and rhythmic.'],
  mistakes: ['Landing flat-footed and heavy.'],
  easier: 'Step-jacks without the jump', harder: 'Faster pace', regions: ['ankle', 'knee'],
});
x('high_knees', 'High knees', {
  cat: ['military', 'full'], prim: ['Conditioning', 'Hip flexors'], sec: ['Calves', 'Core'], lvl: 2, unit: 'sec',
  desc: 'Run in place driving the knees up to hip height.',
  steps: ['Stand tall.', 'Run in place, lifting each knee to hip height.', 'Pump the arms.'],
  cues: ['Stay on the balls of the feet.', 'Tall posture.'],
  mistakes: ['Leaning back.', 'Low knees.'],
  easier: 'march', harder: 'Faster pace', regions: ['knee', 'ankle', 'hip'],
});
x('march', 'March in place', {
  cat: ['full', 'mobility'], prim: ['Warm-up'], sec: ['Hip flexors'], lvl: 1, unit: 'sec',
  desc: 'Brisk marching in place to raise body temperature before training.',
  steps: ['Stand tall.', 'March in place, lifting the knees and swinging the arms.', 'Increase the pace gradually.'],
  cues: ['Breathe steadily.'], mistakes: ['Slouching.'],
  easier: 'Slower pace', harder: 'high_knees', regions: [],
});
x('inchworm', 'Inchworm', {
  cat: ['full', 'mobility'], prim: ['Hamstrings', 'Shoulders'], sec: ['Core'], lvl: 1,
  desc: 'Fold forward, walk the hands out to a plank and back. A full-body warm-up.',
  steps: ['Stand, then fold forward and place your hands on the floor.', 'Walk the hands forward to a high plank.', 'Walk the hands back toward the feet.', 'Stand up.'],
  cues: ['Bend the knees as much as you need.', 'Keep the plank straight.'],
  mistakes: ['Rushing the walk.'],
  easier: 'Bend the knees as you fold', harder: 'Add a push-up in the plank', regions: ['wrist', 'shoulder', 'lower_back'],
});

// ---------- Mobility and stretching ----------
const stretch = (id, name, o) => x(id, name, { lvl: 1, unit: 'sec', ...o, cat: o.cat || ['mobility'] });
stretch('cat_cow', 'Cat-cow', {
  unit: 'reps', prim: ['Spine'], sec: ['Core'],
  desc: 'On hands and knees, round the back up like a cat, then let it sag gently into a cow.',
  steps: ['Start on hands and knees.', 'Exhale and round your back, tucking the chin.', 'Inhale and let the belly drop, lifting the chest and gaze.', 'Move slowly between the two.'],
  cues: ['Move one vertebra at a time.', 'Follow the breath.'], mistakes: ['Forcing the end positions.'],
  easier: 'Smaller range', harder: 'Slower, with a pause at each end', regions: ['lower_back', 'wrist'],
});
stretch('worlds_greatest_stretch', 'World\'s greatest stretch', {
  unit: 'reps', per: 'side', prim: ['Hips', 'Thoracic spine'], sec: ['Hamstrings'],
  desc: 'A lunge with one hand on the floor and the other rotating to the ceiling.',
  steps: ['Step into a long lunge and place both hands inside the front foot.', 'Rotate the arm on the front-leg side to the ceiling, following it with your eyes.', 'Return the hand to the floor.', 'Switch sides after the reps.'],
  cues: ['Back leg stays long.', 'Rotate through the upper back.'], mistakes: ['Collapsing the back knee to the floor.'],
  easier: 'Back knee on the floor', harder: 'Add a hamstring stretch by straightening the front leg', regions: ['hip'],
});
stretch('hip_flexor_stretch', 'Half-kneeling hip flexor stretch', {
  per: 'side', prim: ['Hip flexors'], sec: ['Quadriceps'],
  desc: 'Kneel on one knee and gently push the hips forward to stretch the front of the back hip.',
  steps: ['Kneel on one knee with the other foot flat in front.', 'Tuck the pelvis slightly and squeeze the back glute.', 'Shift the hips forward until you feel a stretch.', 'Hold, then switch sides.'],
  cues: ['Torso tall.', 'Squeeze the glute of the kneeling leg.'], mistakes: ['Arching the lower back.'],
  easier: 'Smaller forward shift', harder: 'Raise the arm on the kneeling side overhead', regions: ['hip', 'knee'],
});
stretch('hamstring_stretch', 'Seated hamstring stretch', {
  prim: ['Hamstrings'], sec: ['Calves', 'Lower back'],
  desc: 'Sit with legs straight and hinge forward from the hips.',
  steps: ['Sit with legs straight in front.', 'Sit tall, then hinge forward from the hips.', 'Reach toward the shins or feet.', 'Hold and breathe.'],
  cues: ['Lead with the chest, not the head.'], mistakes: ['Rounding hard from the lower back.'],
  easier: 'Bend the knees slightly', harder: 'Reach further with a flat back', regions: ['thigh', 'lower_back'],
});
stretch('quad_stretch', 'Standing quad stretch', {
  per: 'side', prim: ['Quadriceps'], sec: ['Hip flexors'],
  desc: 'Stand on one leg and pull the other heel toward the glute.',
  steps: ['Stand tall, holding a wall for balance.', 'Bend one knee and hold the ankle behind you.', 'Bring the heel toward the glute, knees together.', 'Hold, then switch.'],
  cues: ['Knees side by side.', 'Tuck the pelvis slightly.'], mistakes: ['Arching the back.'],
  easier: 'Use a towel around the ankle', harder: 'Push the hips forward gently', regions: ['knee', 'thigh'],
});
stretch('figure_four_stretch', 'Figure-four glute stretch', {
  per: 'side', prim: ['Glutes'], sec: ['Hips'], cat: ['mobility', 'glutes'],
  desc: 'Lying on your back, cross one ankle over the other knee and pull the legs toward you.',
  steps: ['Lie on your back with knees bent.', 'Cross the right ankle over the left knee.', 'Hold behind the left thigh and pull it toward your chest.', 'Hold, then switch.'],
  cues: ['Relax the head and shoulders.'], mistakes: ['Pulling with tense shoulders.'],
  easier: 'Keep the bottom foot on the floor', harder: 'Pull closer to the chest', regions: ['hip', 'knee'],
});
stretch('childs_pose', 'Child\'s pose', {
  prim: ['Back', 'Shoulders'], sec: ['Hips'],
  desc: 'Kneel, sit back on your heels and stretch your arms forward on the floor.',
  steps: ['Kneel and sit back toward your heels.', 'Walk your hands forward and lower the chest.', 'Rest the forehead on the floor.', 'Breathe into the back.'],
  cues: ['Knees can be wider for comfort.'], mistakes: ['Holding tension in the shoulders.'],
  easier: 'Pillow under the hips', harder: 'Walk the hands to one side to stretch the side body', regions: ['knee'],
});
stretch('open_book', 'Thoracic open book', {
  unit: 'reps', per: 'side', prim: ['Thoracic spine', 'Chest'], sec: ['Shoulders'],
  desc: 'Lying on your side with knees bent, open the top arm across to the other side like a book.',
  steps: ['Lie on your side with knees bent at 90° and arms straight in front.', 'Lift the top arm and rotate it over to the other side.', 'Follow the hand with your eyes; keep the knees together.', 'Return slowly.'],
  cues: ['Knees stay stacked.', 'Breathe out as you open.'], mistakes: ['Knees lifting apart.'],
  easier: 'Smaller rotation', harder: 'Pause 3 seconds at the open position', regions: ['upper_back', 'shoulder'],
});
stretch('deep_squat_hold', 'Deep squat hold', {
  prim: ['Hips', 'Ankles'], sec: ['Adductors'],
  desc: 'Sit in the bottom of a squat with heels down and hold.',
  steps: ['Squat as deep as you can with heels on the floor.', 'Press the elbows gently against the inner knees.', 'Hold and breathe.'],
  cues: ['Chest up.', 'Hold a door frame if balance is hard.'], mistakes: ['Heels lifting.'],
  easier: 'Hold a door frame or elevate the heels', harder: 'Longer holds', regions: ['knee', 'hip', 'ankle'],
});
stretch('wall_chest_stretch', 'Wall chest stretch', {
  per: 'side', prim: ['Chest', 'Front shoulders'], needs: 'A wall or door frame',
  desc: 'Place one forearm or hand on a wall behind you and turn gently away.',
  steps: ['Stand side-on to a wall and place your hand on it at shoulder height, arm straight back.', 'Turn the body away from the wall until you feel a chest stretch.', 'Hold, then switch sides.'],
  cues: ['Shoulder down, away from the ear.'], mistakes: ['Forcing the stretch.'],
  easier: 'Hand lower on the wall', harder: 'Turn further away', regions: ['shoulder'],
});
stretch('calf_stretch', 'Wall calf stretch', {
  per: 'side', prim: ['Calves'], sec: ['Achilles tendon'], needs: 'A wall',
  desc: 'Hands on a wall, one leg back with the heel pressed down.',
  steps: ['Place your hands on a wall.', 'Step one foot back, leg straight, heel on the floor.', 'Lean forward until you feel the calf stretch.', 'Hold, then switch.'],
  cues: ['Back toes point forward.'], mistakes: ['Back heel lifting.'],
  easier: 'Shorter step back', harder: 'Longer step back', regions: ['calf', 'ankle'],
});
stretch('cobra_stretch', 'Cobra stretch', {
  prim: ['Abs', 'Hip flexors'], sec: ['Spine'],
  desc: 'Lying face down, press up through the hands to gently stretch the front of the body.',
  steps: ['Lie face down with hands under the shoulders.', 'Press up gently, keeping the hips on the floor.', 'Stop where it is comfortable for the lower back.', 'Hold and breathe.'],
  cues: ['Shoulders down.', 'Only go as high as is comfortable.'], mistakes: ['Pushing into pain in the lower back.'],
  easier: 'Stay on the forearms (sphinx)', harder: 'Straighter arms', regions: ['lower_back'],
});
stretch('hip_circles', 'Hip circles', {
  prim: ['Hips'], sec: ['Lower back'], view: 'front',
  desc: 'Hands on hips, draw slow circles with the pelvis in both directions.',
  steps: ['Stand with feet hip-width and hands on your hips.', 'Circle the hips slowly in one direction.', 'Halfway through, reverse.'],
  cues: ['Keep the shoulders still.'], mistakes: ['Moving too fast.'],
  easier: 'Smaller circles', harder: 'Larger circles', regions: ['hip'],
});
stretch('leg_swings', 'Leg swings', {
  unit: 'reps', per: 'leg', prim: ['Hips'], sec: ['Hamstrings', 'Hip flexors'],
  desc: 'Holding a wall, swing one leg forward and back in a relaxed arc.',
  steps: ['Hold a wall with one hand.', 'Swing the outside leg forward and back.', 'Gradually increase the range.', 'Switch legs.'],
  cues: ['Torso stays tall.', 'Relaxed, not kicking.'], mistakes: ['Swinging so hard the back rounds.'],
  easier: 'Smaller swings', harder: 'Larger controlled swings', regions: ['hip'],
});
stretch('triceps_stretch', 'Overhead triceps stretch', {
  per: 'side', prim: ['Triceps'], sec: ['Lats', 'Shoulders'],
  desc: 'Reach one hand down your back and gently press the elbow with the other hand.',
  steps: ['Raise one arm and bend the elbow so the hand drops behind your head.', 'Use the other hand to gently press the elbow back.', 'Hold, then switch.'],
  cues: ['Keep the ribs down.'], mistakes: ['Arching the back.'],
  easier: 'Less pressure on the elbow', harder: 'Reach further down the back', regions: ['shoulder', 'elbow'],
});

// ---------- Optional equipment upgrades (shown only when owned) ----------
x('negative_pullup', 'Negative pull-up', {
  cat: ['back', 'biceps'], prim: ['Lats', 'Biceps'], sec: ['Grip', 'Upper back'], lvl: 2, equip: 'bar',
  desc: 'Jump or step to the top of a pull-up, then lower yourself as slowly as possible.',
  steps: ['Use a chair or jump to get your chin above the bar.', 'Hold the top for one second.', 'Lower yourself over 3–5 seconds to a dead hang.', 'Step back up for the next rep.'],
  cues: ['Control the full lowering.', 'Shoulders stay engaged at the bottom.'], mistakes: ['Dropping quickly.'],
  easier: 'Dead hang or scapular pulls', harder: 'chinup', regions: ['shoulder', 'elbow', 'wrist'],
});
x('chinup', 'Chin-up', {
  cat: ['back', 'biceps'], prim: ['Lats', 'Biceps'], sec: ['Grip'], lvl: 3, equip: 'bar', prereq: { ex: 'negative_pullup', reps: 5 },
  desc: 'Palms facing you, pull your chin above the bar. More biceps involvement than a pull-up.',
  steps: ['Hang with palms facing you, hands shoulder-width.', 'Pull the shoulder blades down, then pull your chest toward the bar.', 'Chin above the bar.', 'Lower to straight arms.'],
  cues: ['No swinging.', 'Full hang at the bottom.'], mistakes: ['Kipping.', 'Half reps.'],
  easier: 'negative_pullup', harder: 'pullup', regions: ['shoulder', 'elbow', 'wrist'],
});
x('pullup', 'Pull-up', {
  cat: ['back', 'biceps'], prim: ['Lats', 'Upper back'], sec: ['Biceps', 'Grip'], lvl: 4, equip: 'bar', prereq: { ex: 'chinup', reps: 6 },
  desc: 'Palms facing away, pull your chin above the bar. The best back-width builder.',
  steps: ['Hang with palms facing away, slightly wider than shoulders.', 'Pull the elbows down toward your ribs.', 'Chin above the bar.', 'Lower to a full hang.'],
  cues: ['Think elbows to back pockets.', 'Control the lowering.'], mistakes: ['Swinging.', 'Shrugging at the top.'],
  easier: 'chinup', harder: 'Pause 2 seconds at the top', regions: ['shoulder', 'elbow', 'wrist'],
});
x('hanging_knee_raise', 'Hanging knee raise', {
  cat: ['abs'], prim: ['Lower abs'], sec: ['Grip', 'Hip flexors'], lvl: 2, equip: 'bar',
  desc: 'Hanging from the bar, raise the knees to hip height or higher.',
  steps: ['Hang from the bar with straight arms.', 'Raise the knees toward the chest.', 'Lower slowly without swinging.'],
  cues: ['Curl the pelvis up at the top.'], mistakes: ['Swinging.'],
  easier: 'reverse_crunch', harder: 'Straight-leg raise', regions: ['shoulder', 'lower_back'],
});
x('band_row', 'Seated band row', {
  cat: ['back', 'biceps'], prim: ['Upper back', 'Lats'], sec: ['Biceps', 'Rear shoulders'], lvl: 1, equip: 'band',
  desc: 'Seated with the band looped around your feet, row the hands toward the ribs.',
  steps: ['Sit with legs straight and loop the band around your feet.', 'Hold the ends with straight arms.', 'Row the hands toward your lower ribs, squeezing the shoulder blades.', 'Return slowly.'],
  cues: ['Chest up.', 'Pause one second at the squeeze.'], mistakes: ['Leaning back to move the band.'],
  easier: 'Lighter band', harder: 'Heavier band with a 2-second squeeze', regions: ['shoulder', 'elbow', 'lower_back'],
});
x('band_pull_apart', 'Band pull-apart', {
  cat: ['back', 'shoulders'], prim: ['Rear shoulders', 'Upper back'], sec: ['Rotator cuff'], lvl: 1, equip: 'band', view: 'front',
  desc: 'Hold a band at shoulder height and pull it apart until it touches your chest.',
  steps: ['Hold the band in front of your chest with straight arms.', 'Pull the hands apart, squeezing the shoulder blades.', 'Return slowly.'],
  cues: ['Arms stay straight.', 'Shoulders down.'], mistakes: ['Shrugging.'],
  easier: 'Lighter band or wider grip', harder: 'Narrower grip or heavier band', regions: ['shoulder'],
});
x('band_curl', 'Band biceps curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, equip: 'band',
  desc: 'Stand on the band and curl the handles toward your shoulders.',
  steps: ['Stand on the middle of the band, ends in your hands, palms up.', 'Curl toward the shoulders with elbows at your sides.', 'Lower slowly.'],
  cues: ['Elbows pinned.', 'Three seconds down.'], mistakes: ['Swinging the body.'],
  easier: 'Lighter band', harder: 'Heavier band or a pause at the top', regions: ['elbow', 'wrist'],
});
x('db_row', 'One-arm dumbbell row', {
  cat: ['back', 'biceps'], prim: ['Lats', 'Upper back'], sec: ['Biceps', 'Rear shoulders'], lvl: 2, equip: 'dumbbells', per: 'arm',
  load: 'kg', perHand: true, inc: 2, std: [0.2, 0.32, 0.45, 0.62, 0.8], role: 'c',
  needs: 'A sturdy chair or bed to support one hand',
  desc: 'One hand supported, row the dumbbell from a hang to the hip.',
  steps: ['Place one hand on a stable surface, back flat.', 'Let the dumbbell hang under the shoulder.', 'Row it toward the hip, elbow close to the body.', 'Lower under control.'],
  cues: ['Pull with the elbow.', 'Back stays flat.'], mistakes: ['Twisting the torso.'],
  easier: 'Lighter dumbbell', harder: 'Heavier dumbbell, pause at the top', regions: ['shoulder', 'elbow', 'lower_back'],
});
x('db_curl', 'Dumbbell biceps curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, equip: 'dumbbells', load: 'kg', perHand: true, inc: 1, std: [0.08, 0.15, 0.25, 0.38, 0.5],
  desc: 'Standing, curl the dumbbells toward the shoulders with elbows at your sides.',
  steps: ['Stand with dumbbells at your sides, palms forward.', 'Curl up without moving the elbows.', 'Lower over about three seconds.'],
  cues: ['No swinging.'], mistakes: ['Elbows drifting forward.'],
  easier: 'Lighter dumbbells', harder: 'Heavier dumbbells or slower lowering', regions: ['elbow', 'wrist'],
});

// ---------- Gym (shown in the plan on gym days). Weights are logged in kg; dumbbell weights are per hand. ----------
// std: estimated 1RM as a multiple of bodyweight for beginner, novice, intermediate, advanced, elite (adult male).
const g = (id, name, o) => x(id, name, { equip: 'gym', load: 'kg', inc: 2.5, role: 'c', ...o });
g('bench_press', 'Barbell bench press', {
  cat: ['chest', 'triceps'], prim: ['Chest'], sec: ['Triceps', 'Front shoulders'], lvl: 2, std: [0.5, 0.75, 1.0, 1.5, 2.0],
  desc: 'The main horizontal press: lower the bar to the chest and press it back up.',
  steps: ['Lie on the bench, eyes under the bar, feet flat on the floor.', 'Grip slightly wider than shoulders, squeeze the shoulder blades together.', 'Unrack and lower the bar to the lower chest with control.', 'Press back up over the shoulders.'],
  cues: ['Shoulder blades pinched and down the whole set.', 'Forearms vertical at the bottom.', 'Use a spotter or safety pins when going heavy.'],
  mistakes: ['Bouncing the bar off the chest.', 'Elbows flared to 90°.', 'Lifting the hips off the bench.'],
  easier: 'db_bench_press', harder: 'Pause one second on the chest', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
g('db_bench_press', 'Dumbbell bench press', {
  cat: ['chest', 'triceps'], prim: ['Chest'], sec: ['Triceps', 'Front shoulders'], lvl: 2, perHand: true, inc: 2, std: [0.2, 0.32, 0.45, 0.65, 0.85],
  desc: 'Pressing with dumbbells gives a longer range and lets each side work on its own.',
  steps: ['Sit with the dumbbells on your thighs, then lie back and bring them to the chest.', 'Press up until the arms are straight.', 'Lower slowly to chest level.'],
  cues: ['Dumbbells travel slightly together at the top.', 'Control the bottom stretch.'],
  mistakes: ['Dropping the weights at the bottom.', 'Shoulders rolling forward.'],
  easier: 'Lighter dumbbells or push-ups', harder: 'bench_press', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
g('incline_db_press', 'Incline dumbbell press', {
  cat: ['chest', 'shoulders'], prim: ['Upper chest'], sec: ['Front shoulders', 'Triceps'], lvl: 2, perHand: true, inc: 2, std: [0.17, 0.28, 0.4, 0.58, 0.75],
  desc: 'Bench set to about 30°: shifts the work toward the upper chest and front shoulders.',
  steps: ['Set the bench to about 30°.', 'Start with the dumbbells at the upper chest.', 'Press up and slightly together.', 'Lower under control.'],
  cues: ['Keep the incline low; steeper turns it into a shoulder press.', 'Wrists stacked over elbows.'],
  mistakes: ['Bench too steep.', 'Arching hard off the bench.'],
  easier: 'Lighter dumbbells', harder: 'Two-second pause at the bottom', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
g('close_grip_bench', 'Close-grip bench press', {
  cat: ['triceps', 'chest'], prim: ['Triceps'], sec: ['Chest', 'Front shoulders'], lvl: 3, std: [0.4, 0.65, 0.85, 1.25, 1.65],
  desc: 'Bench press with hands shoulder-width: one of the heaviest triceps builders.',
  steps: ['Grip the bar at shoulder width.', 'Lower to the lower chest with elbows tucked.', 'Press up to full lockout.'],
  cues: ['Elbows close to the body.', 'Hands not narrower than the shoulders (hard on the wrists).'],
  mistakes: ['Grip too narrow.', 'Elbows flaring.'],
  easier: 'triceps_pushdown', harder: 'Pause at the chest', regions: ['elbow', 'wrist', 'shoulder'],
});
g('chest_dip', 'Parallel bar dip', {
  cat: ['chest', 'triceps'], prim: ['Lower chest', 'Triceps'], sec: ['Front shoulders'], lvl: 3, load: null, inc: 0,
  desc: 'On dip bars, lower until the upper arms are parallel and press up. Lean forward for chest, stay upright for triceps.',
  steps: ['Support yourself on straight arms between the bars.', 'Lean slightly forward and lower until the upper arms are parallel to the floor.', 'Press back to straight arms.'],
  cues: ['Shoulders down, away from the ears.', 'Stop at parallel if the shoulders complain.'],
  mistakes: ['Dropping too deep.', 'Swinging the legs.'],
  easier: 'Assisted dip machine or bench dips', harder: 'Add weight with a belt', regions: ['shoulder', 'elbow', 'wrist', 'chest'],
});
g('lat_pulldown', 'Lat pulldown', {
  cat: ['back', 'biceps'], prim: ['Lats'], sec: ['Biceps', 'Upper back'], lvl: 1, std: [0.45, 0.65, 0.9, 1.2, 1.5],
  desc: 'Pull a wide bar to the upper chest. The main lat builder when pull-ups are not yet possible for sets of eight.',
  steps: ['Sit with thighs under the pad, grip slightly wider than shoulders.', 'Lean back slightly and pull the bar to the upper chest.', 'Drive the elbows down toward the hips.', 'Let the bar rise until the arms are straight.'],
  cues: ['Lead with the elbows, not the hands.', 'Chest up toward the bar.', 'Full stretch at the top.'],
  mistakes: ['Leaning far back and swinging.', 'Pulling the bar behind the neck.'],
  easier: 'Lighter weight', harder: 'pullup', regions: ['shoulder', 'elbow'],
});
g('close_grip_pulldown', 'Close-grip pulldown', {
  cat: ['back', 'biceps'], prim: ['Lats'], sec: ['Biceps'], lvl: 1, std: [0.45, 0.65, 0.9, 1.2, 1.5], grip: 'close',
  desc: 'A narrow neutral handle lets the lats work through a longer range and brings in more biceps.',
  steps: ['Attach a close neutral handle and sit under the pad.', 'Pull the handle to the lower chest.', 'Return to a full stretch.'],
  cues: ['Elbows close to the ribs.', 'Squeeze the lats at the bottom.'],
  mistakes: ['Short range at the top.', 'Rounding forward.'],
  easier: 'Lighter weight', harder: 'chinup', regions: ['shoulder', 'elbow'],
});
g('seated_cable_row', 'Seated cable row', {
  cat: ['back', 'biceps'], prim: ['Upper back', 'Lats'], sec: ['Biceps', 'Rear shoulders'], lvl: 1, std: [0.45, 0.7, 0.95, 1.3, 1.65],
  desc: 'Row a cable handle to the belly with a tall torso. Builds back thickness.',
  steps: ['Sit with feet on the platform, knees soft, back tall.', 'Pull the handle to the belly, elbows back.', 'Squeeze the shoulder blades for a second.', 'Return until the arms are straight.'],
  cues: ['Torso stays still.', 'Shoulders down, chest up.'],
  mistakes: ['Rocking the torso.', 'Shrugging.'],
  easier: 'Lighter weight', harder: 'Two-second squeeze', regions: ['shoulder', 'elbow', 'lower_back'],
});
g('barbell_row', 'Barbell row', {
  cat: ['back', 'biceps'], prim: ['Upper back', 'Lats'], sec: ['Biceps', 'Lower back'], lvl: 3, std: [0.5, 0.7, 0.95, 1.25, 1.55],
  desc: 'Bent over with a flat back, row the bar to the lower ribs.',
  steps: ['Hinge until the torso is about 30° above horizontal, knees soft.', 'Let the bar hang under the shoulders.', 'Row it to the lower ribs.', 'Lower under control.'],
  cues: ['Back flat, braced.', 'Elbows drive back past the body.'],
  mistakes: ['Standing up during the set.', 'Rounding the back.'],
  easier: 'seated_cable_row', harder: 'Pause at the top', regions: ['lower_back', 'shoulder', 'elbow'],
});
g('straight_arm_pulldown', 'Straight-arm pulldown', {
  cat: ['back'], prim: ['Lats'], sec: ['Triceps (long head)', 'Core'], lvl: 1, role: 'i', inc: 2.5, std: [0.15, 0.25, 0.38, 0.52, 0.68],
  desc: 'Arms stay straight while the lats sweep the bar from eye level to the thighs. Isolates the lats.',
  steps: ['Stand facing a high cable, hinge slightly.', 'Hold the bar with straight arms at eye level.', 'Sweep it down to the thighs.', 'Return slowly.'],
  cues: ['Arms straight, slight elbow bend.', 'Feel it under the armpits.'],
  mistakes: ['Bending the elbows (turns into a pushdown).'],
  easier: 'Lighter weight', harder: 'Pause at the thighs', regions: ['shoulder'],
});
g('face_pull', 'Face pull', {
  cat: ['shoulders', 'back'], prim: ['Rear shoulders', 'Upper back'], sec: ['Rotator cuff'], lvl: 1, role: 'i', std: [0.12, 0.2, 0.3, 0.42, 0.55],
  desc: 'Pull a rope to the face with high elbows. Keeps the shoulders healthy under heavy pressing.',
  steps: ['Set a rope at face height.', 'Pull it toward the forehead, elbows high and wide.', 'Rotate the hands back at the end.', 'Return slowly.'],
  cues: ['Elbows at shoulder height or higher.', 'Light weight, perfect form.'],
  mistakes: ['Going heavy and leaning back.'],
  easier: 'Lighter weight', harder: 'Pause two seconds at the face', regions: ['shoulder'],
});
g('overhead_press', 'Standing overhead press', {
  cat: ['shoulders', 'triceps'], prim: ['Shoulders'], sec: ['Triceps', 'Upper chest', 'Core'], lvl: 3, std: [0.35, 0.55, 0.75, 1.0, 1.3],
  desc: 'Press the bar from the shoulders to overhead while standing. The king of shoulder size and strength.',
  steps: ['Bar on the front of the shoulders, grip just outside them.', 'Brace the abs and squeeze the glutes.', 'Press straight up, moving the head back slightly to clear the bar.', 'Lock out overhead and lower to the shoulders.'],
  cues: ['Ribs down, no leaning back.', 'Bar travels in a straight line.'],
  mistakes: ['Arching the lower back.', 'Pressing in front of the face.'],
  easier: 'db_shoulder_press', harder: 'Pause at the forehead', regions: ['shoulder', 'elbow', 'wrist', 'lower_back'],
});
g('db_shoulder_press', 'Seated dumbbell shoulder press', {
  cat: ['shoulders', 'triceps'], prim: ['Shoulders'], sec: ['Triceps'], lvl: 2, perHand: true, inc: 2, std: [0.15, 0.25, 0.35, 0.5, 0.65],
  desc: 'Seated with back support, press dumbbells from shoulder height to overhead.',
  steps: ['Sit with the backrest upright, dumbbells at shoulder height.', 'Press up until the arms are straight.', 'Lower to ear level.'],
  cues: ['Forearms vertical.', 'Back against the pad.'],
  mistakes: ['Clashing the dumbbells.', 'Arching away from the pad.'],
  easier: 'Lighter dumbbells', harder: 'overhead_press', regions: ['shoulder', 'elbow', 'wrist'],
});
g('arnold_press', 'Arnold press', {
  cat: ['shoulders'], prim: ['Front shoulders', 'Side shoulders'], sec: ['Triceps'], lvl: 2, perHand: true, inc: 2, std: [0.12, 0.2, 0.3, 0.42, 0.55],
  desc: 'A dumbbell press that starts palms-in in front of the face and rotates to palms-forward overhead.',
  steps: ['Start with dumbbells in front of the face, palms toward you.', 'Rotate the palms forward as you press up.', 'Reverse the rotation on the way down.'],
  cues: ['Smooth rotation.', 'Full range.'],
  mistakes: ['Rushing the rotation.'],
  easier: 'db_shoulder_press', harder: 'Slower lowering', regions: ['shoulder', 'elbow'],
});
g('lateral_raise', 'Dumbbell lateral raise', {
  cat: ['shoulders'], prim: ['Side shoulders'], sec: ['Traps'], lvl: 1, role: 'i', perHand: true, inc: 1, view: 'front', std: [0.05, 0.08, 0.12, 0.17, 0.23],
  desc: 'Raise the dumbbells out to the sides to shoulder height. The exercise for wider, rounder shoulders.',
  steps: ['Stand with dumbbells at your sides, slight bend in the elbows.', 'Raise them out to the sides to shoulder height.', 'Lower slowly.'],
  cues: ['Lead with the elbows.', 'Pinkies slightly up is fine; do not shrug.', 'Light weight, strict reps.'],
  mistakes: ['Swinging with the hips.', 'Raising above shoulder height with the traps.'],
  easier: 'Lighter dumbbells', harder: 'Three-second lowering', regions: ['shoulder'],
});
g('barbell_curl', 'Barbell curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, role: 'i', inc: 2.5, std: [0.2, 0.35, 0.5, 0.7, 0.95],
  desc: 'Curl a barbell from the thighs to the shoulders with the elbows pinned.',
  steps: ['Stand tall, bar at the thighs, palms forward at shoulder width.', 'Curl up without moving the elbows.', 'Squeeze at the top.', 'Lower over two to three seconds.'],
  cues: ['Elbows stay at your sides.', 'No body swing.'],
  mistakes: ['Swinging the torso.', 'Elbows drifting forward.'],
  easier: 'db_curl', harder: 'Slow three-second lowering', regions: ['elbow', 'wrist'],
});
g('hammer_curl', 'Hammer curl', {
  cat: ['biceps'], prim: ['Biceps (brachialis)', 'Forearms'], sec: [], lvl: 1, role: 'i', perHand: true, inc: 1, std: [0.08, 0.15, 0.25, 0.37, 0.5],
  desc: 'Curl with palms facing each other. Builds the brachialis, which pushes the biceps up and thickens the arm.',
  steps: ['Hold dumbbells at your sides, palms facing in.', 'Curl up keeping the neutral grip.', 'Lower slowly.'],
  cues: ['Thumbs up the whole time.', 'Elbows pinned.'],
  mistakes: ['Swinging.'],
  easier: 'Lighter dumbbells', harder: 'Heavier, slower lowering', regions: ['elbow', 'wrist'],
});
g('incline_db_curl', 'Incline dumbbell curl', {
  cat: ['biceps'], prim: ['Biceps (long head)'], sec: ['Forearms'], lvl: 2, role: 'i', perHand: true, inc: 1, std: [0.06, 0.12, 0.2, 0.3, 0.4],
  desc: 'Lying back on an incline bench, the arms hang behind the body and the biceps work from a full stretch.',
  steps: ['Set the bench to about 60° and lie back.', 'Let the dumbbells hang straight down.', 'Curl up without moving the upper arms.', 'Lower to a full stretch.'],
  cues: ['Upper arms stay vertical.', 'Slow stretch at the bottom.'],
  mistakes: ['Bringing the elbows forward.'],
  easier: 'db_curl', harder: 'Pause at the bottom', regions: ['elbow', 'shoulder'],
});
g('preacher_curl', 'Preacher curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, role: 'i', inc: 2.5, std: [0.15, 0.28, 0.42, 0.6, 0.8],
  desc: 'Upper arms rest on an angled pad so the biceps cannot cheat.',
  steps: ['Sit at the preacher bench, armpits on the top of the pad.', 'Curl the bar up.', 'Lower until the arms are almost straight.'],
  cues: ['Control the bottom; do not drop into a locked elbow.'],
  mistakes: ['Lifting the elbows off the pad.'],
  easier: 'Lighter weight', harder: 'Slow lowering', regions: ['elbow', 'wrist'],
});
g('cable_curl', 'Cable curl', {
  cat: ['biceps'], prim: ['Biceps'], sec: ['Forearms'], lvl: 1, role: 'i', inc: 2.5, std: [0.15, 0.28, 0.42, 0.6, 0.8],
  desc: 'Curl a bar from a low pulley. The cable keeps tension on the biceps at the top and bottom.',
  steps: ['Stand facing a low pulley with a straight bar.', 'Curl it to the shoulders.', 'Lower slowly.'],
  cues: ['Elbows fixed at the sides.'], mistakes: ['Leaning back.'],
  easier: 'Lighter weight', harder: 'Squeeze two seconds at the top', regions: ['elbow', 'wrist'],
});
g('triceps_pushdown', 'Triceps pushdown', {
  cat: ['triceps'], prim: ['Triceps'], sec: [], lvl: 1, role: 'i', inc: 2.5, std: [0.25, 0.4, 0.6, 0.85, 1.1],
  desc: 'Push a cable bar or rope down to full lockout with the elbows pinned.',
  steps: ['Face a high pulley, elbows at your sides.', 'Push the bar down until the arms are straight.', 'Return until the forearms are just above parallel.'],
  cues: ['Elbows do not move.', 'Squeeze at lockout.'], mistakes: ['Leaning over the bar to push with bodyweight.'],
  easier: 'Lighter weight', harder: 'Single-arm, slower', regions: ['elbow'],
});
g('overhead_triceps_extension', 'Overhead triceps extension', {
  cat: ['triceps'], prim: ['Triceps (long head)'], sec: [], lvl: 2, role: 'i', inc: 2, std: [0.12, 0.2, 0.3, 0.42, 0.55],
  desc: 'With a dumbbell held overhead in both hands, lower it behind the head and extend. Trains the biggest part of the triceps.',
  steps: ['Hold one dumbbell overhead with both hands.', 'Lower it behind your head, elbows pointing up.', 'Extend back to straight arms.'],
  cues: ['Elbows stay narrow.', 'Ribs down.'], mistakes: ['Elbows flaring wide.', 'Arching the back.'],
  easier: 'Lighter dumbbell', harder: 'Slower lowering', regions: ['elbow', 'shoulder'],
});
g('skull_crusher', 'Skull crusher', {
  cat: ['triceps'], prim: ['Triceps'], sec: [], lvl: 2, role: 'i', inc: 2.5, std: [0.2, 0.32, 0.45, 0.65, 0.85],
  desc: 'Lying on a bench, lower an EZ bar toward the forehead by bending only the elbows, then extend.',
  steps: ['Lie on the bench holding the bar over the shoulders.', 'Bend the elbows to lower it toward the forehead.', 'Extend back up.'],
  cues: ['Upper arms stay still, angled slightly back.', 'Control every rep.'], mistakes: ['Moving the shoulders.', 'Going too heavy for the elbows.'],
  easier: 'triceps_pushdown', harder: 'Lower behind the head for more stretch', regions: ['elbow'],
});
g('back_squat', 'Barbell back squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Hamstrings', 'Core'], lvl: 3, inc: 5, std: [0.75, 1.25, 1.5, 2.0, 2.5],
  desc: 'Bar on the upper back, squat to at least parallel. The foundation of leg strength.',
  steps: ['Bar on the upper back, feet shoulder-width.', 'Brace, then sit down between your heels.', 'Reach at least parallel.', 'Drive up through the whole foot.'],
  cues: ['Brace before every rep.', 'Knees follow the toes.', 'Use safety bars in the rack.'],
  mistakes: ['Heels lifting.', 'Knees caving.', 'Rounding at the bottom.'],
  easier: 'goblet_squat', harder: 'Pause at the bottom', regions: ['knee', 'hip', 'lower_back'],
});
g('goblet_squat', 'Goblet squat', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Core'], lvl: 1, inc: 2, std: [0.15, 0.25, 0.4, 0.55, 0.7],
  desc: 'Hold a dumbbell at the chest and squat deep. Teaches a great squat position.',
  steps: ['Hold a dumbbell vertically against the chest.', 'Squat down with elbows inside the knees.', 'Stand back up.'],
  cues: ['Chest tall.', 'Deep but controlled.'], mistakes: ['Dumbbell drifting away from the chest.'],
  easier: 'squat', harder: 'back_squat', regions: ['knee', 'hip'],
});
g('romanian_deadlift', 'Romanian deadlift', {
  cat: ['legs', 'glutes', 'back'], prim: ['Hamstrings', 'Glutes'], sec: ['Lower back', 'Grip'], lvl: 2, inc: 5, std: [0.6, 0.9, 1.2, 1.6, 2.0],
  desc: 'Push the hips back with soft knees and a flat back, lowering the bar along the legs. Builds the hamstrings and glutes.',
  steps: ['Stand with the bar at the thighs.', 'Push the hips back, bar sliding down the legs.', 'Stop when the hamstrings are fully stretched, around mid-shin.', 'Drive the hips forward to stand.'],
  cues: ['Back flat, neck neutral.', 'Bar stays touching the legs.'], mistakes: ['Rounding the back.', 'Squatting the weight down.'],
  easier: 'good_morning', harder: 'Slower lowering', regions: ['lower_back', 'thigh'],
});
g('leg_press', 'Leg press', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Hamstrings'], lvl: 1, inc: 10, std: [1.0, 1.75, 2.5, 3.5, 4.5],
  desc: 'Push the platform away on the leg press machine. Lets you train the legs hard with the back supported.',
  steps: ['Sit with the back flat on the pad, feet shoulder-width on the platform.', 'Lower until the knees are at about 90°.', 'Press back up without locking the knees.'],
  cues: ['Lower back stays on the pad.', 'Knees track the toes.'], mistakes: ['Lowering so deep the hips lift.', 'Locking the knees hard.'],
  easier: 'Lighter weight', harder: 'Single-leg', regions: ['knee', 'hip', 'lower_back'],
});
g('leg_curl', 'Lying leg curl', {
  cat: ['legs'], prim: ['Hamstrings'], sec: ['Calves'], lvl: 1, role: 'i', inc: 2.5, std: [0.25, 0.4, 0.55, 0.75, 0.95],
  desc: 'Curl the pad toward the glutes on the leg curl machine.',
  steps: ['Lie face down, pad just above the heels.', 'Curl the heels toward the glutes.', 'Lower slowly.'],
  cues: ['Hips stay on the pad.'], mistakes: ['Lifting the hips to cheat.'],
  easier: 'hamstring_walkout', harder: 'Slower lowering', regions: ['knee', 'thigh'],
});
g('leg_extension', 'Leg extension', {
  cat: ['legs'], prim: ['Quadriceps'], sec: [], lvl: 1, role: 'i', inc: 2.5, std: [0.3, 0.5, 0.7, 0.95, 1.2],
  desc: 'Extend the knees against the pad. Isolates the quadriceps.',
  steps: ['Sit with the pad on the lower shins.', 'Straighten the legs.', 'Lower under control.'],
  cues: ['Squeeze at the top.'], mistakes: ['Kicking the weight up.'],
  easier: 'Lighter weight', harder: 'Pause at the top', regions: ['knee'],
});
g('standing_calf_raise', 'Standing calf raise', {
  cat: ['legs'], prim: ['Calves'], sec: [], lvl: 1, role: 'i', inc: 5, std: [0.5, 0.85, 1.2, 1.6, 2.0],
  desc: 'Calf raise on the machine or holding weight, from a full stretch to full height.',
  steps: ['Balls of the feet on the platform edge.', 'Lower the heels into a stretch.', 'Rise as high as possible.'],
  cues: ['Pause at the bottom and top.'], mistakes: ['Bouncing.'],
  easier: 'calf_raise', harder: 'Single-leg with a dumbbell', regions: ['ankle', 'calf'],
});
g('hip_thrust', 'Barbell hip thrust', {
  cat: ['glutes'], prim: ['Glutes'], sec: ['Hamstrings'], lvl: 2, inc: 5, std: [0.75, 1.25, 1.75, 2.3, 2.9],
  desc: 'Shoulders on a bench, bar across the hips, drive the hips up.',
  steps: ['Sit with the upper back against the bench, bar over the hips (use a pad).', 'Drive the hips up until the body is flat from shoulders to knees.', 'Squeeze the glutes, then lower.'],
  cues: ['Chin tucked, ribs down.', 'Shins vertical at the top.'], mistakes: ['Overarching the lower back.'],
  easier: 'glute_bridge', harder: 'Pause two seconds at the top', regions: ['hip', 'lower_back'],
});
g('walking_lunge', 'Dumbbell walking lunge', {
  cat: ['legs', 'glutes'], prim: ['Quadriceps', 'Glutes'], sec: ['Adductors'], lvl: 2, perHand: true, per: 'leg', inc: 2, std: [0.1, 0.2, 0.3, 0.42, 0.55],
  desc: 'Walk forward in lunges holding dumbbells.',
  steps: ['Hold dumbbells at your sides.', 'Step forward into a lunge, back knee near the floor.', 'Drive up and step through into the next lunge.'],
  cues: ['Long steps, upright torso.'], mistakes: ['Front knee caving.'],
  easier: 'reverse_lunge', harder: 'Heavier dumbbells', regions: ['knee', 'hip'],
});
g('hanging_leg_raise', 'Hanging leg raise', {
  cat: ['abs'], prim: ['Lower abs', 'Hip flexors'], sec: ['Grip'], lvl: 3, load: null, inc: 0,
  desc: 'Hanging from a bar, raise straight legs to hip height or higher.',
  steps: ['Hang with straight arms.', 'Raise straight legs to at least horizontal.', 'Lower without swinging.'],
  cues: ['Curl the pelvis at the top.'], mistakes: ['Swinging.'],
  easier: 'hanging_knee_raise', harder: 'Toes to bar', regions: ['shoulder', 'lower_back'],
});
g('cable_crunch', 'Cable crunch', {
  cat: ['abs'], prim: ['Abs'], sec: [], lvl: 1, role: 'i', inc: 2.5, std: [0.3, 0.5, 0.7, 0.95, 1.2],
  desc: 'Kneeling under a high pulley, crunch down by curling the spine.',
  steps: ['Kneel facing the pulley, rope beside your head.', 'Curl the ribs toward the hips.', 'Return slowly.'],
  cues: ['Move the spine, not the hips.'], mistakes: ['Sitting back on the heels to pull with bodyweight.'],
  easier: 'Lighter weight', harder: 'Pause at the bottom', regions: ['lower_back', 'abdomen'],
});

export const EXERCISES = LIST;
export const EX = Object.fromEntries(LIST.map((e) => [e.id, e]));

/** Can this exercise be done here? At the gym everything is available; at home only bodyweight plus owned equipment. */
export const isAvailable = (ex, equipment, place = 'home') => place === 'gym' || !ex.equip || (ex.equip !== 'gym' && !!(equipment && equipment[ex.equip]));

export const isWeighted = (ex) => ex?.load === 'kg';

/** Estimated one-rep max (Epley). */
export const e1rm = (kg, reps) => (kg > 0 && reps > 0 ? kg * (1 + reps / 30) : 0);

export const EQUIPMENT_LABEL = { ...{ bar: 'Pull-up bar', band: 'Resistance band', dumbbells: 'Dumbbells' }, gym: 'Gym' };

/** Resolve an easier/harder field: an exercise id becomes a link, anything else is advice text. */
export const variation = (v) => (v && EX[v] ? { id: v, name: EX[v].name } : v ? { text: v } : null);

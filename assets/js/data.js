/* ==========================================================================
   Ocula Verified Paper Data (tables/main_results.tex, efficiency.tex,
   placement.tex, app_budget.tex, app_qwen4b.tex, figures/assets/*)
   ========================================================================== */

window.OCULA_DATA = {
  // Living Figure 1 Teaser (Human Eyes vs. Ocula panoramic motion composite + 4 timeline steps)
  teaser: {
    humanImg: "assets/img/teaser/human_fovea.jpg",
    panoImg: "assets/img/teaser/ocula_pano.jpg",
    futureHorseImg: "assets/img/teaser/future_horse.webp",
    humanGaze: [0.585, 0.352],
    humanSaccade: [0.768, 0.492],
    // Coordinates aligned to ocula_pano.jpg (2718x905) & the horse_0..3 frames; the timeline
    // thumbnails draw 640x360 copies of those frames (teaser/step_0..3.jpg) into 320x184 canvases
    steps: [
      {
        label: "t − 2",
        img: "assets/img/teaser/step_0.jpg",
        panoGaze: [0.235, 0.36],
        thumbGaze: [0.50, 0.50],
        isFuture: false
      },
      {
        label: "t − 1",
        img: "assets/img/teaser/step_1.jpg",
        panoGaze: [0.460, 0.165],
        thumbGaze: [0.49, 0.34],
        isFuture: false
      },
      {
        label: "t",
        img: "assets/img/teaser/step_2.jpg",
        panoGaze: [0.628, 0.515],
        thumbGaze: [0.49, 0.44],
        isFuture: false
      },
      {
        label: "t + 1",
        img: "assets/img/teaser/step_3.jpg",
        panoGaze: [0.770, 0.505],
        thumbGaze: [0.52, 0.48],
        isFuture: true
      }
    ]
  },

  // Section 02 Interactive Playground Scenes
  playgroundScenes: {
    horse: {
      name: "Horse Jump",
      img: "assets/img/scenes/horse_2.jpg",
      defaultGaze: [0.47, 0.42],
      saccadePoints: [[0.50, 0.50], [0.47, 0.36], [0.52, 0.48], [0.64, 0.47], [0.44, 0.42]]
    },
    flute: {
      name: "Flute Recital",
      img: "assets/img/scenes/flute.jpg",
      defaultGaze: [0.68, 0.37],
      saccadePoints: [[0.50, 0.50], [0.68, 0.37], [0.49, 0.34], [0.65, 0.40], [0.10, 0.25]]
    },
    elk: {
      name: "Elk & Apple",
      img: "assets/img/scenes/elk.jpg",
      defaultGaze: [0.80, 0.67],
      saccadePoints: [[0.50, 0.50], [0.80, 0.67], [0.46, 0.41], [0.84, 0.72], [0.60, 0.38]]
    },
    skier: {
      name: "Alpine Skier",
      img: "assets/img/scenes/skier.jpg",
      defaultGaze: [0.31, 0.61],
      saccadePoints: [[0.50, 0.50], [0.31, 0.61], [0.30, 0.36], [0.35, 0.74], [0.22, 0.65]]
    },
    motorcycle: {
      name: "Motorcycle",
      img: "assets/img/scenes/motorcycle.jpg",
      defaultGaze: [0.19, 0.66],
      saccadePoints: [[0.50, 0.50], [0.19, 0.66], [0.19, 0.60], [0.36, 0.56], [0.19, 0.71]]
    }
  },

  // Section 03 Closed-Loop Pipeline Step Explanations
  loopSteps: [
    {
      badge: "Step 01",
      title: "Foveated Resampling",
      html: "<strong>Foveated resampling.</strong> Each observation consists of an ordered frame pair <span class=\"math-var\">I<sub>t</sub> = (I<sub>t,1</sub>, I<sub>t,2</sub>)</span>. Before encoding, the warp <span class=\"math-var\"><span class=\"math-script\">𝒲</span></span> applies a shared 64-patch sampling layout around <span class=\"math-var\">g<sub>t</sub></span>, concentrating samples near the gaze while retaining full-frame coverage."
    },
    {
      badge: "Step 02",
      title: "Sparse Encoding",
      html: "<strong>Sparse encoding.</strong> The LoRA-adapted visual encoder processes the warped pair <span class=\"math-var\">I&#x0303;<sub>t</sub></span> in a single pass (<span class=\"mono-inline\">55.5 GFLOPs</span>), embedding both frames jointly into 64 patch tokens before the <span class=\"mono-inline\">2×2</span> spatial merger yields 16 visual tokens <span class=\"math-var\">Z<sub>t</sub></span> for <span class=\"math-var\"><span class=\"math-script\">𝒱</span><sub>T</sub></span>."
    },
    {
      badge: "Step 03",
      title: "Gaze Prediction",
      html: "<strong>Gaze prediction.</strong> Intermediate features <span class=\"math-var\">F<sub>t</sub></span> from ViT blocks 8 and 14 update four memory slots (via a time-conditioned gate) and a decaying gaze-history map, allowing the recurrent predictor (<span class=\"mono-inline\">2.72M</span> params, <span class=\"mono-inline\">0.9 ms</span>) to select the next gaze point <span class=\"math-var\">g<sub>t+1</sub></span>."
    },
    {
      badge: "Step 04",
      title: "Question-Independent Reuse",
      html: "<strong>Question-independent reuse.</strong> Acquisition is independent of downstream questions. Across <span class=\"math-var\">T</span> observations, <span class=\"math-var\"><span class=\"math-script\">𝒱</span><sub>T</sub></span> retains the visual outputs <span class=\"math-var\">{Z<sub>t</sub>}</span>, their source-image positions, and their timestamps, and the frozen LLM reuses this same representation for every query."
    }
  ],


  // Section 04 Autonomous Gaze Demos (5 real benchmark sequences; set `video: "assets/video/xxx.mp4"` on any clip to swap in exported MP4 seamlessly)
  trajectories: {
    horse: {
      benchmark: "Paper Fig. 2",
      title: "Show-Jumping Horse",
      tag: "Sequential tracking",
      video: null,
      description: "Tracks the horse and rider across takeoff, apex, landing, and stride toward the next fence while maintaining full-arena context.",
      frames: [
        { t: "t",      img: "assets/img/seq/horse_seq_0.jpg", gaze: [0.36, 0.41], prev: [0.50, 0.50], teacher: [0.36, 0.41], note: "Fixates on horse & rider approaching fence" },
        { t: "t+0.6s", img: "assets/img/seq/horse_seq_1.jpg", gaze: [0.44, 0.25], prev: [0.36, 0.41], teacher: [0.44, 0.25], note: "Saccades upward to apex of leap" },
        { t: "t+1.2s", img: "assets/img/seq/horse_seq_2.jpg", gaze: [0.44, 0.43], prev: [0.44, 0.25], teacher: [0.44, 0.43], note: "Follows landing & recovery stride" },
        { t: "t+1.8s", img: "assets/img/seq/horse_seq_3.jpg", gaze: [0.46, 0.42], prev: [0.44, 0.43], teacher: [0.46, 0.42], note: "Tracks gallop across arena" },
        { t: "t+2.4s", img: "assets/img/seq/horse_seq_4.jpg", gaze: [0.51, 0.45], prev: [0.46, 0.42], teacher: [0.51, 0.45], note: "Advances toward next jump obstacle" }
      ]
    },
    table_tennis: {
      benchmark: "Video-MME",
      title: "Table Tennis Rally",
      tag: "Long saccade & revisit",
      video: null,
      description: "Gaze moves from the near player to the far player and back across 0.6 s pairs, bringing each player into fine view at different moments while retaining full-court coverage.",
      frames: [
        { t: "t",      img: "assets/img/seq/table_tennis_0.jpg", gaze: [0.58, 0.57], prev: [0.43, 0.14], teacher: [0.58, 0.56], note: "Fixates on near player receiving serve" },
        { t: "t+0.6s", img: "assets/img/seq/table_tennis_1.jpg", gaze: [0.56, 0.67], prev: [0.42, 0.16], teacher: [0.56, 0.67], note: "Local refinement onto paddle contact" },
        { t: "t+1.2s", img: "assets/img/seq/table_tennis_2.jpg", gaze: [0.39, 0.23], prev: [0.55, 0.68], teacher: [0.46, 0.19], note: "Long saccade up to far player return" },
        { t: "t+1.8s", img: "assets/img/seq/table_tennis_3.jpg", gaze: [0.55, 0.73], prev: [0.43, 0.19], teacher: [0.43, 0.21], note: "Revisits near player as rally shifts back" },
        { t: "t+2.4s", img: "assets/img/seq/table_tennis_4.jpg", gaze: [0.44, 0.17], prev: [0.48, 0.71], teacher: [0.54, 0.54], note: "Long saccade back to opponent stance" }
      ]
    },
    butterfly: {
      benchmark: "MotionBench",
      title: "Butterfly & Flower",
      tag: "Local adjustment",
      description: "Shorter shifts keep fine sampling around the butterfly’s wings and the flower center, resolving subtle motion without losing surrounding context.",
      frames: [
        { t: "t",      img: "assets/img/seq/butterfly_0.jpg", gaze: [0.46, 0.57], prev: [0.52, 0.18], teacher: [0.48, 0.55], note: "Samples proboscis & stamen contact" },
        { t: "t+0.6s", img: "assets/img/seq/butterfly_1.jpg", gaze: [0.57, 0.22], prev: [0.48, 0.56], teacher: [0.58, 0.20], note: "Saccade upward to inspect upper wing markings" },
        { t: "t+1.2s", img: "assets/img/seq/butterfly_2.jpg", gaze: [0.54, 0.57], prev: [0.56, 0.25], teacher: [0.54, 0.55], note: "Returns to thorax & flower center" },
        { t: "t+1.8s", img: "assets/img/seq/butterfly_3.jpg", gaze: [0.50, 0.27], prev: [0.54, 0.56], teacher: [0.50, 0.28], note: "Tracks wing closure detail" },
        { t: "t+2.4s", img: "assets/img/seq/butterfly_4.jpg", gaze: [0.46, 0.60], prev: [0.51, 0.29], teacher: [0.47, 0.58], note: "Revisits petal-leg contact region" }
      ]
    },
    meerkats: {
      benchmark: "HRVideoBench",
      title: "Meerkat Watch",
      tag: "Multi-subject scanning",
      description: "Gaze alternates between the solitary lookout on the right and the foreground pair, revisiting each sentry as postures change while keeping the group in view.",
      frames: [
        { t: "t",      img: "assets/img/seq/meerkats_0.jpg", gaze: [0.76, 0.42], prev: [0.26, 0.22], teacher: [0.77, 0.42], note: "Saccades right to inspect solitary lookout" },
        { t: "t+0.6s", img: "assets/img/seq/meerkats_1.jpg", gaze: [0.38, 0.22], prev: [0.79, 0.46], teacher: [0.40, 0.21], note: "Sweeps back to foreground pair's head turn" },
        { t: "t+1.2s", img: "assets/img/seq/meerkats_2.jpg", gaze: [0.78, 0.41], prev: [0.38, 0.21], teacher: [0.54, 0.67], note: "Revisits right sentry posture" },
        { t: "t+1.8s", img: "assets/img/seq/meerkats_3.jpg", gaze: [0.40, 0.23], prev: [0.80, 0.41], teacher: [0.56, 0.65], note: "Checks foreground sentry head orientation" },
        { t: "t+2.4s", img: "assets/img/seq/meerkats_4.jpg", gaze: [0.40, 0.21], prev: [0.55, 0.66], teacher: [0.57, 0.68], note: "Maintains fine sampling on primary watcher" }
      ]
    },
    picnic: {
      benchmark: "MotionBench",
      title: "Picnic & Guitar",
      tag: "Interaction tracking",
      description: "Gaze shifts between the guitarist’s strumming hands on the right and the person filming on the left, capturing fine detail on both subjects across successive pairs.",
      frames: [
        { t: "t",      img: "assets/img/seq/picnic_0.jpg", gaze: [0.71, 0.65], prev: [0.14, 0.34], teacher: [0.71, 0.64], note: "Resolves hand position on guitar fretboard" },
        { t: "t+0.6s", img: "assets/img/seq/picnic_1.jpg", gaze: [0.70, 0.67], prev: [0.16, 0.36], teacher: [0.71, 0.67], note: "Tracks chord progression closely" },
        { t: "t+1.2s", img: "assets/img/seq/picnic_2.jpg", gaze: [0.22, 0.43], prev: [0.73, 0.68], teacher: [0.21, 0.43], note: "Long saccade to smartphone held on left" },
        { t: "t+1.8s", img: "assets/img/seq/picnic_3.jpg", gaze: [0.74, 0.65], prev: [0.18, 0.42], teacher: [0.75, 0.65], note: "Revisits guitarist hand motion" },
        { t: "t+2.4s", img: "assets/img/seq/picnic_4.jpg", gaze: [0.22, 0.41], prev: [0.74, 0.66], teacher: [0.20, 0.41], note: "Checks listener reaction & phone framing" }
      ]
    },
    zebras: {
      benchmark: "TOMATO",
      title: "Savannah Zebras",
      tag: "Wide-scene coverage",
      description: "Across a wide savannah scene, gaze distributes fine sampling across moving subgroups of the herd while retaining full-frame context.",
      frames: [
        { t: "t",      img: "assets/img/seq/zebras_0.jpg", gaze: [0.81, 0.46], prev: [0.28, 0.53], teacher: [0.82, 0.45], note: "Inspects grazing zebras on right flank" },
        { t: "t+0.6s", img: "assets/img/seq/zebras_1.jpg", gaze: [0.28, 0.66], prev: [0.75, 0.50], teacher: [0.27, 0.66], note: "Long saccade to foreground zebra & foal" },
        { t: "t+1.2s", img: "assets/img/seq/zebras_2.jpg", gaze: [0.80, 0.47], prev: [0.16, 0.65], teacher: [0.80, 0.47], note: "Revisits rightward herd motion" },
        { t: "t+1.8s", img: "assets/img/seq/zebras_3.jpg", gaze: [0.74, 0.49], prev: [0.27, 0.61], teacher: [0.73, 0.49], note: "Follows central-right subgroup" },
        { t: "t+2.4s", img: "assets/img/seq/zebras_4.jpg", gaze: [0.50, 0.49], prev: [0.76, 0.51], teacher: [0.48, 0.51], note: "Samples mid-ground zebras walking" }
      ]
    }
  },

  // Section 05 Answer Recovery Diagnostic Cases (fixation_placement.pdf)
  recoveryCases: {
    flute: {
      title: "Flute vs. Harp",
      question: "\"Which instrument is being played by the woman seated on the right side of the frame?\"",
      img: "assets/img/scenes/flute.jpg",
      gaze: [0.68, 0.37],
      evidenceBox: [0.57, 0.24, 0.20, 0.30],
      methods: [
        { key: "uniform", name: "Uniform", density: "1.0×", answer: "cello", ok: false, img: "assets/img/insets/flute_uniform.jpg" },
        { key: "random",  name: "Random",  density: "0.9×", answer: "harp",  ok: false, img: "assets/img/insets/flute_random.jpg" },
        { key: "center",  name: "Center",  density: "1.1×", answer: "harp",  ok: false, img: "assets/img/insets/flute_center.jpg" },
        { key: "ocula",   name: "Ocula",   density: "1.8×", answer: "flute", ok: true,  img: "assets/img/insets/flute_ocula.jpg" }
      ]
    },
    motorcycle: {
      title: "Motorcycle vs. Dirt Bike",
      question: "\"What is the person in the white helmet riding?\"",
      img: "assets/img/scenes/motorcycle.jpg",
      gaze: [0.19, 0.66],
      evidenceBox: [0.10, 0.51, 0.18, 0.31],
      methods: [
        { key: "uniform", name: "Uniform", density: "1.0×", answer: "dirt bike",  ok: false, img: "assets/img/insets/motorcycle_uniform.jpg" },
        { key: "random",  name: "Random",  density: "0.8×", answer: "dirt bike",  ok: false, img: "assets/img/insets/motorcycle_random.jpg" },
        { key: "center",  name: "Center",  density: "0.9×", answer: "dirt bike",  ok: false, img: "assets/img/insets/motorcycle_center.jpg" },
        { key: "ocula",   name: "Ocula",   density: "1.9×", answer: "motorcycle", ok: true,  img: "assets/img/insets/motorcycle_ocula.jpg" }
      ]
    },
    elk: {
      title: "Apple vs. Carrot",
      question: "\"What object does the person offer to the animal through the window?\"",
      img: "assets/img/scenes/elk.jpg",
      gaze: [0.80, 0.67],
      evidenceBox: [0.71, 0.53, 0.21, 0.34],
      methods: [
        { key: "uniform", name: "Uniform", density: "1.0×", answer: "carrot", ok: false, img: "assets/img/insets/elk_uniform.jpg" },
        { key: "random",  name: "Random",  density: "0.9×", answer: "liquor", ok: false, img: "assets/img/insets/elk_random.jpg" },
        { key: "center",  name: "Center",  density: "1.0×", answer: "carrot", ok: false, img: "assets/img/insets/elk_center.jpg" },
        { key: "ocula",   name: "Ocula",   density: "1.8×", answer: "apple",  ok: true,  img: "assets/img/insets/elk_ocula.jpg" }
      ]
    },
    skier: {
      title: "Both Poles vs. One Pole",
      question: "\"How is the skier propelling themselves forward on the snow?\"",
      img: "assets/img/scenes/skier.jpg",
      gaze: [0.31, 0.61],
      evidenceBox: [0.18, 0.47, 0.23, 0.34],
      methods: [
        { key: "uniform", name: "Uniform", density: "1.0×", answer: "one pole",   ok: false, img: "assets/img/insets/skier_uniform.jpg" },
        { key: "random",  name: "Random",  density: "0.9×", answer: "one pole",   ok: false, img: "assets/img/insets/skier_random.jpg" },
        { key: "center",  name: "Center",  density: "1.0×", answer: "one pole",   ok: false, img: "assets/img/insets/skier_center.jpg" },
        { key: "ocula",   name: "Ocula",   density: "1.8×", answer: "both poles", ok: true,  img: "assets/img/insets/skier_ocula.jpg" }
      ]
    }
  },

  // Section 05 Benchmarks (tables/main_results.tex, placement.tex, app_qwen4b.tex; sections/experiments.tex)
  benchmarks: [
    {
      id: "perception", name: "Perception Test", cat: "Visual perception", questions: "19,140 questions", dense: 69.05,
      lead: "Near-dense accuracy at 1/4 the patches.",
      takeaway: "Within 0.52 percentage points of 4× Dense Uniform (69.05%), improving over Uniform by +6.31 pts (+11.99 pts on explanatory questions), Center by +1.73 pts, and every 256-patch pruning baseline.",
      lead4B: "Consistent gains on Qwen3-VL-4B.",
      takeaway4B: "On a separately trained 4B backbone (64 patches, 16 tokens), Ocula improves over Uniform by +7.17 pts, Center by +1.75 pts, and Random by +1.06 pts."
    },
    {
      id: "tomato", name: "TOMATO", cat: "Motion & temporal reasoning", questions: "1,484 questions", dense: 33.56,
      lead: "Exceeds 4× Dense Uniform at 1/4 the budget.",
      takeaway: "At 34.57%, 64-patch Ocula surpasses both the strongest 256-patch pruning baseline (+3.37 pts) and 256-patch Dense Uniform (33.56%) using one quarter of the patches and visual tokens.",
      lead4B: "Motion reasoning on Qwen3-VL-4B.",
      takeaway4B: "Outperforms Uniform by +4.92 pts, Center by +1.55 pts, and Random by +1.68 pts at the same 64-patch budget."
    },
    {
      id: "motionbench", name: "MotionBench", cat: "Motion & temporal reasoning", questions: "4,017 questions", dense: 57.75,
      lead: "Highest 1×-token accuracy.",
      takeaway: "Outperforms all 256-patch token-pruning baselines (+1.32 pts over strongest), Uniform (+3.44 pts), Center (+0.82 pts), and prior patch-selection systems at 4.09× lower visual FLOPs.",
      lead4B: "Fine-grained motion on Qwen3-VL-4B.",
      takeaway4B: "Improves over Uniform by +4.56 pts while outperforming both Center and Random under identical warp and budget."
    },
    {
      id: "nextqa", name: "NExT-QA", cat: "General video QA", questions: "8,564 questions", dense: 81.78,
      lead: "Best 1×-token causal & temporal QA.",
      takeaway: "Reaches 80.09%—outperforming all 256-patch pruning methods, OneVision (+0.83 pts), Uniform (+3.16 pts), and Center (+0.93 pts), with gains across why, how, and before/after questions.",
      lead4B: "Causal & temporal QA on Qwen3-VL-4B.",
      takeaway4B: "Reaches 78.81%, improving over Uniform by +3.27 pts, Center by +0.70 pts, and Random by +0.95 pts."
    },
    {
      id: "tempcompass", name: "TempCompass", cat: "Motion & temporal reasoning", questions: "1,580 questions", dense: 72.59,
      lead: "Controlled gains over Center and Uniform.",
      takeaway: "Improves over Center (+0.76 pts), Uniform (+0.51 pts), OneVision (+0.95 pts), AutoGaze (+11.84 pts), and V-CAST / DivPrune / EVS at 4.09× lower visual FLOPs.",
      lead4B: "Tied-first on Qwen3-VL-4B placement.",
      takeaway4B: "Matches Center (67.34%) and outperforms Random (+0.50 pts) under identical encoder, warp, and budget."
    },
    {
      id: "mmeocr", name: "MME-VideoOCR", cat: "Visual perception", questions: "1,456 questions", dense: 56.32,
      lead: "Strong 64-patch text grounding.",
      takeaway: "At 64 patches, learned gaze improves over Uniform (+3.85 pts), Center (+2.95 pts; +9.50 pts on text grounding), and OneVision (+4.81 pts); higher-scoring baselines encode all 256 patches first.",
      lead4B: "Best 64-patch OCR on Qwen3-VL-4B.",
      takeaway4B: "Ranks first among all 4B methods, improving over both Uniform and Center (+0.69 pts) and Random (+0.82 pts)."
    },
    {
      id: "hrvideo", name: "HRVideoBench", cat: "Visual perception", questions: "200 questions", dense: 51.50,
      lead: "Learned gaze lifts high-res perception.",
      takeaway: "Outperforms Center (+1.50 pts), Random (+2.50 pts), OneVision (+2.50 pts), and AutoGaze (+1.00 pts) at 64 patches, matching 256-patch Medoid Selection at 1/4 the vision FLOPs.",
      lead4B: "Best 64-patch accuracy on Qwen3-VL-4B.",
      takeaway4B: "Ranks first at 48.00%, outperforming Center (+0.50 pts), Uniform (+1.00 pts), and Random (+1.50 pts)."
    },
    {
      id: "videomme", name: "Video-MME", cat: "General video QA", questions: "2,700 questions", dense: 68.26,
      lead: "Wins across placement & patch-selection systems.",
      takeaway: "Outperforms Center (+0.93 pts), Random (+0.33 pts), OneVision (+3.33 pts), and AutoGaze (+8.44 pts) under the shared token cap; methods ahead first encode all 256 patches (226.7 vs. 55.5 GFLOPs).",
      lead4B: "Ranks first on Qwen3-VL-4B.",
      takeaway4B: "Scores 60.59%, edging out Uniform (+0.11 pts), Random (+0.40 pts), and Center (+0.44 pts) at 64 patches."
    }
  ],

  // Comparison families ordered from matched-compute controls to 4x-compute post-encoding pruning
  benchGroups: [
    { id: "placement", name: "Matched 64-patch budget · 1× visual FLOPs",  note: "Center & Random share Ocula’s adapted encoder and warp; Uniform uses pretrained weights", noteShort: "Center & Random (same encoder/warp) + Uniform" },
    { id: "patch",     name: "Patch-selection systems · 1× token cap",     note: "Complete pre-encoding systems on their own backbones under Ocula’s per-video token cap",  noteShort: "Own backbones under shared per-video token cap" },
    { id: "pruning",   name: "Post-encoding token pruning · 4.09× FLOPs",  note: "Encode all 256 patches (226.7 GFLOPs) first, then prune to 16 LLM visual tokens",         noteShort: "Encode all 256 patches first, then drop tokens" }
  ],

  // `d` is Ocula minus that method in points, copied from the paper's tables (computed there
  // from unrounded accuracies, so it can differ by 0.01 from a difference of the rounded values)
  results8B: {
    perception: [
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 68.53 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 66.93, d:  1.59 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 66.83, d:  1.69 },
      { method: "Center",         group: "placement", patches: 64,  val: 66.79, d:  1.73 },
      { method: "Random",         group: "placement", patches: 64,  val: 66.78, d:  1.75 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 66.54, d:  1.99 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 66.51, d:  2.02 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 66.18, d:  2.35 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 62.89, d:  5.63 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 62.22, d:  6.31 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 60.31, d:  8.22 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 58.06, d: 10.46 }
    ],
    tomato: [
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 34.57 },
      { method: "Center",         group: "placement", patches: 64,  val: 33.83, d:  0.74 },
      { method: "Random",         group: "placement", patches: 64,  val: 33.69, d:  0.88 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 31.20, d:  3.37 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 30.80, d:  3.77 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 30.73, d:  3.84 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 30.59, d:  3.98 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 30.39, d:  4.18 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 30.12, d:  4.45 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 29.51, d:  5.05 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 28.37, d:  6.20 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 25.00, d:  9.57 }
    ],
    motionbench: [
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 56.46 },
      { method: "Random",         group: "placement", patches: 64,  val: 55.76, d:  0.70 },
      { method: "Center",         group: "placement", patches: 64,  val: 55.64, d:  0.82 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 55.14, d:  1.32 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 55.07, d:  1.39 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 54.54, d:  1.92 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 54.42, d:  2.04 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 53.95, d:  2.51 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 53.12, d:  3.34 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 53.02, d:  3.44 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 52.65, d:  3.81 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 48.34, d:  8.12 }
    ],
    nextqa: [
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 80.09 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 79.75, d:  0.34 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 79.57, d:  0.53 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 79.51, d:  0.58 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 79.34, d:  0.75 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 79.26, d:  0.83 },
      { method: "Random",         group: "placement", patches: 64,  val: 79.19, d:  0.90 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 79.17, d:  0.92 },
      { method: "Center",         group: "placement", patches: 64,  val: 79.16, d:  0.93 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 78.58, d:  1.51 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 76.93, d:  3.16 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 76.33, d:  3.76 }
    ],
    tempcompass: [
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 71.39, d: -1.14 },
      { method: "Random",         group: "placement", patches: 64,  val: 70.76, d: -0.51 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 70.70, d: -0.44 },
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 70.25 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 69.81, d:  0.44 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 69.75, d:  0.51 },
      { method: "Center",         group: "placement", patches: 64,  val: 69.49, d:  0.76 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 69.30, d:  0.95 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 69.18, d:  1.08 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 69.18, d:  1.08 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 69.11, d:  1.14 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 58.42, d: 11.84 }
    ],
    mmeocr: [
      { method: "EVS",            group: "pruning",   patches: 256, val: 53.02, d: -3.71 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 50.55, d: -1.24 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 49.93, d: -0.62 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 49.73, d: -0.41 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 49.66, d: -0.34 },
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 49.31 },
      { method: "Random",         group: "placement", patches: 64,  val: 48.28, d:  1.03 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 46.98, d:  2.34 },
      { method: "Center",         group: "placement", patches: 64,  val: 46.36, d:  2.95 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 45.47, d:  3.85 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 44.51, d:  4.81 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 43.20, d:  6.11 }
    ],
    hrvideo: [
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 53.50, d: -3.00 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 53.00, d: -2.50 },
      { method: "EVS",            group: "pruning",   patches: 256, val: 52.50, d: -2.00 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 51.50, d: -1.00 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 51.00, d: -0.50 },
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 50.50 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 50.50, d:  0.00 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 49.50, d:  1.00 },
      { method: "Center",         group: "placement", patches: 64,  val: 49.00, d:  1.50 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 48.50, d:  2.00 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 48.00, d:  2.50 },
      { method: "Random",         group: "placement", patches: 64,  val: 48.00, d:  2.50 }
    ],
    videomme: [
      { method: "EVS",            group: "pruning",   patches: 256, val: 66.19, d: -3.89 },
      { method: "DivPrune",       group: "pruning",   patches: 256, val: 65.48, d: -3.19 },
      { method: "V-CAST",         group: "pruning",   patches: 256, val: 64.33, d: -2.04 },
      { method: "Random Drop",    group: "pruning",   patches: 256, val: 64.15, d: -1.85 },
      { method: "Medoid",         group: "pruning",   patches: 256, val: 63.96, d: -1.67 },
      { method: "Avg Pooling",    group: "pruning",   patches: 256, val: 62.96, d: -0.67 },
      { method: "Uniform",        group: "placement", patches: 64,  val: 62.44, d: -0.15 },
      { method: "Ocula (Ours)",   group: "ours",      patches: 64,  val: 62.30 },
      { method: "Random",         group: "placement", patches: 64,  val: 61.96, d:  0.33 },
      { method: "Center",         group: "placement", patches: 64,  val: 61.37, d:  0.93 },
      { method: "OneVision",      group: "patch",     patches: 64,  val: 58.96, d:  3.33 },
      { method: "AutoGaze",       group: "patch",     patches: 144, val: 53.85, d:  8.44 }
    ]
  },

  // Controlled Qwen3-VL-4B results (tables/app_qwen4b.tex)
  results4B: {
    perception:  [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 66.77 }, { method: "Random", group: "placement", patches: 64, val: 65.71 }, { method: "Center", group: "placement", patches: 64, val: 65.02 }, { method: "Uniform", group: "placement", patches: 64, val: 59.60 }],
    tomato:      [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 33.69 }, { method: "Center", group: "placement", patches: 64, val: 32.14 }, { method: "Random", group: "placement", patches: 64, val: 32.01 }, { method: "Uniform", group: "placement", patches: 64, val: 28.77 }],
    motionbench: [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 56.29 }, { method: "Center", group: "placement", patches: 64, val: 56.21 }, { method: "Random", group: "placement", patches: 64, val: 55.99 }, { method: "Uniform", group: "placement", patches: 64, val: 51.73 }],
    nextqa:      [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 78.81 }, { method: "Center", group: "placement", patches: 64, val: 78.11 }, { method: "Random", group: "placement", patches: 64, val: 77.86 }, { method: "Uniform", group: "placement", patches: 64, val: 75.54 }],
    tempcompass: [{ method: "Uniform", group: "placement", patches: 64, val: 68.29 }, { method: "Ocula (Ours)", group: "ours", patches: 64, val: 67.34 }, { method: "Center", group: "placement", patches: 64, val: 67.34 }, { method: "Random", group: "placement", patches: 64, val: 66.84 }],
    mmeocr:      [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 43.75 }, { method: "Uniform", group: "placement", patches: 64, val: 43.06 }, { method: "Center", group: "placement", patches: 64, val: 43.06 }, { method: "Random", group: "placement", patches: 64, val: 42.93 }],
    hrvideo:     [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 48.00 }, { method: "Center", group: "placement", patches: 64, val: 47.50 }, { method: "Uniform", group: "placement", patches: 64, val: 47.00 }, { method: "Random", group: "placement", patches: 64, val: 46.50 }],
    videomme:    [{ method: "Ocula (Ours)", group: "ours", patches: 64, val: 60.59 }, { method: "Uniform", group: "placement", patches: 64, val: 60.48 }, { method: "Random", group: "placement", patches: 64, val: 60.19 }, { method: "Center", group: "placement", patches: 64, val: 60.15 }]
  },

  // RTX 4090 Efficiency (tables/efficiency.tex)
  efficiency: [
    { name: "Dense Uniform",  patches: 256, gflops: 226.7, visionMs: 16.4, answerMs: 355, type: "dense" },
    { name: "Token Pruning (EVS / DivPrune / V-CAST)", patches: 256, gflops: 226.7, visionMs: 16.3, answerMs: 150, type: "pruning" },
    { name: "Uniform Sparse", patches: 64,  gflops: 55.3,  visionMs: 13.7, answerMs: 142, type: "uniform" },
    { name: "Ocula (Ours)",   patches: 64,  gflops: 55.5,  visionMs: 17.9, answerMs: 141, type: "ours" }
  ],

  // Budget allocation sweep (tables/app_budget.tex; sections/experiments.tex §4.3)
  budgetSettings: [
    {
      label: "128 patches · 1.2s interval (1.09× tokens)",
      lead: "Detail over frame rate (1.09× tokens).",
      takeaway: "At a matched ~1× nominal token rate, allocating 128 patches every 1.2 s improves over 64p · 0.6 s and 32p · 0.3 s across all 8 benchmarks—even on motion and temporal reasoning tasks.",
      ocula:  [51.00, 51.03, 68.89, 34.70, 57.43, 70.51, 81.66, 63.85],
      center: [51.00, 50.48, 68.37, 35.04, 56.73, 70.32, 81.45, 62.41]
    },
    {
      label: "64 patches · 0.6s interval (1.00× default)",
      lead: "Default operating point (1.00× tokens).",
      takeaway: "With the visual encoder, warp, budget, and frame schedule fixed, Ocula outperforms Center across all 8 benchmarks (+0.74 to +2.95 pts).",
      ocula:  [50.50, 49.31, 68.53, 34.57, 56.46, 70.25, 80.09, 62.30],
      center: [49.00, 46.36, 66.79, 33.83, 55.64, 69.49, 79.16, 61.37]
    },
    {
      label: "32 patches · 0.3s interval (1.03× tokens)",
      lead: "High-frequency sparse (1.03× tokens).",
      takeaway: "At 32 patches per pair and twice the sampling rate, learned gaze still outperforms Center on all 8 benchmarks (+0.45 to +2.00 pts), though coarser views trail 128p · 1.2 s.",
      ocula:  [47.50, 45.12, 64.83, 32.28, 54.89, 68.16, 76.90, 59.70],
      center: [45.50, 43.89, 63.64, 30.53, 54.44, 67.41, 75.58, 58.74]
    },
    {
      label: "64 patches · 0.3s interval (1.99× tokens)",
      lead: "2× observation rate, no retraining.",
      takeaway: "Halving the pair interval online without retraining improves 6 of 8 benchmarks over the default setting (NExT-QA 81.00%, Video-MME 64.04%) while outperforming Center on 7 of 8.",
      ocula:  [49.00, 49.86, 68.91, 33.96, 56.51, 71.14, 81.00, 64.04],
      center: [50.50, 47.87, 67.85, 32.21, 56.29, 71.08, 79.97, 62.74]
    },
    {
      label: "128 patches · 0.3s interval (4.26× tokens)",
      lead: "Surpasses 256p Dense online.",
      takeaway: "Scaling both spatial detail and observation frequency without retraining reaches 71.75% on Perception Test and 83.28% on NExT-QA, exceeding 256-patch Dense Uniform (69.05% / 81.78%).",
      ocula:  [51.00, 56.04, 71.75, 34.97, 58.35, 72.28, 83.28, 67.74],
      center: [49.00, 53.71, 70.68, 34.77, 57.53, 72.59, 82.71, 67.11]
    }
  ],

  budgetBenchShort: ["HRVid", "OCR", "PercT", "TOMATO", "Motion", "TempC", "NExT", "VidMME"]
};

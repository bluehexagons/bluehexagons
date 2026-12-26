import { pages } from '../site.ts';

export type Credit = { label: string; detail: string; contributors?: { label: string; href: string }[] };
export type ProjectImage = { path: string; alt: string; caption?: string; video?: string };
export type Project = {
  id: string;
  name: string;
  category: string;
  page?: string;
  pitch?: string;
  intro?: string;
  work?: string;
  description: string;
  credit: Credit;
  images?: [ProjectImage, ...ProjectImage[]];
  links: { href: string; label: string }[];
};

// Poster stills from the official YouTube uploads. Serve these locally until playback.
export const antistaticTrailers = [
  { title: 'Release trailer', duration: '0:30', video: 'https://youtu.be/yfAsj7hwDug', poster: 'assets/antistatic/antistatic-0.10-release.jpg' },
  { title: 'Feature overview', duration: '1:15', video: 'https://youtu.be/_Hz_YC2hBZA', poster: 'assets/antistatic/antistatic-0.10-overview.jpg' },
  { title: 'Teaser trailer', duration: '0:15', video: 'https://youtu.be/_JfMRdzcdmc', poster: 'assets/antistatic/antistatic-0.10-teaser.jpg' },
  { title: 'Vertical teaser', duration: '0:15', video: 'https://www.youtube.com/shorts/O0_uwSSEsc0', poster: 'assets/antistatic/antistatic-0.10-vertical.jpg' },
];

// Original screenshots from the 0.10 itch.io listing.
const antistaticClash = {
  path: 'assets/antistatic/antistatic-0.10-clash.png',
  alt: 'A yellow fighter lands a hit on a silver opponent in a metal corridor.',
  caption: 'A close-range hit in one of the rebuilt arenas.',
};
const antistaticPlatforms = {
  path: 'assets/antistatic/antistatic-0.10-platforms.png',
  alt: 'Fighters battle across suspended platforms in an industrial arena.',
};

export const antistaticGallery: ProjectImage[] = [
  { path: 'assets/antistatic/antistatic-0.10-versus.png', alt: 'Three fighters on platforms against purple mountains, with damage, stocks, and energy visible.', caption: 'Silicon, Iron, and Helium in a three-player match.' },
  antistaticClash,
  { path: 'assets/antistatic/antistatic-0.10-sunset.png', alt: 'A green fighter launches an opponent toward a raised platform at sunset.' },
  antistaticPlatforms,
  { path: 'assets/antistatic/antistatic-0.10-docks.png', alt: 'A green projectile passes below an airborne fighter on a moonlit dock.' },
];

export const antistaticArchive: ProjectImage[] = [
  { path: 'assets/antistatic/Screenshot 2023-11-16 135339.png', alt: 'Two fighters on a floating platform.', caption: 'Antistatic 0.8 open alpha, November 2023.' },
  { path: 'assets/antistatic/eztrailer_4-00.00.01.149.png', alt: 'Antistatic 0.7 gameplay.', caption: 'Antistatic 0.7 combo trailer.', video: 'https://youtu.be/GtGyPGYhTdE' },
  { path: 'assets/antistatic/boxart.png', alt: 'Antistatic cover art with the game logo over an arena.' },
  { path: 'assets/antistatic/wheeeemodels.png', alt: 'Graphics engine test with detailed public domain models of a camera and a rolling coffee cart.' },
];

export const characterArtwork: ProjectImage[] = ['Silicon', 'Carbon', 'Iron', 'Xenon', 'Helium', 'Rhodium'].map(name => ({
  path: `assets/antistatic/characters/${name.toLowerCase()}.png`, alt: `${name} character artwork`, caption: name,
}));

export const zazzleGallery: ProjectImage[] = [
  {
    path: 'assets/zazzle/Screenshot 2023-11-13 121328.png',
    alt: 'Zazzle’s holiday lookbook with a product hotspot showing the price and creator of a wrapping paper set.',
    caption: 'I worked on image presentation, interactive hotspots, and the content management system behind pages like this holiday lookbook.',
  },
  {
    path: 'assets/zazzle/Screenshot 2023-11-13 121946.png',
    alt: 'Four illustrated community guidelines arranged across the page under the heading “How to Be Z”.',
    caption: 'Zazzle’s community guidelines use the rich content and image features I worked on.',
  },
  {
    path: 'assets/zazzle/Screenshot 2023-11-13 121406.png',
    alt: 'A row of featured creators with circular profile photos overlaid on their designs.',
    caption: 'I built the configurable profile photo feature used in this creator spotlight.',
  },
  {
    path: 'assets/zazzle/Screenshot 2023-05-16 at 20.26.22.png',
    alt: 'A table editor with row and column controls, an appearance selector, and an input for the highlighted cell.',
    caption: 'I designed and implemented this internal table editor in React.',
  },
  {
    path: 'assets/zazzle/Screenshot 2023-11-13 121545.png',
    alt: 'A comparison of five styles of Christmas cards, each with a product image and specifications.',
    caption: 'A comparison table built with my editor and rendered in React.',
  },
];

export const antistaticSteam = 'https://store.steampowered.com/app/944500/Antistatic';
export const blackjackDemo = 'https://bluehexagons.itch.io/end-of-blackjack';
const goClickUrl = 'https://clicker.bluehexagons.com/';

export const projects = {
  antistatic: {
    id: 'antistatic', name: 'Antistatic', category: 'Platform fighter · v0.10',
    page: pages.antistatic.path,
    work: 'I built Antistatic and its engine in C and TypeScript. For 0.10 I rebuilt the lighting and materials for every stage. Training drills use the match simulation to check each hit, block, and landing.',
    intro: 'Six fighters battle for the last safe ground in a crumbling digital world. Play locally or try the online alpha.',
    pitch: 'Fight for the last safe ground in a crumbling digital world.',
    description: 'A platform fighter for Windows and Linux. Version 0.10 adds guided training, Stamina matches, and the Reactor stage.',
    credit: { label: 'Solo project', detail: 'Game design, programming, custom engine, 3D art, animation, music, and sound by Loren Crain.' },
    images: [antistaticClash, antistaticPlatforms],
    links: [
      { href: antistaticSteam, label: 'Steam' },
      { href: 'https://bluehexagons.itch.io/antistatic', label: 'itch.io' },
      { href: 'https://bluehexagons.itch.io/antistatic/devlog/1886999/antistatic-010-launch', label: 'Launch post' },
    ],
  },
  blackjack: {
    id: 'end-of-blackjack', name: 'End of Blackjack', category: 'First-person blackjack',
    page: pages.blackjack.path,
    work: 'I designed the game and built the first-person table, cards, and controls in Godot.',
    intro: 'Sit down at a mechanical blackjack table after the end of the world. The lights are still on, and the machine is ready to deal.',
    pitch: 'The world ended. The blackjack machine still works.',
    description: 'A first-person blackjack game set in a post-apocalyptic world, built in Godot.',
    credit: { label: 'Solo development · Guest music', detail: 'Game design and development by Loren Crain.', contributors: [{ label: 'Music by kikiala', href: 'https://kikiala.bandcamp.com/' }] },
    images: [
      { path: 'assets/bluehexagons/end_of_blackjack.jpg', alt: 'A blackjack table with illuminated cards and a mechanical control panel.' },
      { path: 'assets/bluehexagons/early_prototype_card_game.png', alt: 'An early prototype of End of Blackjack.' },
    ],
    links: [
      { href: blackjackDemo, label: 'Try the demo on itch.io' },
      { href: 'https://store.steampowered.com/app/3884650/End_of_Blackjack/', label: 'Steam' },
    ],
  },
  foodguide: {
    id: 'foodguide', name: "Don’t Starve Food Guide", category: 'Game companion',
    page: pages.foodguide.path,
    work: 'I wrote the crock pot simulator and the inventory search in JavaScript. I also packaged the guide for offline use with Electron.',
    intro: 'Pick four ingredients to see what the crock pot will make, or start with your inventory and find recipes you can cook.',
    pitch: 'Find recipes you can cook with what’s in your inventory.',
    description: 'An unofficial guide to the Don’t Starve games. Simulate a crock pot meal or find recipes you can make with the ingredients you have.',
    credit: { label: 'Primarily solo · Community contributions', detail: 'Created, maintained, and almost entirely developed by Loren Crain, with community contributions. An unofficial companion to Klei Entertainment’s Don’t Starve games.' },
    images: [
      { path: 'assets/project-screenshots/food-guide-simulator.webp', alt: 'Four selected ingredients and the Meatballs result in the crock pot simulator.' },
      { path: 'assets/project-screenshots/food-guide-recipes.webp', alt: 'The recipe list with health, hunger, cooking time, and ingredient requirements.' },
      { path: 'assets/project-screenshots/food-guide-statistics.webp', alt: 'The Statistics Analyzer comparing the health and hunger gained from ingredient combinations.' },
    ],
    links: [
      { href: 'https://foodguide.bluehexagons.com', label: 'Open the guide' },
      { href: 'https://github.com/bluehexagons/foodguide-app/releases', label: 'Windows & Linux downloads' },
      { href: 'https://github.com/bluehexagons/foodguide', label: 'Source' },
      { href: 'https://github.com/bluehexagons/foodguide-app', label: 'Desktop source' },
    ],
  },
  vectorPose: {
    id: 'vector-pose', name: 'Vector Pose', category: 'Creative tool',
    page: pages.vectorPose.path,
    work: 'I built an editor for rigging vector artwork in React and Electron. The same example characters work in the browser and Windows editions.',
    intro: 'Build a character from vector shapes, connect its joints, and move them to see how the whole figure responds.',
    pitch: 'Rig and pose vector characters right in your browser.',
    description: 'A vector-based skeletal rigging and posing editor for desktop and browser.',
    credit: { label: 'Solo project', detail: 'Vector posing tool developed by Loren Crain for game and animation work.' },
    images: [{ path: 'assets/project-screenshots/vector-pose.webp', alt: 'Vector Pose showing the Robot puppet example, its rig controls, and node list.' }],
    links: [
      { href: 'https://bluehexagons.github.io/vector-pose/', label: 'Open in browser' },
      { href: 'https://github.com/bluehexagons/vector-pose/releases', label: 'Windows downloads' },
      { href: 'https://github.com/bluehexagons/vector-pose', label: 'Source' },
    ],
  },
  basaltwater: {
    id: 'basaltwater', name: 'Basaltwater', category: 'Infrastructure · Linux',
    page: pages.basaltwater.path,
    work: 'I built a toolkit for setting up Debian machines and Proxmox guests. I use it to stage, check, and deploy this site.',
    pitch: 'The Linux toolkit I built to manage my servers and deploy this site.',
    description: 'A toolkit for configuring Debian machines and Proxmox guests, deploying web services, and managing development environments.',
    credit: { label: 'Solo project', detail: 'Loren Crain designed and maintains Basaltwater and uses it to run this site, internal services, and workstations.' },
    links: [
      { href: 'https://github.com/bluehexagons/basaltwater', label: 'Source' },
    ],
  },
  clicker: {
    id: 'clicker', name: 'Minimal Clicker', category: 'Web experiment · Ruby on Rails',
    description: 'An archived Ruby on Rails clicker with user accounts, superseded by Go Click.',
    credit: { label: 'Solo project', detail: 'Web application developed by Loren Crain as a Ruby on Rails learning project.' },
    images: [{ path: 'assets/bluehexagons/minimal_clicker.png', alt: 'The Minimal Clicker web application.' }],
    links: [
      { href: 'https://github.com/bluehexagons/rails_test', label: 'Source' },
      { href: goClickUrl, label: 'Play Go Click' },
    ],
  },
  airDash: {
    id: 'air-dash-online', name: 'Air Dash Online', category: 'Collaborative prototype · 2013',
    description: 'A platform fighter prototype by JV5 Games, shown at Evo 2013.',
    credit: { label: 'Team project · Sole programmer', detail: 'Loren Crain: all programming, including custom Unity physics, collision, controller support, and animation systems, with input on game mechanics and design. Other JV5 Games team members handled art and design.' },
    images: [
      { path: 'assets/ado/1157428_391081464351375_1074064025_n.png', alt: 'Tesla attacking Chai in the Air Dash Online prototype.' },
      { path: 'assets/ado/1093871_374154056044116_1718466907_o.png', alt: 'A development screenshot taken after the Evo demo.' },
    ],
    links: [{ href: 'portfolio.html#air-dash-online', label: 'Work samples' }],
  },
} satisfies Record<string, Project>;

export const airDashGallery: ProjectImage[] = [
  { ...projects.airDash.images[0], caption: 'Tesla uses a side special against Chai.' },
  {
    path: 'assets/ado/dd0e10cb88d38afeaf6303d24b11521f_large.gif',
    alt: 'Tesla strings attacks together against Chai and finishes with a knee strike.',
    caption: 'Tesla punishes Chai’s stun cancel air dash with an air dash knee for the KO.',
  },
  projects.airDash.images[1],
];

export type RepositoryProject = {
  page?: string;
  id?: string;
  name: string;
  repository: string;
  owner?: string;
  description: string;
  links?: Project['links'];
  demo?: string;
  demoLabel?: string;
  screenshot?: ProjectImage;
};

export function githubRepositoryUrl({ owner = 'bluehexagons', repository }: Pick<RepositoryProject, 'owner' | 'repository'>): string {
  return `https://github.com/${owner}/${repository}`;
}

const showcaseScreenshots = {
  waveplayer: { path: 'assets/project-screenshots/waveplayer.webp', alt: 'Waveplayer showing the waveform and playback controls for Creepy Piano No. 2.' },
  traceSandbox: { path: 'assets/project-screenshots/trace-sandbox.webp', alt: 'Trace Sandbox showing the Lorenz attractor plot and controls for the simulation.' },
  shoalCatalog: { path: 'assets/project-screenshots/shoal-catalog.webp', alt: 'Shoal Catalog showing a sample collection and its items.' },
  antistaticAnimator: { path: 'assets/project-screenshots/antistatic-animator.webp', alt: 'Antistatic Animator showing the practice fighter, the keyframe timeline, and the animation inspector.' },
};

export const workSamples: ProjectImage[] = [
  { ...projects.blackjack.images[0], caption: 'End of Blackjack. I designed and built this first-person blackjack game in Godot.' },
  { ...showcaseScreenshots.antistaticAnimator, caption: 'Antistatic Animator. I built an editor for character animation, keyframes, and hitboxes.' },
  { ...projects.vectorPose.images[0], caption: 'Vector Pose. I built this editor for rigging and posing vector characters.' },
  { ...showcaseScreenshots.traceSandbox, caption: 'Trace Sandbox. I built this browser editor and REPL for Trace, with runnable lessons and simulations.' },
  { ...showcaseScreenshots.waveplayer, caption: 'Waveplayer. I built this browser audio player with waveform analysis and seeking.' },
  { ...showcaseScreenshots.shoalCatalog, caption: 'Shoal Catalog. I built this catalog for tracking collections, storage, and transactions.' },
  { ...projects.foodguide.images[0], caption: 'Don’t Starve Food Guide. I built the crock pot simulator and maintain the community-contributed food reference.' },
  { path: 'assets/zazzle/Screenshot 2023-11-13 121545.png', alt: 'A table created with Zazzle’s internal editing tool.', caption: 'Zazzle. I designed and implemented the internal table editor that produced this example.' },
  { path: 'assets/bluehexagons/redacted_admin_ui.png', alt: 'A redacted screenshot of an administration interface.', caption: 'Part of an administration interface I built for a client.' },
  { path: 'assets/bluehexagons/set_2_5_butterfly.jpg', alt: 'A close-up photograph of a butterfly.', caption: 'A macro photograph I took of a butterfly.' },
];

export const repositoryGroups: { id: string; title: string; projects: RepositoryProject[] }[] = [
  {
    id: 'browser-games', title: 'Browser games',
    projects: [
      {
        name: 'Go Click', repository: 'goclick',
        description: 'A browser clicker with streaks, achievements, and an optional Go server for accounts and synced saves.',
        demo: goClickUrl, demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/goclick.webp', alt: 'Go Click’s gold button, local click count, and streak indicators.' },
      },
      {
        name: 'Snake 3D', repository: 'snakeproject',
        description: 'A Godot survival game about growing a snake while dodging falling rocks.',
        demo: 'https://bluehexagons.github.io/snakeproject/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/snake3d.webp', alt: 'An overhead view of the Snake 3D arena with glowing food, falling rocks, and red boundary walls.' },
      },
      {
        name: 'A Simple Snake Game', repository: 'snake2d',
        description: 'A 2D Snake game in Godot with classic, pitfall, and obstacle modes.',
        demo: 'https://bluehexagons.github.io/snake2d/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/snake2d.webp', alt: 'A Simple Snake Game in obstacle mode, with the green snake, red food, and walls on the board.' },
      },
      {
        name: 'Three in a Row', repository: 'three-in-a-row',
        description: 'Tic-tac-toe in Godot with two-player play, three CPU difficulties, and saved scores.',
        demo: 'https://bluehexagons.github.io/three-in-a-row/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/three-in-a-row.webp', alt: 'A tic-tac-toe round beside the scoreboard and CPU settings.' },
      },
      {
        name: 'ArenaSH', repository: 'arenash',
        description: 'A 2015 arena game prototype with a Bash-style shell and virtual filesystem.',
        demo: 'https://bluehexagons.github.io/arenash/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/arenash.webp', alt: 'Red enemies surrounding the player’s ship with the in-game shell open.' },
      },
      {
        name: 'Corvus', repository: 'jsshooter',
        description: 'A wireframe side-scrolling shooter based on a 2010 browser experiment.',
        demo: 'https://bluehexagons.github.io/jsshooter/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/corvus.webp', alt: 'A blue wireframe ship facing a formation of red ships in the first wave.' },
      },
      {
        name: 'Hex Strategy', repository: 'hexstrategy',
        description: 'A Canvas 2D simulation of energy diffusion, autonomous particles, and evolving forms.',
        demo: 'https://bluehexagons.github.io/hexstrategy/',
        screenshot: { path: 'assets/project-screenshots/hexstrategy.webp', alt: 'Hex Strategy’s simulation grid with colored cells, a minimap, and a control panel.' },
      },
      {
        name: 'Nuzlike', repository: 'nuzlike',
        description: 'A Canvas 2D engine demo with a randomly generated map and layered sprites.',
        demo: 'https://bluehexagons.github.io/nuzlike/',
        screenshot: { path: 'assets/project-screenshots/nuzlike.webp', alt: 'A player character and creatures in Nuzlike’s pixel-art forest.' },
      },
      {
        name: 'Survival Shooter 2011', repository: 'survivalshooter2011',
        description: 'A preserved build of an early browser survival shooter.',
        demo: 'https://bluehexagons.github.io/survivalshooter2011/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/survivalshooter2011.webp', alt: 'A green player character in the dark arena with the weapon bar visible.' },
      },
      {
        name: 'You Only Get 1s', repository: 'yog1',
        description: 'A browser game originally made for Ludum Dare 28.',
        demo: 'https://bluehexagons.github.io/yog1/', demoLabel: 'Play in browser',
        screenshot: { path: 'assets/project-screenshots/yog1.webp', alt: 'The tutorial shows an equation and asks the player to change one number to 1.' },
      },
    ],
  },
  {
    id: 'creative-tools', title: 'Creative tools',
    projects: [
      {
        id: projects.vectorPose.id, name: projects.vectorPose.name, repository: 'vector-pose',
        description: projects.vectorPose.description,
        page: projects.vectorPose.page, links: projects.vectorPose.links,
        screenshot: projects.vectorPose.images[0],
      },
      {
        name: 'LibreTabs', repository: 'libretabs',
        description: 'A guitar practice prototype with synchronized tablature, sheet music, and repeat controls.',
        demo: 'https://bluehexagons.github.io/libretabs/play/',
        screenshot: { path: 'assets/project-screenshots/libretabs.webp', alt: 'LibreTabs showing Ode to Joy as sheet music above the matching guitar tablature.' },
      },
      {
        name: 'Easing Lab', repository: 'easing-sandbox',
        description: 'A browser tool for plotting and composing easing curves.',
        demo: 'https://bluehexagons.github.io/easing-sandbox/',
        screenshot: { path: 'assets/project-screenshots/easing-lab.webp', alt: 'Easing Lab’s preset motion previews and the Cubic In Out curve graph.' },
      },
      {
        name: 'Generator', repository: 'generator',
        description: 'A deterministic plasma image generator in JavaScript.',
        demo: 'https://bluehexagons.github.io/generator/',
        screenshot: { path: 'assets/project-screenshots/plasma-generator.webp', alt: 'A red, pink, and yellow gradient in the Plasma Generator with the controls and scene presets visible.' },
      },
      {
        name: 'Pixel Generator', repository: 'pixelgenerator',
        description: 'A browser pattern generator from 2010.',
        demo: 'https://bluehexagons.github.io/pixelgenerator/',
        screenshot: { path: 'assets/project-screenshots/pixelgenerator.webp', alt: 'A blue and pink gradient on the generator canvas with the preset menu open.' },
      },
      {
        name: 'Waveplayer', repository: 'waveplayer',
        description: 'A browser audio player with waveform seeking and support for local files.',
        demo: 'https://bluehexagons.github.io/waveplayer/',
        screenshot: showcaseScreenshots.waveplayer,
      },
      {
        name: 'Trace Sandbox', repository: 'trace-sandbox',
        description: 'A browser editor and REPL for Trace with examples and lessons.',
        demo: 'https://bluehexagons.github.io/trace-sandbox/',
        screenshot: showcaseScreenshots.traceSandbox,
      },
    ],
  },
  {
    id: 'applications', title: 'Applications',
    projects: [
      {
        name: 'Balanced Batches', repository: 'BalancedBatches', owner: 'soapbook',
        description: 'A browser workspace for comparing cosmetic formulas, scaling recipes by weight, and recording batches.',
        demo: 'https://soapbook.github.io/BalancedBatches/',
        screenshot: { path: 'assets/project-screenshots/balanced-batches.webp', alt: 'Balanced Batches comparing jojoba oil, squalane, and dimethicone side by side.' },
      },
      {
        name: 'Soapbook', repository: 'Soapbook', owner: 'soapbook',
        description: 'A browser notebook for comparing bar soap recipes, calculating formulas, and tracking how batches cure.',
        demo: 'https://soapbook.github.io/Soapbook/',
        screenshot: { path: 'assets/project-screenshots/soapbook.webp', alt: 'Soapbook’s recipe workbench showing an oil blend, calculated batch values, and an example curing curve.' },
      },
      {
        name: 'Tillpool', repository: 'tillpool', owner: 'Tillpool',
        description: 'Household and small-business bookkeeping and cash-flow planning in the browser, on desktop, or on a self-hosted server.',
        demo: 'https://tillpool.github.io/tillpool/',
        screenshot: { path: 'assets/project-screenshots/tillpool.webp', alt: 'Tillpool’s overview showing fictional household and business balances and a reconciliation queue.' },
      },
      {
        name: 'Shoal Catalog', repository: 'shoal-catalog',
        description: 'A self-hosted collectibles catalogue with item photos, storage locations, printable labels, and transaction history.',
        demo: 'https://bluehexagons.github.io/shoal-catalog/', demoLabel: 'Offline edition',
        screenshot: showcaseScreenshots.shoalCatalog,
      },
      {
        name: 'PC & Server Register', repository: 'pc-server-register',
        description: 'A static dashboard for planning hardware purchases and tracking inventory and budgets.',
        demo: 'https://bluehexagons.github.io/pc-server-register/', demoLabel: 'Open dashboard',
        screenshot: { path: 'assets/project-screenshots/pc-server-register.webp', alt: 'The public PC & Server Register preview showing the planning dashboard and register navigation.' },
      },
      {
        name: 'Don’t Starve Food Guide Desktop', repository: 'foodguide-app',
        description: 'An offline Electron app that bundles the recipe calculator and food reference.',
      },
      {
        name: 'Pokémon Training Planner', repository: 'effort_values',
        description: 'A Pokémon battle-yield search and training tracker for Generations I–IX.',
        demo: 'https://bluehexagons.github.io/effort_values/',
        screenshot: { path: 'assets/project-screenshots/training-planner.webp', alt: 'The Training Planner showing Pikachu’s Speed yield in the Generation IV search results.' },
      },
      {
        name: 'Python Tournament Database', repository: 'python_tdb',
        description: 'A 2012 Python prototype for storing tournament brackets, results, and Elo ratings.',
      },
      {
        name: 'bluehexagons.com', repository: 'bluehexagons',
        description: 'The source for this portfolio and GitHub profile.',
      },
    ],
  },
  {
    id: 'infrastructure', title: 'Infrastructure',
    projects: [
      {
        id: projects.basaltwater.id, name: projects.basaltwater.name, repository: 'basaltwater',
        description: projects.basaltwater.description,
        page: projects.basaltwater.page, links: projects.basaltwater.links,
      },
      {
        name: 'Basaltwater Guacamole', repository: 'basaltwater-guacamole',
        description: 'Apache Guacamole RDP and SSH runtime builds for Basaltwater on Debian.',
      },
      {
        name: 'Gomoose', repository: 'gomoose',
        description: 'A Go web server for serving local files over HTTP and HTTPS.',
      },
    ],
  },
  {
    id: 'antistatic-repositories', title: 'Antistatic repositories',
    projects: [
      {
        name: 'Antistatic Animator', repository: 'antistatic-animator',
        description: 'A browser editor for Antistatic character animations.',
        demo: 'https://bluehexagons.github.io/antistatic-animator/',
        screenshot: showcaseScreenshots.antistaticAnimator,
      },
      {
        name: 'Antistatic Lobby Server', repository: 'antistatic-server',
        description: 'The Go server for Antistatic’s online lobbies.',
      },
      {
        name: 'Antistatic Translations', repository: 'antistatic-translations',
        description: 'Language files for the game, with community translations.',
      },
      {
        name: 'Capacitor', repository: 'capacitor',
        description: 'Frame-indexed input synchronization for lockstep and rollback simulations.',
      },
      {
        name: 'Easing', repository: 'easing',
        description: 'Easing functions for JavaScript and TypeScript.',
      },
      {
        name: 'Trace', repository: 'trace',
        description: 'A functional scripting language written in TypeScript for Antistatic.',
      },
    ],
  },
  {
    id: 'experiments', title: 'Experiments',
    projects: [
      {
        name: 'terminalarg', repository: 'terminalarg',
        description: 'A browser-based mock terminal with a virtual filesystem.',
        demo: 'https://bluehexagons.github.io/terminalarg/index.htm',
      },
      {
        name: 'Next.js test site', repository: 'next_test',
        description: 'An archived experiment with Next.js.',
      },
      {
        name: 'C++ console prototype', repository: 'prototype_2_vscpp',
        description: 'A Visual Studio console project modeled on classroom exercises.',
      },
    ],
  },
];

export const projectCredits: Record<string, Credit> = {
  ...Object.fromEntries(Object.values(projects).map(project => [project.id, project.credit])),
  zazzle: { label: 'Team work · Senior UI Engineer', detail: 'Built frontend features and internal tools within Zazzle’s engineering teams. Individual work included a Slate rich-text editor and the design and implementation of an internal table editor.' },
  dexter: { label: 'Two-person engineering team', detail: 'Application development and Linux administration alongside another engineer, supporting Dexter Solutions and its clients.' },
  website: { label: 'Solo development', detail: 'Site design, frontend development, and hosting by Loren Crain. Background artwork is credited in the footer.' },
};

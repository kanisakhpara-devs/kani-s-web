// EDIT ME: [name, one line about it (can be empty), area, status, search words, page (can be empty)]
const projects = [
 ['BossBotix','FTC robotics team #33829.','Robotics','ongoing','robotics robots ftc first tech challenge competition team engineering mechanical teamwork stem','bossbotix.html'],
 ['SimBot','A CAD simulator for FTC robots.','Robotics','planning','robotics robots ftc cad simulation 3d software programming coding engineering',''],
 ['Heart-rate necklace','A small wearable that checks in with you through your phone.','Robotics','planning','robotics wearables wearable technology health safety stress heart electronics hardware engineering','necklace.html'],
 ['POV Hologram AI Companion','A persistence-of-vision hologram display with an AI companion.','Hardware','building','holograms persistence of vision displays artificial intelligence ai companions electronics circuit boards pcb hardware engineering',''],
 ['The Rock','A screen-free voice device for kids aged 5 to 12.','Hardware','building','hardware electronics engineering voice kids children parents phones screen free childhood safety','the-rock.html'],
 ['Local emotive voice app','Generates expressive speech on your own computer.','Software','building','voice speech synthesis artificial intelligence ai audio software apps programming coding',''],
 ['Opia','A free Windows app for photos, pictures, video, music and PDFs.','Software','done','software apps programming coding photo editing photography video editing music production audio graphic product design pdfs android','opia.html'],
 ['Dollop','A paint mixing app.','Software','planning','paint mixing colour color theory art software apps programming coding',''],
 ['The Walk to Paris','A novel.','Writing','building','novels novel writing fiction books literature paris',''],
 ['AP Computer Science Principles','','School','building','computer science programming coding school',''],
];

// EDIT ME: topics you have something on
const mine = `Robotics|Engineering|Artificial intelligence|FIRST Tech Challenge|Wearable technology|Holograms|Persistence of vision|Speech synthesis|Colour theory|Paint mixing|Novels|Paris|Computer science|CAD|Circuit boards|Photo editing|Video editing|PDFs|Screen-free childhood|Photography|Music production|Graphic design|Product design|Software|Electronics|Fiction|Hardware|Programming|Mechanical engineering|Teamwork|Heart`.split('|');
// EDIT ME: topics that say "Nothing on this, yet."
const maybe = `Physics|Chemistry|Mathematics|Astronomy|Computer vision|Drones|Rocketry|3D printing|Machine learning|Game design|Filmmaking|Architecture|Aerospace|Quantum computing|Cybersecurity|Brain-computer interfaces|Exoskeletons|Bionic eyes|Electric cars|Solar power|Batteries|Nuclear fusion|Space elevators|Mars colonies|Satellites|Entrepreneurship|Economics|Psychology|Philosophy|Animation|Typography|Industrial design|Open source|Operating systems|Compilers|Cryptography|Swarm behaviour|Soft actuators|Humanoid locomotion|Self-driving cars|Chess engines|Poetry|Screenwriting|Public speaking|Sustainable materials|Biotechnology|Genetics|Smart homes|Synthesizers|Furniture design|Mechanical keyboards|Mechanical watches|Augmented reality|Robotic hands|Optics|Prosthetics|Olfaction|Implants|Oceanography|Neuroscience|Materials science|Game theory|Linguistics|Urban planning|Climate science|Marine biology|Medical devices|World history|Sound design|Geology|Robot ethics|Agriculture technology|Statistics`.split('|');
// EDIT ME: everything else says "Absolutely nothing came up."
const nope = `Theoretical post-mortem hydrotherapy|Medieval bread law|Competitive moss identification|Submarine beekeeping|Victorian doorknob etiquette|Llama dentistry|The ethics of borrowing pens|Antarctic lawn care|Forensic origami|Left-handed cartography|Yodelling acoustics in lift shafts|Pre-Columbian parking|Cheese aging in microgravity|Extreme ironing injuries|Professional queueing|Soup temperature diplomacy|Pigeon genealogy|Accordion repair at sea|Turnip futures|Ghost tenancy rights|Snail racing regulations|Baroque plumbing|Tax law|Actuarial science|Taxidermy|Falconry|Interpretive dance|Opera costume storage|Golf|Rugby|Horse breeding|Perfume chemistry of wet dogs|Carpet archaeology|Funeral catering|Municipal bench placement|Umbrella aerodynamics|Speculative potato linguistics|Sock pair theory|Bagpipe maintenance|Synchronised gardening|Emotional support cacti|Lighthouse interior design|Duck migration insurance|Fax machine revival|Roman underfloor heating|Mongolian throat singing|Icelandic sheep sorting|Norwegian butter crisis|The Great Emu War|Dancing plague of 1518|Tulip mania|Cadaver synod|Phrenology|Alchemy|Astrology|Cryptozoology|Reverse exorcism|Advanced napping|Applied procrastination|Cloud ownership disputes|Underwater basket weaving|Competitive duck herding|Bog snorkelling|Worm charming|Ferret legging|Stamp collecting|Trainspotting|Birdwatching|Knitting|Quilting|Calligraphy for horses|Clown logistics|Invisible ink forensics|Quantum sandwich making|Time-share pyramids|Interstellar customs forms|Lunar real estate|Martian etiquette|Dinosaur orthodontics|Mammoth grooming|Neolithic interior design|Bronze Age customer service|Stapler metallurgy|Paperclip folklore|Vending machine sociology|Elevator small talk|Existential plumbing|Post-modern lettuce|Haunted spreadsheets|Weaponised politeness|Recreational bureaucracy|Glacier whispering|Decorative gourds|Heraldic vegetables|Jousting safety|Moat maintenance|Trebuchet parking|Marine upholstery|Nocturnal sundials`.split('|');

// blog posts join the search once web.js has loaded them, in the same shape as projects
let posts = [];

const words = s => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [];
// every word you type must start some word in the text
const hits = (query, text) => { const t = words(text); return words(query).every(w => t.some(x => x.startsWith(w))); };
function search(query) {
 if (!words(query).length) return null;
 const found = [...projects, ...posts].filter(p => hits(query, p.slice(0, 5).join(' ')));
 return {found, yet: !found.length && maybe.some(t => hits(query, t))};
}

// self-check: every list gives the message it promises, and the split stays even
mine.forEach(t => console.assert(search(t).found.length, 'no project for topic: ' + t));
maybe.forEach(t => console.assert(search(t).yet, 'should be "yet": ' + t));
nope.forEach(t => console.assert(!search(t).found.length && !search(t).yet, 'should be nothing: ' + t));
console.assert(Math.abs(mine.length + maybe.length - nope.length) <= 6, 'uneven split: ' + [mine.length, maybe.length, nope.length]);

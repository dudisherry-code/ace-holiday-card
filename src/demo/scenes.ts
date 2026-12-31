/*
  Walkthrough script. Scene 0 is the main journey, start to finish, in
  chapters. The others are alternative paths and follow-ups, each starting
  from a fresh session (plus any setup it needs), so they never contradict
  each other. Each step is one meaningful interaction, done in the real UI.
*/
import type { Driver } from './driver';

export type Step = { title: string; note: string; run: (d: Driver) => Promise<unknown>; dwell?: number; chapter?: string };
export type Scene = { id: string; title: string; setup?: (d: Driver) => Promise<unknown>; steps: Step[] };

const home = (d: Driver) => d.until(() => document.querySelector('.composer textarea'));
const chatSay = async (d: Driver, text: string) => { await d.type('.chat-composer input', text); await d.click({ sel: '.chat-send' }); };
const part = (d: Driver, name: string) => d.click({ sel: '.ws-layers button', text: name }, 300);
const cardReady = (d: Driver) => d.until({ sel: '.result-ctl button', text: 'Edit' }, 30000);
const versions = (n: number) => () => document.querySelectorAll('.result-past').length >= n && !document.querySelector('.thinking');
const askText = () => document.querySelector('.askace')?.textContent ?? '';
const aceTab = (d: Driver) => d.click({ sel: '[role=tab]', text: /Holiday card|^Ace/ }, 600);

/* The photo path, shared as setup by the scenes that start from a first card. */
const PHOTO_STEPS: Step[] = [
  { title: 'Her first time in Ace', note: 'A personal greeting over a day-to-night scene. Only the Ace tab is open.', dwell: 3200,
    run: (d) => home(d) },
  { title: 'A start she can take or leave', note: 'Ace offers a starting phrase. It never looks as if she wrote it.',
    run: (d) => d.click('Use this start') },
  { title: 'Ace notices the card needs photos', note: 'She taps the suggestion “with our family photos”. The hint to add them appears; it never blocks sending.',
    run: async (d) => { await d.click({ sel: '.suggestions .pill', text: /with our family photos/ }); await d.until({ sel: '.composer button', text: 'Choose a folder' }); } },
  { title: 'She shares a folder', note: 'Simulated file picker with her 13 family photos. Nothing leaves the prototype.',
    run: async (d) => { await d.click({ sel: '.composer button', text: 'Choose a folder' }); await d.click({ sel: '[role=option]', text: /family_photos/ }, 500); } },
  { title: 'First, she chooses the photos', note: 'All 13, nothing preselected. A badge marks the ones Ace recommends; she can pick one or several, or use the recommended ones.', dwell: 4200,
    run: async (d) => { await d.click(/^Choose$/, 500); await d.click({ sel: '.composer .send' }); await d.until({ sel: '.lead-tile' }, 30000); } },
  { title: 'Three directions for her photo', note: 'Three very different starts for the photo she chose. More styles, inspiration and “Choose for me” wait in one quiet row. Nothing is preselected.', dwell: 4200,
    run: async (d) => { await d.click({ sel: '.lead-tile', text: /Lying on the grass/ }, 600); await d.click({ sel: '.lead-actions button', text: /^Use 1 photo$/ }); await d.until({ sel: '.vopts .vopt' }, 30000); } },
  { title: 'A first card from a recommendation', note: 'A watercolor portrait from the photo she chose, with her original kept. A general greeting and no names, because Ace knows only what she has shared.', dwell: 3200,
    run: async (d) => { await d.click({ sel: '.vopts .vopt' }); await cardReady(d); } },
];


const runAll = async (d: Driver, steps: Step[]) => { for (const s of steps) await s.run(d); };


/*
  The main journey (Sherry, Dec 31): one continuous story in nine chapters, about
  two and a half minutes. The same photo, card and conversation carry through
  every tab. Longer pauses only for the first card, the animated card and the video.
*/
const ask = (d: Driver, sel: string, text: RegExp | string) => d.click({ sel: `.askace ${sel}`, text });
const back = async (d: Driver) => { if ([...document.querySelectorAll('.askace button')].some((b) => /Back to/.test(b.textContent?.trim() ?? ''))) await d.click({ sel: '.askace button', text: /Back to/ }, 600); else if (document.querySelector('.askace') || !document.querySelector('.chat-composer')) await aceTab(d); };
const MAIN: Step[] = [
  { ...PHOTO_STEPS[0], chapter: '1 · Guided start', dwell: 2200 },
  { ...PHOTO_STEPS[1], dwell: 1200 },
  { ...PHOTO_STEPS[2], note: 'She taps “with our family photos”. Ace notices the card needs photos while she writes, and never blocks sending.', dwell: 1400 },
  { ...PHOTO_STEPS[3], dwell: 1000 },
  { title: 'She picks the photo, with Ace’s help', note: 'All 13 photos, nothing preselected. Badges mark Ace’s picks, with a reason she can check in each one. She picks “Travelling with backpacks”: all four close together, faces clear.', dwell: 2000,
    run: async (d) => { await d.click(/^Choose$/, 500); await d.click({ sel: '.composer .send' }); await d.until({ sel: '.lead-tile' }, 30000); await d.click({ sel: '.lead-tile', text: /Travelling with backpacks/ }, 600); await d.click({ sel: '.lead-actions button', text: /^Use 1 photo$/ }); await d.until({ sel: '.vopts .vopt' }, 30000); } },
  { chapter: '2 · Her earlier work', title: 'She started a card in Canva', note: 'One tap: “I started one in Canva”. Ace doesn’t pretend to know where it is; it suggests opening it in a tab, where Ask Ace can read it.', dwell: 1400,
    run: async (d) => { await d.click({ sel: '.picks-more .chip-btn', text: /started one in Canva/ }); await d.until({ sel: '.msg-ace button', text: 'Open my card in a new tab' }); await d.click({ sel: '.msg-ace button', text: 'Open my card in a new tab' }, 600); await d.until({ sel: '.askace' }); } },
  { title: 'Only her words, with permission', note: 'Ace reads the Canva page once, after she allows it. She keeps the new photo and brings over only the message she wrote there. Her Canva card stays as it was. (Simplified, simulated Canva page.)', dwell: 2200,
    run: async (d) => { await ask(d, 'button', 'Build on this card in Ace'); await d.click('Allow once', 600); await d.until('Use these', 30000); await d.scrollTo('.reuse'); } },
  { title: 'Her photo, her words, a fresh design', note: 'She picks Watercolor foliage: her photo in a painted round frame, with the message she wrote in Canva. Photo, greeting and signature are separate layers. (Pre-made frame artwork.)', dwell: 5000,
    run: async (d) => { await d.click('Use these'); await d.until(() => !document.querySelector('.thinking') && [...document.querySelectorAll('.vopts .vopt')].some((v) => /Merry Christmas/.test(v.textContent ?? '') || !!v.closest('.msg-ace')?.previousElementSibling), 30000); await d.sleep(500); await d.click({ sel: '.vopts .vopt', text: /Watercolor foliage/, index: -1 }); await cardReady(d); } },
  { chapter: '3 · Inspiration', title: 'Inspiration on Pinterest', note: 'She taps “Find inspiration online” and picks Pinterest. Ace types a search from her card, and Ask Ace sits beside the page with the same conversation.', dwell: 1600,
    run: async (d) => { await d.click({ sel: '.suggest-pills .pill', text: /Find inspiration online/ }); await d.click({ sel: '.q-opt', text: 'Pinterest' }, 500); await d.until({ sel: '.ins-tile .ins-ace' }, 30000); } },
  { title: 'A vintage watercolor Santa', note: 'She selects one illustration and taps “Use this as inspiration”. No downloading or uploading, and her photos never go to Pinterest.', dwell: 1600,
    run: async (d) => { await d.scrollTo('[data-ref="santa"]'); await d.click({ sel: '[data-ref="santa"] .ins-ace' }, 700); await ask(d, '.askace-suggest button', 'Use this as inspiration'); } },
  { title: 'Santa joins her card', note: 'Back in the conversation: the same photo and greeting in the matching painted frame, now with Santa beside the circle. The earlier version stays above. (Frame and illustration supplied for the prototype.)', dwell: 3600,
    run: async (d) => { await d.until(() => !!document.querySelector('.refs-att') && [...document.querySelectorAll('.msg-ace')].some((m) => m.textContent?.includes('Inspired by')), 30000); await back(d); await d.until(versions(1), 30000); await d.sleep(800); await d.scrollTo('.result-ctl'); } },
  { chapter: '4 · Small changes', title: 'A bigger greeting', note: 'On the canvas she selects the greeting; suggestions are now only about it. “Make it bigger” changes just the greeting.', dwell: 1600,
    run: async (d) => { await d.click({ sel: '.result-ctl button', text: 'Edit', index: -1 }, 700); await part(d, 'Greeting'); await d.click({ sel: '.suggest-pills .pill', text: 'Make it bigger' }, 900); } },
  { title: 'The photo, nudged in its frame', note: 'She selects the photo and taps “Move us a little to the left”. Only the photo moves, inside the same circle.', dwell: 1600,
    run: async (d) => { await part(d, 'Photo'); await d.click({ sel: '.suggest-pills .pill', text: /Move us a little to the left/ }, 900); } },
  { title: 'Signed in her words', note: 'She types her own signature. Ace never signs for her.', dwell: 2200,
    run: async (d) => { await part(d, 'Signature'); await chatSay(d, 'Sign it “With love, the Adlers”'); await d.until(() => /the Adlers/.test(document.querySelector('.ws .frame-signature, .ws .card-signature')?.textContent ?? ''), 30000); await d.sleep(500); await d.click({ sel: 'button[aria-label="Close canvas"]' }, 600); } },
  { chapter: '5 · Personal cards on WhatsApp', title: 'Share on WhatsApp', note: 'Share, then WhatsApp. In the chat she taps “Warm and short” for the message.', dwell: 1600,
    run: async (d) => { await d.click({ sel: '.result-share button', text: 'Share', index: -1 }); await d.click({ sel: '.q-opt.channel-row', text: /^WhatsApp/ }, 600); await d.until({ sel: '.share-draft' }, 30000); await d.click({ sel: '.share-draft .msg-assist .pill', text: 'Warm and short' }, 500); } },
  { title: 'Each card with their name', note: 'She ticks “Add their name to the card” and “A personal note for each”. The preview shows [Name]: Ace fills in only the names of the people she picks, nothing it doesn’t know.', dwell: 2600,
    run: async (d) => { await d.click({ sel: '.people-touch label', text: /Add their name to the card/ }, 500); await d.click({ sel: '.people-touch label', text: /A personal note for each/ }, 500); await d.scrollTo('.share-draft-foot'); } },
  { title: 'She picks who, in WhatsApp', note: 'WhatsApp Web opens its own “Send to” with the card. She ticks Daniel, Maya and Noa; Ask Ace shows Daniel’s card with his name. (Simplified, simulated WhatsApp page.)', dwell: 2600,
    run: async (d) => { await d.click({ sel: '.share-draft-foot button', text: /Choose people in WhatsApp/ }, 600); await d.until({ sel: '.wa-dlg' }, 30000); for (const n of ['Daniel Adler', 'Maya Adler', 'Noa Adler']) await d.click({ sel: '.wa-dlg-row', text: new RegExp(n) }, 300); } },
  { title: 'Sent, each with their own name', note: 'She clicks WhatsApp’s Send. Each chat gets the same design with their own name and note. (Simulated sending.)', dwell: 3200,
    run: async (d) => { await d.click({ sel: '.wa-dlg-send' }, 500); await d.until({ sel: '.wa-bubble' }, 30000); await d.until({ sel: '.askace button', text: /Back to your card/ }, 30000); } },
  { chapter: '6 · What comes next', title: 'Back in the conversation', note: 'One button back to Ace. The conversation continues with ideas that reuse her photos; she taps “Create a year-in-review video”.', dwell: 2000,
    run: async (d) => { await back(d); const all = [...document.querySelectorAll<HTMLButtonElement>('.row-actions button')].find((b) => /That’s everyone/.test(b.textContent ?? '')); if (all) await d.click({ sel: '.row-actions button', text: 'That’s everyone' }); await d.until({ sel: '.discover-tile' }, 30000); await d.scrollTo('.discover-moment'); } },
  { chapter: '7 · Year in review', title: 'Her year, in a short video', note: 'Rendered in the browser from the same photos she shared, opening with her greeting. Downloadable as a real video.', dwell: 5000,
    run: async (d) => { await d.click({ sel: '.discover-tile', text: /year-in-review video/, index: -1 }); await d.until({ sel: '.video-wrap canvas' }, 30000); await d.scrollTo('.video-wrap'); } },
  { title: 'Shared on Facebook', note: 'Share, then “Post on Facebook”. She is already signed in, so there’s no setup. Ace opens the post with the video and her words; she checks who can see it and clicks Post. (Simplified, simulated Facebook page.)', dwell: 2400,
    run: async (d) => { await d.click({ sel: '.bonus button', text: 'Share', index: -1 }, 500); await d.click({ sel: '.video-share button', text: /Post on Facebook/ }, 600); await d.until({ sel: '.fb-modal' }, 30000); await d.sleep(1200); await d.click({ sel: '.fb-post-btn' }, 600); await d.until({ sel: '.fb-post' }, 30000); } },
  { chapter: '8 · A present', title: 'A present for her son', note: 'Back in Ace, she taps “Help me find gifts”. Ace asks who it’s for, the way Ace asks today. She types her own answer: “My son, he’s 6”. Ace knew nothing about her children.', dwell: 2000,
    run: async (d) => { await back(d); await d.click({ sel: '.suggest-pills .pill', text: 'Help me find gifts' }, 600); await d.until({ sel: '.presents, .bonus .question' }, 30000); await d.type('.bonus .q-opt.is-input input', 'My son, he’s 6'); await d.click({ sel: '.bonus .q-opt.is-input button', text: 'Next' }, 600); await d.until({ sel: '.present-card' }, 30000); await d.scrollTo('.present-cards'); } },
  { title: 'Shop Now, with Ace beside her', note: 'Gift ideas as Ace shows them today: a short list and product cards. She taps Shop Now on the magnetic tiles; the product opens in an Amazon tab, and Ask Ace sums up the listing. (Simplified, simulated Amazon page; product photos supplied, illustrative prices.)', dwell: 2600,
    run: async (d) => { await d.click({ sel: '[data-present="tiles"] .present-shop' }); await d.until({ sel: '.az-detail' }, 30000); } },
  { title: 'She reviews and places the order', note: 'Buy Now, then she checks the address, payment and total, and clicks “Place your order” herself. Ace never buys for her. (Simulated order.)', dwell: 2400,
    run: async (d) => { await d.click({ sel: '.az-btn', text: 'Buy Now' }, 1400); await d.click({ sel: '.az-btn', text: 'Place your order' }, 600); await d.until({ sel: '.az-placed' }, 30000); } },
  { chapter: '9 · Next time', title: 'Back on the homepage', note: 'The order is noted in the chat. A new session opens on the homepage, with everyday and seasonal suggestions she hasn’t started yet.', dwell: 3600,
    run: async (d) => { await back(d); await d.sleep(900); await d.click({ sel: '.sidebar button', text: /^New/ }, 600); await d.until({ sel: '.carry' }); await d.type('.home .composer textarea', ''); await d.until({ sel: '.composer-drop' }); } },
];


export const SCENES: Scene[] = [
  { id: 'main', title: 'Main journey · start to finish', steps: MAIN },
  {
    id: 'direct', title: 'Alt · She names the style',
    steps: [
      { ...PHOTO_STEPS[0] }, PHOTO_STEPS[1],
      { title: 'She describes the card she wants', note: 'Her first message names the style: her photos, painted in watercolor.', dwell: 3200,
        run: async (d) => { await d.type('.composer textarea', ' with our family photos, painted in watercolor', { append: true }); await d.until({ sel: '.composer button', text: 'Choose a folder' }); } },
      PHOTO_STEPS[3],
      { title: 'She still chooses the photos', note: 'Because she asked for watercolor, the badge marks only the photo Ace can paint.', dwell: 3800,
        run: async (d) => { await d.click(/^Choose$/, 500); await d.click({ sel: '.composer .send' }); await d.until({ sel: '.lead-tile' }, 30000); } },
      { title: 'Made as she described it', note: 'No directions to wade through: Ace makes it right away. Her original photo is kept. (Pre-generated image.)', dwell: 4200,
        run: async (d) => { await d.click({ sel: '.lead-tile', text: /Lying on the grass/ }, 600); await d.click({ sel: '.lead-actions button', text: /^Use 1 photo$/ }); await cardReady(d); } },
    ],
  },
  {
    id: 'edit', title: 'Alt · Edit on the canvas', setup: (d) => runAll(d, PHOTO_STEPS),
    steps: [
      { title: 'Open the canvas', note: 'Four parts: photo, greeting, signature, and background and frame. Edits show on the card, with no chat note for each one.',
        run: (d) => d.click({ sel: '.result-ctl button', text: 'Edit' }, 700) },
      { title: 'Change the greeting', note: 'Select a part, then edit it. Everything else stays as it was.',
        run: async (d) => { await part(d, 'Greeting'); await d.type('#greet-text', 'Warmest wishes', { submit: true }); } },
      { title: 'A font that suits the direction', note: 'Only a few fonts, chosen for this design, each shown in its own type.',
        run: (d) => d.click({ sel: '[aria-label="Font"] [role=radio]', index: 1 }, 600) },
      { title: 'Add a signature', note: 'Optional. Ace never signs for her.',
        run: async (d) => { await part(d, 'Signature'); await d.type('#sig-text', 'With love, Rachel', { submit: true }); } },
      { title: 'Describe a change to one part', note: 'Select the photo, and the composer targets just that part. No editing vocabulary needed.',
        run: async (d) => { await part(d, 'Photo'); await chatSay(d, 'Make it black and white'); await d.sleep(600); await d.click({ sel: 'button[aria-label="Stop editing this part"]' }, 300); } },
      { title: 'Undo and redo', note: 'Every change can be undone.',
        run: async (d) => { await d.click({ sel: 'button[aria-label^="Undo ("]' }, 900); await d.click({ sel: 'button[aria-label^="Redo ("]' }, 600); } },
      { title: 'Ask in her own words', note: 'Anything more advanced goes through the conversation, and Ace says what changed.',
        run: (d) => chatSay(d, 'say "Peace and joy"') },
      { title: 'Share, no separate approval', note: 'Share saves this version to her Library. Ace asks which app. She can still edit until something is sent.',
        run: async (d) => { await d.click({ sel: '.ws-actions button', text: /^Share$/ }); await d.until({ sel: '.q-opt.channel-row' }, 30000); } },
    ],
  },
  {
    id: 'draft', title: 'Alt · Build on an unfinished card',
    steps: [
      { title: 'She mentions a card she started', note: 'Ace doesn’t know where it is, so it doesn’t pretend to.',
        run: async (d) => { await home(d); await d.type('.composer textarea', 'Help me finish the holiday card I started'); await d.until({ sel: '.composer button', text: 'Open my card in a new tab' }); } },
      { title: 'Ace asks where she started it', note: 'It suggests opening the card in a tab, where Ask Ace can help.',
        run: async (d) => { await d.click({ sel: '.composer .send' }); await d.until({ sel: '.msg-ace button', text: 'Open my card in a new tab' }); } },
      { title: 'Ask Ace on the page', note: 'Browser-native help: Ace sees the page she is on. The Canva tab opens only now.',
        run: async (d) => { await d.click({ sel: '.msg-ace button', text: 'Open my card in a new tab' }, 700); await d.until({ sel: '.askace' }); } },
      { title: 'Reading the tab, with permission', note: 'One page, once. Ace changes nothing in Canva.',
        run: async (d) => { await d.click('Build on this card in Ace'); await d.until('Allow once'); } },
      { title: 'She chooses what to keep', note: 'Her photo, greeting and signature, only after she confirms.',
        run: async (d) => { await d.click('Allow once'); await d.until('Use these', 30000); } },
      { title: 'Fresh directions for her photo', note: 'Her photo and words are inputs. The old layout isn’t kept, so each direction starts fresh.', dwell: 3600,
        run: async (d) => { await d.click('Use these'); await d.until({ sel: '.vopts .vopt' }, 30000); } },
      { title: 'A new card with her own words', note: 'Her message from Canva stays, because she wrote it.', dwell: 3200,
        run: async (d) => { await d.click({ sel: '.vopts .vopt' }); await cardReady(d); } },
      { title: 'Her original is unchanged', note: 'The Canva card stays exactly as it was.',
        run: (d) => d.click({ sel: '[role=tab]', text: /Canva/ }, 600) },
    ],
  },
  {
    id: 'creative', title: 'Alt · Explore creative directions', setup: (d) => runAll(d, PHOTO_STEPS.slice(0, -1)),
    steps: [
      { title: 'More styles, only when she asks', note: 'One action reveals every style, grouped and shown on her own photo.', dwell: 3600,
        run: async (d) => { await d.click({ sel: '.picks-more button', text: 'Explore more styles' }); await d.until({ sel: '.style-grid .vopt' }, 30000); await d.scrollTo('.library'); } },
      { title: 'Her own idea, in the chat', note: 'No separate prompt box: the composer suggests ways to say it, and “Help me describe it” is there if she needs it. Ace makes its closest take.', dwell: 4200,
        run: async (d) => { await d.click({ sel: '.picks-more button', text: 'Fewer styles' }, 300); await chatSay(d, 'Us by the fire on a snowy night'); await cardReady(d); } },
      { title: 'Variations on a direction she likes', note: 'Optional: three takes on the same direction.', dwell: 3200,
        run: async (d) => { await chatSay(d, 'Show me variations'); await d.until(() => document.querySelector('.chat')?.textContent?.includes('Three takes on') || [...document.querySelectorAll('.msg-ace')].some((m) => m.textContent?.includes('Three takes on')), 30000); } },
      { title: 'More styles, grouped', note: 'Stationery, artistic portraits, holiday scenes and stories from her year, each shown on her own card.', dwell: 3600,
        run: async (d) => { await chatSay(d, 'Show me other styles'); await d.until({ sel: '.vopts.is-small .vopt' }, 30000); } },
      { title: 'Describe her own style', note: 'A guided prompt in Ace’s question pattern: approach, atmosphere, details and inspiration. Every pick is optional, and Ace writes the prompt in plain words.', dwell: 3600,
        run: async (d) => {
          await chatSay(d, 'I want to describe my own style'); await d.until({ sel: '.builder-result' }, 30000);
          await d.click({ sel: '.question .vopt', index: 1 }, 500);
          await d.click({ sel: '.question .q-opt', text: /Cozy/ }, 500);
          await d.click({ sel: '.question .pill', text: /String lights/ }, 400);
        } },
      { title: 'Her style, on her card', note: 'The four of them by the fire, from her own photo. Her words stay. (Pre-generated image.)', dwell: 3200,
        run: (d) => d.click({ sel: '.builder-result button', text: /Use this style/ }, 1200) },
      { title: 'Or just ask', note: 'A snow globe, in her words.', dwell: 3200,
        run: (d) => chatSay(d, 'Make it a snow globe') },
    ],
  },
  {
    id: 'inspo', title: 'Alt · Inspiration from the web', setup: (d) => runAll(d, PHOTO_STEPS),
    steps: [
      { title: 'She asks for inspiration', note: 'From the conversation, with a card already made. She didn’t name a site, so Ace asks one question. If she says “on Pinterest”, it doesn’t ask.', dwell: 3600,
        run: async (d) => { await chatSay(d, 'Find inspiration online for vintage holiday photo cards'); await d.until({ sel: '.q-opt', text: 'Pinterest' }, 30000); } },
      { title: 'Ace opens Pinterest and searches', note: 'A new tab, the search typed by Ace. Ask Ace stays open beside the page, with the same holiday card conversation. (Simulated page; no network.)', dwell: 4200,
        run: async (d) => { await d.click({ sel: '.q-opt', text: 'Pinterest' }); await d.until({ sel: '.ins-tile .ins-ace' }, 30000); } },
      { title: 'Browsing real references', note: 'Public-domain and CC0 images from Wikimedia Commons, plus a few layouts made for the prototype. “Suits your photos” is Ace’s suggestion; nothing is preselected.', dwell: 4200,
        run: async (d) => { await d.scrollTo('[data-ref="w24"]'); } },
      { title: 'She selects two', note: 'Select belongs to Ace, not to Pinterest. Numbers show the order, so “this one” and “that one” are clear.', dwell: 3800,
        run: async (d) => { await d.click({ sel: '[data-ref="w24"] .ins-ace' }, 500); await d.click({ sel: '[data-ref="w2"] .ins-ace' }, 600); } },
      { title: 'She says what she likes', note: 'In her own words: the ribbon from one, the lettering from the other. No downloading, copying links or uploading.', dwell: 3200,
        run: async (d) => { await d.type('.askace-composer input', 'I like the ribbon from this one and the typography from that one'); await d.click({ sel: '.askace-composer button' }); } },
      { title: 'An original card, back in the conversation', note: 'Her references come back as small labeled images, with a new card made from her own photo. The earlier version stays above. Her photos never went to Pinterest.', dwell: 5200,
        run: async (d) => { await d.until(() => !!document.querySelector('.refs-att') && [...document.querySelectorAll('.msg-ace')].some((m) => m.textContent?.includes('Inspired by')), 30000); await d.sleep(1600); await d.scrollTo('.refs-att'); } },
      { title: 'Find more like it', note: 'Back on the page, Ask Ace looks for more in the same spirit. She can keep refining here or in Ace.', dwell: 3600,
        run: async (d) => { await d.click({ sel: '[role=tab]', text: /Pinterest/ }, 600); await d.click({ sel: '[data-ref="w2"] .ins-ace' }, 400); await d.click({ sel: '.askace-suggest button', text: /Find more like this/ }); await d.until(() => /more like it/.test(askText()), 30000); } },
      { title: 'Or Google Images, by name', note: 'Back in Ace she names the site, so Ace doesn’t ask again. Same pattern: a search typed for her, references selected with Ace, her photos stay with her.', dwell: 4200,
        run: async (d) => { await aceTab(d); await chatSay(d, 'Find more inspiration on Google Images'); await d.until({ sel: '.inspo.is-google .ins-tile .ins-ace' }, 30000); } },
      { title: 'One reference is enough', note: 'She selects one image and says what she likes. Ace makes a new version from her own photo.', dwell: 4600,
        run: async (d) => { await d.click({ sel: '.inspo.is-google .ins-tile .ins-ace' }, 500); await d.type('.askace-composer input', 'I like the hand-painted ribbon in this one'); await d.click({ sel: '.askace-composer button' }); await d.until(() => [...document.querySelectorAll('.msg-ace')].filter((m) => m.textContent?.includes('Inspired by')).length >= 2, 30000); await d.sleep(1200); } },
    ],
  },
  {
    id: 'share', title: 'Alt · Sharing in detail', setup: (d) => runAll(d, PHOTO_STEPS),
    steps: [
      { title: 'Where should it go?', note: 'She didn’t name an app, so Ace asks. One app at a time.', dwell: 3000,
        run: async (d) => { await chatSay(d, 'Share my card'); await d.until({ sel: '.q-opt.channel-row' }, 30000); } },
      { title: 'A draft, like Ace’s', note: 'For email, a subject and a message. She writes her own words. Nothing is suggested as if she had chosen it.', dwell: 3400,
        run: async (d) => { await d.click({ sel: '.q-opt.channel-row', text: /^Email/ }); await d.until({ sel: '.share-draft' }, 30000); await d.type('.share-draft-row.is-msg textarea', 'We miss you! Can’t wait to see you soon. Love, Rachel'); await d.scrollTo('.share-draft'); } },
            { title: 'Her contacts, in her own mail', note: 'Open in Gmail starts a new email with her subject, message and card. She adds people the way she always does: a name, or a whole group.', dwell: 3600,
        run: async (d) => { await d.click({ sel: '.share-draft-foot button', text: /Choose people in Gmail/ }, 600); await d.until({ sel: '.wm-composer' }, 30000); await d.type('.wm-composer .to-field input', 'Grand'); await d.click({ sel: '.to-sugg li', text: /Grandma Ruth/ }, 400); await d.type('.wm-composer .to-field input', 'Fam'); await d.click({ sel: '.to-sugg li', text: /Family/ }, 400); } },
      { title: 'She sends it', note: 'With Gmail’s own Send.', dwell: 2400,
        run: async (d) => { await d.click({ sel: '.wm-composer-foot button', text: 'Send' }, 500); await d.until({ sel: '.is-sent-batch' }, 30000); } },
      { title: 'Somewhere else too?', note: 'Back in Ace, the other apps are one click away.', dwell: 3000,
        run: async (d) => { await aceTab(d); await d.until({ sel: '.row-actions button', text: 'That’s everyone' }, 30000); } },
      { title: 'Then Messages', note: 'There’s no iMessage on the web, so Ace opens Messages on her Mac with the card and message. She picks people there.', dwell: 3000,
        run: async (d) => { await d.click({ sel: '.row-actions button', text: 'Messages' }); await d.until({ sel: '.share-draft' }, 30000); await d.click({ sel: '.share-draft-foot button', text: /Choose people in Messages/ }, 600); await d.until({ sel: '.mac-msgs' }, 30000); await d.type('.mac-msgs .to-field input', 'Mom'); await d.click({ sel: '.to-sugg li', text: /Mom and Dad/ }, 500); await d.click({ sel: '.mac-msgs-send' }, 500); } },
      { title: 'Done', note: 'Who got it, app by app. Her card stays in the Library.', dwell: 4200,
        run: async (d) => { await d.click({ sel: '.row-actions button', text: 'That’s everyone' }); await d.until({ sel: '.done-hero' }, 30000); await d.scrollTo('.done-hero'); } },
    ],
  },
  {
    id: 'bonus', title: 'Alt · Animation and follow-ups', setup: (d) => runAll(d, PHOTO_STEPS),
    steps: [
      { title: 'From the card itself', note: 'Animate sits on the card in the chat. It never interrupts her.',
        run: async (d) => { await d.click({ sel: '.result-ctl button', text: 'Animate' }); await d.until({ sel: '.animated-result .animated' }, 30000); } },
      { title: 'Her photo, brought to life', note: 'The photo moves inside its frame while the card stays the same. In the product, an image-to-video model animates the family; here the photo drifts gently. It downloads as a real video.', dwell: 3600,
        run: (d) => d.sleep(300) },
      { title: 'Or gentle snowfall', note: 'Only the snow moves.', dwell: 3200,
        run: (d) => d.click({ sel: '[role=radio]', text: 'Snowfall' }) },
      { title: 'Or twinkling lights', note: 'A second effect, same card.', dwell: 3600,
        run: (d) => d.click({ sel: '[role=radio]', text: 'Twinkling lights' }) },
      { title: 'A photo book of her year', note: 'Chapters from what is really in her photos, and three printers to compare. Ace prepares the cart; she pays on the printer’s site. (Concept image, invented printers.)', dwell: 4200,
        run: async (d) => { await chatSay(d, 'Make a photo book of our year'); await d.until({ sel: '.chapters' }, 30000); await d.click({ sel: '.offer', text: /Paperleaf/ }, 500); await d.click({ sel: '.bonus button', text: /Prepare my order/ }, 600); } },
      { title: 'Nothing is ordered without her', note: 'One confirmation, then the cart is ready for her to review.', dwell: 3000,
        run: (d) => d.click({ sel: '.confirm-box button', text: 'Prepare cart' }, 600) },
      { title: 'A personalized ornament', note: 'Her card photo on a keepsake, with makers to compare. (Concept image, invented makers.)', dwell: 3600,
        run: async (d) => { await chatSay(d, 'Make an ornament with our photo'); await d.until({ sel: '.offers' }, 30000); } },
      { title: 'A year-in-review video', note: 'Really rendered from her photos in the browser, and downloadable.', dwell: 4200,
        run: async (d) => { await chatSay(d, 'Make a year in review video'); await d.until({ sel: '.video-wrap canvas' }, 30000); } },
      { title: 'Edit it', note: 'Opening words, pace and photos.', dwell: 3200,
        run: async (d) => { await d.click({ sel: '.bonus button', text: 'Edit', index: -1 }, 400); await d.click({ sel: '.seg [role=radio]', text: 'Faster' }, 500); } },
      { title: 'Share it', note: 'Like the card: she picks the app, and chooses who in WhatsApp’s own “Send to”. (Sending is simulated.)', dwell: 3600,
        run: async (d) => { await d.click({ sel: '.bonus button', text: 'Share', index: -1 }, 500); await d.click({ sel: '.video-share button', text: /Open in WhatsApp/ }, 600); await d.until({ sel: '.wa-dlg' }, 30000); for (const n of ['Daniel Adler', 'Maya Adler']) await d.click({ sel: '.wa-dlg-row', text: new RegExp(n) }, 250); await d.click({ sel: '.wa-dlg-send' }, 500); await d.until({ sel: '.wa-bubble' }, 30000); } },
      { title: 'Gifts, researched across shops', note: 'Ace doesn’t know her family, so it asks who the gift is for and what they enjoy, then visits three shops in a tab.', dwell: 2600,
        run: async (d) => { await aceTab(d); await chatSay(d, 'Help me find gifts'); await d.click({ sel: '.bonus .pill', text: 'Grandma' }, 500); await d.click({ sel: '.bonus .pill', text: /Cozy/ }, 600); await d.click({ sel: '.bonus button', text: 'Watch in the tab' }, 300); await d.until(() => !document.querySelector('.shop-ace') && document.querySelector('.shop'), 30000); } },
      { title: 'Compared, then into the cart', note: 'Price and delivery side by side. Ace adds one to the cart and stops before checkout. (Invented shops, illustrative prices.)', dwell: 4000,
        run: async (d) => { await aceTab(d); await d.until({ sel: '.gift-row' }, 30000); await d.click({ sel: '.gift-row', text: /Northfield/ }, 500); await d.click({ sel: '.bonus button', text: /^Add to cart/ }, 900); } },
      { title: 'Small starts for the season', note: 'A holiday dinner with a menu and shopping list. Gift lists and a yearly reminder work the same way.', dwell: 3600,
        run: async (d) => { await aceTab(d); await chatSay(d, 'Help me plan a holiday dinner'); await d.click({ sel: '.bonus .pill', text: 'Festive feast' }, 800); } },
    ],
  },
];

/*
  Fictional people. Rachel's contacts in the simulated Gmail account.
  Ace only sees them after she allows access. Group labels and notes are
  things Rachel herself saved. Ace never invents them.
  Email addresses use reserved example domains. Phone numbers use the
  fictional 555-01xx range. Each contact lists only the channels the prepared
  data actually supports: email, WhatsApp, iMessage.
*/
export const USER = {
  first: 'Rachel',
  full: 'Rachel Adler',
  email: 'rachel.adler@gmail.com',
  initial: 'R',
};

export type Group = 'Family' | 'Close friends' | 'Friends' | 'Colleagues';
export type Contact = {
  id: string;
  name: string;
  first: string;        // how Rachel addresses them
  group: Group;
  emails: string[];     // 0, 1 or 2 addresses
  phone?: string;
  apps: ('whatsapp' | 'imessage')[];  // messaging apps known for this phone number
  note?: string;        // Rachel's own contact note
};

export type Channel = 'email' | 'whatsapp' | 'imessage';
export const CHANNEL_NAME: Record<Channel, string> = { email: 'Email', whatsapp: 'WhatsApp', imessage: 'Messages' };

const PHONES: Record<string, [string, Contact['apps']]> = {
  c01: ['+1 (555) 010-2231', ['imessage']], c02: ['+1 (555) 010-4417', ['whatsapp', 'imessage']], c03: ['+1 (555) 010-3392', ['whatsapp']],
  c05: ['+1 (555) 010-7720', ['imessage']], c07: ['+1 (555) 010-1184', ['whatsapp']], c08: ['+1 (555) 010-6605', ['whatsapp']],
  c09: ['+1 (555) 010-2958', ['imessage']], c10: ['+1 (555) 010-8841', ['whatsapp']], c11: ['+1 (555) 010-5073', ['whatsapp']],
  c12: ['+1 (555) 010-9316', ['imessage']], c14: ['+1 (555) 010-4482', ['whatsapp']], c16: ['+1 (555) 010-3027', ['whatsapp']],
  c18: ['+1 (555) 010-7754', ['whatsapp']], c19: ['+1 (555) 010-6139', ['imessage']], c21: ['+1 (555) 010-2290', ['imessage']],
  c26: ['+1 (555) 010-8803', ['whatsapp']],
};

const c = (id: string, name: string, first: string, group: Group, emails: string[], note?: string): Contact =>
  ({ id, name, first, group, emails, note, phone: PHONES[id]?.[0], apps: PHONES[id]?.[1] ?? [] });

/** Channels the prepared data supports for this person. */
export const channelsOf = (x: Contact): Channel[] => [...(x.emails.length ? ['email' as const] : []), ...x.apps];

export const CONTACTS: Contact[] = [
  c('c01', 'Mom and Dad', 'Mom and Dad', 'Family', ['adler.home@example.com'], 'Shared address'),
  c('c02', 'Daniel Adler', 'Daniel', 'Family', ['dan.adler@example.org'], 'Brother. New job in Denver'),
  c('c03', 'Maya Adler', 'Maya', 'Family', ['maya.a@example.net'], 'Sister-in-law'),
  c('c04', 'Grandma Ruth', 'Grandma', 'Family', ['ruth.green@example.com'], 'Prefers big print'),
  c('c05', 'Aunt Lisa', 'Lisa', 'Family', ['lisa.berman@example.org'], 'Moved to a new house in spring'),
  c('c06', 'Uncle Mark', 'Mark', 'Family', ['mark.berman@example.org']),
  c('c07', 'Noa Adler', 'Noa', 'Family', ['noa.adler@example.net'], 'Cousin. Baby born in March'),
  c('c08', 'Sam and Priya Levin', 'Sam and Priya', 'Family', ['levins@example.com']),
  c('c09', 'Jess Moreno', 'Jess', 'Close friends', ['jess.moreno@example.com'], 'College roommate'),
  c('c10', 'Ben Ortiz', 'Ben', 'Close friends', ['ben.ortiz@example.org', 'b.ortiz@work.example'], 'Kids in the same class'),
  c('c11', 'Hana Sato', 'Hana', 'Close friends', [], 'Met at the book club'),
  c('c12', 'Olivia Grant', 'Olivia', 'Close friends', ['olivia.grant@example.net']),
  c('c13', 'Tom and Ella Fischer', 'Tom and Ella', 'Close friends', ['fischers@example.com'], 'Neighbors from the old street'),
  c('c14', 'Amira Haddad', 'Amira', 'Close friends', ['amira.h@example.org']),
  c('c15', 'Chris Walker', 'Chris', 'Friends', ['chris.walker@example.com']),
  c('c16', 'Dana Kim', 'Dana', 'Friends', ['dana.kim@example.net']),
  c('c17', 'Elliot Brooks', 'Elliot', 'Friends', ['elliot.b@example.org']),
  c('c18', 'Fatima Noor', 'Fatima', 'Friends', ['fatima.noor@example.com']),
  c('c19', 'Gabe Russo', 'Gabe', 'Friends', ['gabe.russo@example.net']),
  c('c20', 'Isla Murray', 'Isla', 'Friends', ['isla.murray@example.org']),
  c('c21', 'Jonah Weiss', 'Jonah', 'Friends', ['jonah.w@example.com']),
  c('c22', 'Kate Lin', 'Kate', 'Friends', ['kate.lin@example.net']),
  c('c23', 'Leo Costa', 'Leo', 'Friends', [], 'Only a name, no contact details'),
  c('c24', 'Megan Price', 'Megan', 'Colleagues', ['megan.price@work.example']),
  c('c25', 'Nate Silva', 'Nate', 'Colleagues', ['nate.silva@work.example']),
  c('c26', 'Owen Hart', 'Owen', 'Colleagues', ['owen.hart@work.example']),
  c('c27', 'Paula Diaz', 'Paula', 'Colleagues', ['paula.diaz@work.example']),
  c('c28', 'Raj Mehta', 'Raj', 'Colleagues', ['raj.mehta@work.example']),
  c('c29', 'Sofia Rossi', 'Sofia', 'Colleagues', ['sofia.rossi@work.example']),
  c('c30', 'Victor Lam', 'Victor', 'Colleagues', ['victor.lam@work.example']),
];

export const GROUPS: Group[] = ['Family', 'Close friends', 'Friends', 'Colleagues'];
export const LABEL = 'Holiday cards';
export const initials = (x: Contact) => x.name.split(/\s+/).filter((w) => /^[A-Z]/.test(w)).slice(0, 2).map((w) => w[0]).join('');
export const contactById = (id: string) => CONTACTS.find((x) => x.id === id)!;

/*
  Who Ace can suggest in each app: only people already in that app (her WhatsApp
  chats, her Messages contacts, her Gmail contacts), most recent first, as the
  app itself lists them. Ace doesn't know who they are to her.
*/
export const APP_NAME: Record<Channel, string> = { whatsapp: 'WhatsApp', imessage: 'Messages', email: 'Email' };
export const peopleIn = (ch: Channel): Contact[] => CONTACTS.filter((x) => (ch === 'email' ? x.emails.length > 0 : x.apps.includes(ch)));

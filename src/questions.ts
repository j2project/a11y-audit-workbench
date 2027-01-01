import type { CriterionId } from './criteria';

/** What a finished audit can list beside a question, so nobody has to dig in the code for it. */
export type Kind = 'picture' | 'link' | 'heading' | 'field' | 'button' | 'title' | 'language';

export interface Question {
  /** Who is stopped when the answer is no. */
  readonly who: string;
  /** A small task that ends in a question. “Yes” always means that no problem was seen. */
  readonly ask: string;
  /** Can be answered by looking at the page here, or needs the page in a tab of its own, where it can be used. */
  readonly how: 'look' | 'use';
  readonly shows?: readonly Kind[];
}

/** Written for this tool, in plain words. The link to each criterion has the exact text. */
export const QUESTIONS: Readonly<Record<CriterionId, Question>> = {
  '1.1.1': {
    who: 'People who can’t see a picture hear its text alternative instead.',
    ask: 'Compare each picture with its text alternative. Does the text say what the picture says, and is it empty where the picture is only decoration?',
    how: 'look',
    shows: ['picture'],
  },
  '1.2.1': {
    who: 'People who can’t hear a recording, or can’t see a silent film.',
    ask: 'Find recordings with sound only and films without sound. Is there a text, or for the film a spoken version, that tells the same?',
    how: 'use',
  },
  '1.2.2': {
    who: 'People who are deaf or hard of hearing, and everybody in a loud room.',
    ask: 'Play each film with the sound off. Do captions show everything that is said, and the sounds that matter?',
    how: 'use',
  },
  '1.2.3': {
    who: 'People who can’t see what a film shows without words.',
    ask: 'Listen to each film with your eyes closed. Does a spoken description or a text tell you what you missed?',
    how: 'use',
  },
  '1.2.4': {
    who: 'People who are deaf or hard of hearing and follow something live.',
    ask: 'If something is streamed live with sound, do captions appear while people speak?',
    how: 'use',
  },
  '1.2.5': {
    who: 'People who can’t see a film and want to follow it at the same time as others.',
    ask: 'Listen to each film with your eyes closed. Does a voice describe the important things that are only shown?',
    how: 'use',
  },
  '1.3.1': {
    who: 'People who use a screen reader. They hear only the structure that is in the code.',
    ask: 'Find what you know only by its looks: headings, lists, tables, groups of fields. Is each one built as exactly that in the code?',
    how: 'look',
    shows: ['heading'],
  },
  '1.3.2': {
    who: 'People who hear the page read out from top to bottom.',
    ask: 'Read the text in the order it stands in the code, and not in the order you see it. Does it still make sense?',
    how: 'look',
  },
  '1.3.3': {
    who: 'People who can’t see where something is, or what shape or color it has.',
    ask: 'Find instructions such as “press the round button on the right”. Can you follow each one without seeing shape, color or place, and without hearing a sound?',
    how: 'look',
  },
  '1.3.4': {
    who: 'People whose phone or tablet is fixed to a wheelchair or a bed.',
    ask: 'Turn a phone or tablet sideways and back. Does the page work both ways?',
    how: 'use',
  },
  '1.3.5': {
    who: 'People who find typing hard, or who mix up their own numbers.',
    ask: 'Find the fields for a person’s own name, email, phone or address. Does each one carry the matching “autocomplete” word in its code, such as “email”?',
    how: 'look',
    shows: ['field'],
  },
  '1.4.1': {
    who: 'People who see colors differently or not at all.',
    ask: 'Imagine the page in black and white. Can you still tell links, errors and states apart?',
    how: 'look',
  },
  '1.4.2': {
    who: 'People who use a screen reader. A sound on the page talks over it.',
    ask: 'If sound starts by itself and lasts longer than three seconds, can you stop it or turn it down right away?',
    how: 'use',
  },
  '1.4.3': {
    who: 'People with low vision, and everybody in bright sun.',
    ask: 'Measure the palest text, also on pictures and in empty fields. Is it at least 4.5 to 1 against what is behind it, or 3 to 1 if it’s large?',
    how: 'look',
  },
  '1.4.4': {
    who: 'People who make text bigger to read it.',
    ask: 'Zoom the browser to twice the size. Can you still read and use everything?',
    how: 'use',
  },
  '1.4.5': {
    who: 'People who change the size, color or font of text. A picture of words doesn’t change.',
    ask: 'Look at the words on the page. Are they all real text, and not a picture of words? Logos don’t count.',
    how: 'look',
    shows: ['picture'],
  },
  '1.4.10': {
    who: 'People who zoom in a lot, and everybody on a small phone.',
    ask: 'Make the window 320 pixels wide. Can you read everything without scrolling sideways? Maps and wide tables don’t count.',
    how: 'use',
  },
  '1.4.11': {
    who: 'People with low vision who look for a field or a button.',
    ask: 'Look at the edges of fields, buttons and icons, also when they are chosen. Do they stand out from what is around them, at least 3 to 1?',
    how: 'look',
  },
  '1.4.12': {
    who: 'People who need more space between lines and letters, such as many people with dyslexia.',
    ask: 'Spread the text out: wider letters, words, lines and paragraphs. A text spacing bookmark does it in one press. Does every word stay readable, with nothing cut off or covered?',
    how: 'use',
  },
  '1.4.13': {
    who: 'People who zoom in, or whose pointer isn’t steady.',
    ask: 'Point at things, and reach them with Tab. If something pops up, can you move onto it, read it as long as you like, and close it with Escape?',
    how: 'use',
  },
  '2.1.1': {
    who: 'People who don’t use a mouse.',
    ask: 'Put the mouse away. Can you reach and use everything with Tab, Enter, Space and the arrow keys?',
    how: 'use',
  },
  '2.1.2': {
    who: 'People who use only a keyboard. A trap ends their visit.',
    ask: 'Go through the whole page with Tab, then back with Shift and Tab. Do you get out of every part again?',
    how: 'use',
  },
  '2.1.4': {
    who: 'People who speak to their computer. Each spoken letter could press a shortcut.',
    ask: 'If a single letter key does something on this page, can you turn that off or change the key?',
    how: 'use',
  },
  '2.2.1': {
    who: 'People who need more time to read or type.',
    ask: 'If something runs out of time, such as a sign-in or a page that moves on, can you turn the limit off or get more time?',
    how: 'use',
  },
  '2.2.2': {
    who: 'People who can’t read while something moves beside the text.',
    ask: 'If something moves, blinks or changes by itself for more than five seconds, can you pause or hide it?',
    how: 'use',
  },
  '2.3.1': {
    who: 'People with epilepsy. Flashing can cause a seizure.',
    ask: 'Watch the films, animations and ads. Does everything stay at three flashes a second or fewer?',
    how: 'use',
  },
  '2.4.1': {
    who: 'People who use only a keyboard and have to pass the same menu on every page.',
    ask: 'Press Tab once after the page opens. Is there a way to jump over the menu, straight to the content?',
    how: 'use',
  },
  '2.4.2': {
    who: 'People who use a screen reader or have many tabs open.',
    ask: 'Read the title in the browser tab. Does it say what this page is about, and not only whose website it is?',
    how: 'look',
    shows: ['title'],
  },
  '2.4.3': {
    who: 'People who move with the keyboard, and people who see only a small part of the page.',
    ask: 'Go through the page with Tab. Does the order make sense, also after something opens or closes?',
    how: 'use',
  },
  '2.4.4': {
    who: 'People who use a screen reader and choose from a list of links.',
    ask: 'Read each link with the sentence around it. Do you know where it goes, and does it really go there?',
    how: 'look',
    shows: ['link'],
  },
  '2.4.5': {
    who: 'People who get lost in menus, or find a search easier.',
    ask: 'Is there more than one way to find this page on the website, such as a menu, a search or a list of all pages?',
    how: 'use',
  },
  '2.4.6': {
    who: 'People who listen to the headings and labels first to find their way.',
    ask: 'Read only the headings and the labels of the fields. Does each one say what comes below it, or what belongs in it?',
    how: 'look',
    shows: ['heading', 'field'],
  },
  '2.4.7': {
    who: 'People who move with the keyboard and need to see where they are.',
    ask: 'Go through the page with Tab. Can you always see where you are?',
    how: 'use',
  },
  '2.4.11': {
    who: 'People who move with the keyboard and lose their place behind a banner.',
    ask: 'Go through the page with Tab. Does the thing you’re on always stay at least partly in view, and not behind a fixed bar?',
    how: 'use',
  },
  '2.5.1': {
    who: 'People who can’t pinch, or draw a line with a finger.',
    ask: 'If something is done with two fingers or a swipe, can you also do it with simple taps?',
    how: 'use',
  },
  '2.5.2': {
    who: 'People whose hands shake and who press the wrong thing first.',
    ask: 'Press a button, hold it, move away and let go. Does nothing happen?',
    how: 'use',
  },
  '2.5.3': {
    who: 'People who speak to their computer. They say the word they see.',
    ask: 'Read the words on each button, link and field. Does its name in the code contain the same words?',
    how: 'look',
    shows: ['button', 'link', 'field'],
  },
  '2.5.4': {
    who: 'People who can’t move their device, and people whose hands move without wanting to.',
    ask: 'If shaking or tilting the device does something, is there also a button for it, and can the movement be turned off?',
    how: 'use',
  },
  '2.5.7': {
    who: 'People who can’t hold and move at the same time.',
    ask: 'If something is dragged, such as a slider or a card, can you also do it with single taps?',
    how: 'use',
  },
  '2.5.8': {
    who: 'People whose hands aren’t steady, and everybody with a thumb.',
    ask: 'Look for small things to press that stand close together. Is each at least 24 by 24 pixels, or has that much room around it?',
    how: 'look',
    shows: ['button', 'link'],
  },
  '3.1.1': {
    who: 'People who use a screen reader. The wrong language makes the voice hard to understand.',
    ask: 'Which language is most of the page in? Is it the one that the code names at the top?',
    how: 'look',
    shows: ['language'],
  },
  '3.1.2': {
    who: 'People who use a screen reader and read in more than one language.',
    ask: 'Find words and sentences in another language. Does the code mark them with that language? Names don’t count.',
    how: 'look',
  },
  '3.2.1': {
    who: 'People who can’t see that the page just changed.',
    ask: 'Move through the page with Tab and press nothing else. Does everything stay as it is: no new window, no jump, no form that sends itself?',
    how: 'use',
  },
  '3.2.2': {
    who: 'People who can’t see that the page just changed, and people who make slips.',
    ask: 'Fill in the fields and choose from the lists. Does nothing surprising happen until you press a button, unless the page told you before?',
    how: 'use',
  },
  '3.2.3': {
    who: 'People who learn a website by heart.',
    ask: 'Open two more pages of this website. Are the menu and the search in the same order on each?',
    how: 'use',
  },
  '3.2.4': {
    who: 'People who learn a website by heart, and people who read with effort.',
    ask: 'Open two more pages of this website. Does the same thing have the same name and icon on each?',
    how: 'use',
  },
  '3.2.6': {
    who: 'People who need help and don’t remember where it was.',
    ask: 'Open two more pages of this website. If there is a phone number, a chat or a help page, is it in the same place on each?',
    how: 'use',
  },
  '3.3.1': {
    who: 'People who can’t see the red frame around a field.',
    ask: 'Send the form with a mistake in it. Does the page say in words which field is wrong, and what is wrong with it?',
    how: 'use',
  },
  '3.3.2': {
    who: 'People who hear one field at a time, and everybody who meets this form for the first time.',
    ask: 'Read each label as if you were about to type. Does it tell you what belongs there and in which form, such as the order of a date?',
    how: 'look',
    shows: ['field'],
  },
  '3.3.3': {
    who: 'People who don’t see by themselves what the form wants.',
    ask: 'Send the form with a mistake in it. Does the message tell you how to put it right?',
    how: 'use',
  },
  '3.3.4': {
    who: 'People who make slips in things that are hard to take back.',
    ask: 'If the form signs something, pays, or changes personal records, can you check, correct or take back what you send?',
    how: 'use',
  },
  '3.3.7': {
    who: 'People with a weak memory, and people for whom typing is work.',
    ask: 'Go through all the steps of the form. Is what you typed once filled in for you, or offered, the next time it’s needed?',
    how: 'use',
  },
  '3.3.8': {
    who: 'People who can’t remember a password, copy a code or solve a puzzle.',
    ask: 'Sign in. Does it work without remembering or solving anything, for example because you can paste the password?',
    how: 'use',
  },
  '4.1.2': {
    who: 'People who use a screen reader, or speak to their computer.',
    ask: 'Go through the controls with a screen reader. Does it say what each one is, what it’s called, and whether it’s on, open or chosen?',
    how: 'use',
    shows: ['button', 'field'],
  },
  '4.1.3': {
    who: 'People who use a screen reader and don’t see a short message appear.',
    ask: 'Do something that brings up a short message, such as “Saved”. Does a screen reader say it without you going there?',
    how: 'use',
  },
};

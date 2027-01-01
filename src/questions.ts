import type { CriterionId } from './criteria';

/** What a finished audit can list beside a question, so nobody has to dig in the code for it. */
export type Kind = 'picture' | 'link' | 'heading' | 'field' | 'button' | 'title' | 'language';

export interface Question {
  /** Who is stopped when the answer is no. */
  readonly who: string;
  /** A small task that ends in a question. “Yes” always means that no problem was seen. */
  readonly ask: string;
  /** What the criterion itself leaves out, where that matters for somebody who looks at a page. */
  readonly except?: string;
  /** Can be answered by looking at the page here, or needs the page in a tab of its own, where it can be used. */
  readonly how: 'look' | 'use';
  readonly shows?: readonly Kind[];
}

/**
 * Written for this tool, in plain words, and compared with the text of each criterion on December 31, 2026. A question may
 * not ask for more than its criterion does, and a way to do something may not look like the only one.
 */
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
    except: 'A recording that only repeats a text on this page, and says so.',
    how: 'use',
  },
  '1.2.2': {
    who: 'People who are deaf or hard of hearing, and everybody in a loud room.',
    ask: 'Play each film with the sound off. Do captions show everything that is said, and the sounds that matter?',
    except: 'A film that only repeats a text on this page, and says so.',
    how: 'use',
  },
  '1.2.3': {
    who: 'People who can’t see what a film shows without words.',
    ask: 'Listen to each film with your eyes closed. Does a spoken description or a text tell you what you missed?',
    except: 'A film that only repeats a text on this page, and says so.',
    how: 'use',
  },
  '1.2.4': {
    who: 'People who are deaf or hard of hearing and follow something live.',
    ask: 'If something is streamed live with sound, do captions appear while people speak?',
    except: 'A call between people, where nobody broadcasts.',
    how: 'use',
  },
  '1.2.5': {
    who: 'People who can’t see a film and want to follow it at the same time as others.',
    ask: 'Listen to each film with your eyes closed. Does a voice describe the important things that are only shown?',
    how: 'use',
  },
  '1.3.1': {
    who: 'People who use a screen reader. They hear only the structure that is in the code.',
    ask: 'Find what you know only by its looks: headings, lists, tables, groups of fields, and which label belongs to which field. Does the code say the same, or do the words?',
    how: 'look',
    shows: ['heading', 'field'],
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
    except: 'Something that makes sense only one way, such as the keys of a piano.',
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
    ask: 'If sound starts by itself and lasts longer than three seconds, can you pause or stop it, or turn it down on the page itself? The volume of the whole computer doesn’t count.',
    how: 'use',
  },
  '1.4.3': {
    who: 'People with low vision, and everybody in bright sun.',
    ask: 'Measure the text that is hardest to read, also on pictures and in empty fields. Is it at least 4.5 to 1 against what is behind it? For large text, 3 to 1 is enough: from 24 pixels, or from 18.7 pixels in bold.',
    except: 'Logos, decoration, and buttons or fields that are switched off.',
    how: 'look',
  },
  '1.4.4': {
    who: 'People who make text bigger to read it.',
    ask: 'Zoom the browser to twice the size. Can you still read and use everything?',
    how: 'use',
  },
  '1.4.5': {
    who: 'People who change the size, color or font of text. A picture of words doesn’t change.',
    ask: 'Look at the words on the page. Are they all real text, and not a picture of words?',
    except:
      'Logos, and pictures where the look of the words is what matters, such as an old letter.',
    how: 'look',
    shows: ['picture'],
  },
  '1.4.10': {
    who: 'People who zoom in a lot, and everybody on a small phone.',
    ask: 'Make the window 320 pixels wide. Can you read and use everything without scrolling sideways?',
    except: 'Parts that need both directions, such as maps, diagrams, games and tables with data.',
    how: 'use',
  },
  '1.4.11': {
    who: 'People with low vision who look for a field or a button.',
    ask: 'Look at what shows you that something is a control, and whether it’s chosen: the frame of a field, an icon, a check mark. Look at the parts of charts too. Does each stand out from what is beside it, at least 3 to 1?',
    except:
      'The edge of a button that you already know by its words. Controls that are switched off, or that look the way the browser draws them.',
    how: 'look',
  },
  '1.4.12': {
    who: 'People who need more space between lines and letters, such as many people with dyslexia.',
    ask: 'Set all four at once, measured by the size of the text: lines 1.5 times, space after paragraphs 2 times, between letters 0.12 times, between words 0.16 times. Does every word stay readable, with nothing cut off or covered?',
    except:
      'Captions inside a film, and pictures of words. A text spacing bookmark sets all four in one press.',
    how: 'use',
  },
  '1.4.13': {
    who: 'People who zoom in, or whose pointer isn’t steady.',
    ask: 'Point at things, and reach them with Tab. If something pops up, can you move onto it, read it as long as you like, and close it without moving away, for example with Escape?',
    except:
      'Small labels that the browser itself shows. And what covers nothing, or names a mistake, doesn’t have to close.',
    how: 'use',
  },
  '2.1.1': {
    who: 'People who don’t use a mouse.',
    ask: 'Put the mouse away. Can you do everything with the keyboard alone? Most things take Tab, Enter, Space or the arrow keys.',
    except: 'What depends on the path of a hand, such as drawing.',
    how: 'use',
  },
  '2.1.2': {
    who: 'People who use only a keyboard. A trap ends their visit.',
    ask: 'Go through the whole page with Tab, then back with Shift and Tab. Do you get out of every part again, or does the page tell you which key leads out?',
    how: 'use',
  },
  '2.1.4': {
    who: 'People who speak to their computer. Each spoken letter could press a shortcut.',
    ask: 'If a single letter, number or sign does something on this page, can you turn that off or change the key? It’s also fine when it works only while its own control has the focus.',
    how: 'use',
  },
  '2.2.1': {
    who: 'People who need more time to read or type.',
    ask: 'If something runs out of time, such as a sign-in or a page that moves on, can you turn the limit off or make it ten times longer before it starts? Or does a warning give you at least 20 seconds to ask for more time?',
    except:
      'Something live, such as an auction, a test where the time is the point, and limits of more than 20 hours.',
    how: 'use',
  },
  '2.2.2': {
    who: 'People who can’t read while something moves beside the text.',
    ask: 'If something moves, blinks or scrolls by itself for more than five seconds, can you pause, stop or hide it? If something updates itself, however short it is, can you do the same, or choose how often?',
    except: 'Movement that is the only thing on the page, or that shows that something is loading.',
    how: 'use',
  },
  '2.3.1': {
    who: 'People with epilepsy. Flashing can cause a seizure.',
    ask: 'Watch the films, animations and ads. Does everything stay at three flashes a second or fewer?',
    except: 'Flashes that are very small or very faint. The criterion has the exact limits.',
    how: 'use',
  },
  '2.4.1': {
    who: 'People who use only a keyboard and have to pass the same menu on every page.',
    ask: 'Is there a way past the parts that are the same on every page, such as the menu? A skip link is one. Headings, or a main area that the code marks, are enough too.',
    except: 'A page where nothing big comes before the content.',
    how: 'use',
    shows: ['heading'],
  },
  '2.4.2': {
    who: 'People who use a screen reader or have many tabs open.',
    ask: 'Read the title in the browser tab. Does it say what this page is about, and not only whose website it is?',
    except: 'A start page or an app. There, its name is enough.',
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
    ask: 'Read each link with the sentence, list item or table cell around it. Do you know where it goes, and does it really go there?',
    how: 'look',
    shows: ['link'],
  },
  '2.4.5': {
    who: 'People who get lost in menus, or find a search easier.',
    ask: 'Is there more than one way to find this page on the website, such as a menu, a search or a list of all pages?',
    except: 'A step in the middle of something, such as a payment or a receipt.',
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
    except: 'Something you opened yourself, when you can close it without moving on.',
    how: 'use',
  },
  '2.5.1': {
    who: 'People who can’t pinch, or draw a line with a finger.',
    ask: 'If something is done with two fingers or a swipe, can you also do it with simple taps?',
    except:
      'Scrolling and zooming by the browser itself, and what needs the path of a hand, such as a signature.',
    how: 'use',
  },
  '2.5.2': {
    who: 'People whose hands shake and who press the wrong thing first.',
    ask: 'Press a button, hold it, move away and let go. Does nothing happen, or can you take back what happened?',
    except:
      'What has to answer at once, such as the keys of a piano, and what stops as soon as you let go.',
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
    except: 'What is about the movement itself, such as counting steps.',
    how: 'use',
  },
  '2.5.7': {
    who: 'People who can’t hold and move at the same time.',
    ask: 'If something is dragged, such as a slider or a card, can you also do it with single taps?',
    except:
      'Scrolling by the browser itself, and what can only be dragged, such as drawing by hand.',
    how: 'use',
  },
  '2.5.8': {
    who: 'People whose hands aren’t steady, and everybody with a thumb.',
    ask: 'Look for things to press that are smaller than 24 by 24 pixels. Draw a circle of 24 pixels around the middle of each. Does it stay clear of everything else to press, and of the circles of other small ones?',
    except:
      'Links inside a sentence, controls that look the way the browser draws them, pins on a map, and anything that is there a second time in a larger size.',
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
    ask: 'Find words and sentences in another language. Does the code mark them with that language?',
    except: 'Names, technical terms, and foreign words that everybody here uses.',
    how: 'look',
  },
  '3.2.1': {
    who: 'People who can’t see that the page just changed.',
    ask: 'Move through the page with Tab and press nothing else. Does the page leave you where you are: no new window, no jump, no form that sends itself?',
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
    ask: 'Open two more pages of this website. Do things that do the same job have names and icons that match, such as “Search” on each?',
    how: 'use',
  },
  '3.2.6': {
    who: 'People who need help and don’t remember where it was.',
    ask: 'Open two more pages of this website. If there is a phone number, a chat or a help page, does it come at the same point on each, before and after the same things?',
    how: 'use',
  },
  '3.3.1': {
    who: 'People who can’t see the red frame around a field.',
    ask: 'Send the form with a mistake in it. If the page notices, does it say in words which field is wrong, and what is wrong with it?',
    how: 'use',
  },
  '3.3.2': {
    who: 'People who find forms hard, and everybody who meets this one for the first time.',
    ask: 'Look at each field as if you were about to type. Does a label or a hint tell you what belongs there? And where the form matters, such as the order of a date, does it tell you that too?',
    how: 'look',
    shows: ['field'],
  },
  '3.3.3': {
    who: 'People who don’t see by themselves what the form wants.',
    ask: 'Send the form with a mistake in it. Does the message tell you how to put it right?',
    except:
      'Hints that would help a stranger, such as half of a password, or that give away the answer of a test.',
    how: 'use',
  },
  '3.3.4': {
    who: 'People who make slips in things that are hard to take back.',
    ask: 'If the form signs something, pays, hands in a test, or changes or deletes what belongs to you: can you take it back, or are you shown your mistakes or everything you typed, to correct it first?',
    how: 'use',
  },
  '3.3.7': {
    who: 'People with a weak memory, and people for whom typing is work.',
    ask: 'Go through all the steps of the form. Is what you typed once filled in for you, or offered, the next time it’s needed?',
    except: 'A password that is asked for twice, and things that are no longer true.',
    how: 'use',
  },
  '3.3.8': {
    who: 'People who can’t remember a password, copy a code or solve a puzzle.',
    ask: 'Sign in. Does it work without remembering or solving anything, for example because you can paste the password?',
    except:
      'Choosing the pictures that show a certain thing, or a picture that you gave the page yourself.',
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

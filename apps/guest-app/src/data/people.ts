/** Sample people on the "Who's going" sheet. The server sends these, in this order. */
export interface Person {
  readonly id: string;
  readonly name: string;
  /** Without one, the first letter of the name shows. */
  readonly img?: string;
  readonly friend?: boolean;
  /** Has a sample profile to open. */
  readonly profile?: boolean;
}

export const GOING: readonly Person[] = [
  { id: 'arya', name: 'Arya', img: 'img/person-arya.jpg', profile: true },
  { id: 'kabir', name: 'Kabir', img: 'img/person-kabir.jpg', friend: true },
  { id: 'meher', name: 'Meher', img: 'img/person-meher.jpg' },
  { id: 'riya', name: 'Riya', img: 'img/person-riya.jpg' },
  { id: 'dev', name: 'Dev', img: 'img/person-dev.jpg', friend: true },
  { id: 'tara', name: 'Tara', img: 'img/person-tara.jpg', friend: true },
  { id: 'isha', name: 'Isha', img: 'img/person-isha.jpg' },
  { id: 'neil', name: 'Neil', img: 'img/person-neil.jpg', friend: true },
  { id: 'zoya', name: 'Zoya' },
  { id: 'arjun', name: 'Arjun' },
  { id: 'sana', name: 'Sana' },
  { id: 'rohan', name: 'Rohan' },
  { id: 'naina', name: 'Naina' },
  { id: 'vikram', name: 'Vikram' },
  { id: 'leah', name: 'Leah' },
  { id: 'omar', name: 'Omar' },
  { id: 'pia', name: 'Pia' },
  { id: 'yash', name: 'Yash' },
];

/** How many show before "More". With it they fill three rows of three. */
export const FIRST = 8;

export const shownOf = (people: readonly Person[], everyone: boolean): readonly Person[] =>
  everyone || people.length <= FIRST + 1 ? people : people.slice(0, FIRST);

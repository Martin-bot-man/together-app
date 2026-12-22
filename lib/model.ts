import type { Decision } from "./consensus";
export type RSVP = "Going" | "Invited" | "Declined";
export type Guest = { id: string; name: string; status: RSVP; color: string };
export type Poll = {
  id: string;
  question: string;
  options: { label: string; votes: number }[];
  vote: number | null;
  closed: boolean;
};
export type Post = {
  id: string;
  author: string;
  text: string;
  time: string;
  likes: number;
  liked: boolean;
};
export type Activity = {
  id: string;
  day: string;
  time: string;
  title: string;
  place: string;
  confirmed: boolean;
};
export type Expense = {
  id: string;
  title: string;
  amount: number;
  paidBy: string;
};
export type Task = {
  id: string;
  title: string;
  assignee: string;
  done: boolean;
};
export type Trip = {
  decision?: Decision;
  id: string;
  title: string;
  destination: string;
  dates: string;
  status: RSVP;
  color: string;
  description: string;
  budget: number;
  currency: string;
  guests: Guest[];
  polls: Poll[];
  posts: Post[];
  itinerary: Activity[];
  expenses: Expense[];
  tasks: Task[];
};
export type Thread = {
  id: string;
  name: string;
  color: string;
  kind: "Group" | "Direct";
  messages: { id: string; text: string; author: string; time: string }[];
  unread: number;
};
export type Notice = {
  id: string;
  title: string;
  detail: string;
  read: boolean;
  tripId: string;
};
export type State = {
  trips: Trip[];
  threads: Thread[];
  notices: Notice[];
  profile: { name: string; email: string; bio: string };
};
export const uid = () =>
  globalThis.crypto?.randomUUID?.() ??
  String(Date.now()) + "-" + Math.random().toString(36).slice(2);
export const money = (value: number, currency: string) =>
  new Intl.NumberFormat("en", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
export const now = () =>
  new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
export const createTrip = (
  title: string,
  destination: string,
  dates: string,
  description = "",
): Trip => ({
  id: uid(),
  title,
  destination,
  dates: dates || "Dates to be decided",
  description,
  status: "Going",
  color: "teal",
  budget: 1000,
  currency: "USD",
  guests: [{ id: "me", name: "You", color: "teal", status: "Going" }],
  polls: [],
  posts: [],
  itinerary: [],
  expenses: [],
  tasks: [],
});
const guests: Guest[] = [
  { id: "me", name: "Martin Owino", status: "Going", color: "teal" },
  { id: "s", name: "Sarah Kim", status: "Going", color: "rose" },
  { id: "j", name: "James Brooks", status: "Going", color: "purple" },
  { id: "v", name: "Vanessa Cole", status: "Invited", color: "orange" },
  { id: "a", name: "Adam Reed", status: "Invited", color: "blue" },
];
export const seed: State = {
  profile: {
    name: "Martin Owino",
    email: "martin@example.com",
    bio: "Always up for the next adventure.",
  },
  trips: [
    {
      id: "barcelona",
      title: "Barcelona with friends",
      destination: "Barcelona, Spain",
      dates: "Mar 12 – 16, 2027",
      status: "Invited",
      color: "purple",
      description: "Five days of good food, art and time together.",
      budget: 4200,
      currency: "EUR",
      guests: guests.map((g) =>
        g.id === "me" ? { ...g, status: "Invited" as const } : g,
      ),
      polls: [
        {
          id: "p1",
          question: "Which neighbourhood should we stay in?",
          options: [
            { label: "Gothic Quarter", votes: 2 },
            { label: "Gràcia", votes: 1 },
            { label: "El Born", votes: 0 },
          ],
          vote: null,
          closed: false,
        },
      ],
      posts: [
        {
          id: "po1",
          author: "Sarah Kim",
          text: "Found a few beautiful apartments near the old town. I'll share the shortlist tomorrow!",
          time: "Today",
          likes: 3,
          liked: false,
        },
      ],
      itinerary: [
        {
          id: "a1",
          day: "2027-03-12",
          time: "14:00",
          title: "Check in & settle",
          place: "City centre",
          confirmed: true,
        },
      ],
      expenses: [
        {
          id: "e1",
          title: "Apartment deposit",
          amount: 450,
          paidBy: "Sarah Kim",
        },
      ],
      tasks: [
        {
          id: "t1",
          title: "Shortlist accommodation",
          assignee: "Sarah Kim",
          done: false,
        },
      ],
    },
    {
      id: "forest",
      title: "Cabins & campfires",
      destination: "Nyeri, Kenya",
      dates: "Jan 22 – 24, 2027",
      status: "Going",
      color: "teal",
      description:
        "A slow weekend in the hills, with friends and a little adventure.",
      budget: 600,
      currency: "USD",
      guests,
      polls: [
        {
          id: "p2",
          question: "What should we do on Saturday?",
          options: [
            { label: "Forest hike", votes: 2 },
            { label: "Picnic by the lake", votes: 1 },
            { label: "Stay in and play games", votes: 0 },
          ],
          vote: null,
          closed: false,
        },
      ],
      posts: [
        {
          id: "po2",
          author: "James Brooks",
          text: "I'll bring the board games and a speaker. Anyone have a good playlist?",
          time: "Yesterday",
          likes: 2,
          liked: false,
        },
      ],
      itinerary: [
        {
          id: "a2",
          day: "2027-01-22",
          time: "15:00",
          title: "Arrive at the cabin",
          place: "Nyeri",
          confirmed: true,
        },
        {
          id: "a3",
          day: "2027-01-23",
          time: "09:00",
          title: "Breakfast & forest walk",
          place: "Forest trail",
          confirmed: false,
        },
      ],
      expenses: [
        {
          id: "e2",
          title: "Cabin reservation",
          amount: 240,
          paidBy: "Martin Owino",
        },
      ],
      tasks: [
        {
          id: "t2",
          title: "Bring a speaker",
          assignee: "James Brooks",
          done: true,
        },
      ],
    },
    {
      id: "coast",
      title: "Coast escape",
      destination: "Diani, Kenya",
      dates: "Apr 2 – 5, 2027",
      status: "Going",
      color: "orange",
      description: "Sunshine, sea and a long weekend.",
      budget: 800,
      currency: "USD",
      guests: guests.slice(0, 3),
      polls: [],
      posts: [],
      itinerary: [],
      expenses: [],
      tasks: [],
    },
  ],
  threads: [
    {
      id: "forest",
      name: "Cabins & campfires",
      kind: "Group",
      color: "teal",
      unread: 2,
      messages: [
        {
          id: "m1",
          author: "James Brooks",
          text: "Can everyone make it on Friday afternoon?",
          time: "10:12 AM",
        },
        {
          id: "m2",
          author: "Sarah Kim",
          text: "Yes! I'll bring snacks for the road.",
          time: "10:18 AM",
        },
      ],
    },
    {
      id: "sarah",
      name: "Sarah Kim",
      kind: "Direct",
      color: "rose",
      unread: 1,
      messages: [
        {
          id: "m3",
          author: "Sarah Kim",
          text: "Have you seen the new accommodation options?",
          time: "Yesterday",
        },
      ],
    },
    {
      id: "barcelona",
      name: "Barcelona with friends",
      kind: "Group",
      color: "purple",
      unread: 0,
      messages: [
        {
          id: "m4",
          author: "Vanessa Cole",
          text: "So excited for this trip!",
          time: "Yesterday",
        },
      ],
    },
  ],
  notices: [
    {
      id: "n1",
      title: "You're invited to Barcelona",
      detail: "Sarah invited you to Barcelona with friends.",
      read: false,
      tripId: "barcelona",
    },
    {
      id: "n2",
      title: "New poll in Cabins & campfires",
      detail: "Vote on Saturday's activity.",
      read: false,
      tripId: "forest",
    },
  ],
};

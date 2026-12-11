/**
 * The questions from the original single-page site (tested, founders' voice),
 * rewritten 2026-12-11 (prompt 13) for Property Watch and Lawn Care. The
 * questions about the shelved snow route and the old memberships are gone.
 * `homePage` marks the short list on `/`; `/faq` shows them all.
 *
 * The portal help page picks questions by their exact wording, so keep the
 * `q` text stable when editing an answer.
 */
export type Faq = { q: string; a: string; homePage?: boolean };

export const FAQS: Faq[] = [
  {
    homePage: true,
    q: 'When do you start?',
    a: 'Property Watch can start this week: call us, we look at the place, sort out the keys and start checking. Lawn care starts with the spring cleanup in April 2027. You can reserve either one now and nothing is charged today; your first bill comes after the first month we work.',
  },
  {
    homePage: true,
    q: 'What do you check inside?',
    a: 'The heat is running and the thermostat is holding, and we photograph the reading. The propane level. Every door and window locked and closed. Ceilings, corners, under the sinks and around the water heater for leaks, and the sump if there is one. Anything that looks different from last time gets photographed and mentioned in the report.',
  },
  {
    homePage: true,
    q: 'What happens if you find a problem?',
    a: 'We phone you first, right from the house. If it can’t wait, like no heat, a leak, or propane running low, we call the heating or propane company you’ve told us to use and let them in. You tell us who those are when we set things up, so nobody is hunting for a number when it matters.',
  },
  {
    homePage: true,
    q: 'How often does my insurer need a check?',
    a: 'It depends on your policy, so have a look at it or ask your broker. Most insurers expect someone to check an empty house while you’re away, and some say how often. We come every week or every two weeks and set the schedule to match what yours says. Every visit is dated and photographed, so you have the record if you ever need it.',
  },
  {
    homePage: true,
    q: 'How does billing work?',
    a: 'Monthly, by e-Transfer or card, after the month’s work. For Property Watch you can also pay the season up front, or half now and half later, and it costs a little less. That’s your choice and never required; monthly is always there. Lawn care is billed monthly for the cuts we did. No contract to sign.',
  },
  {
    homePage: true,
    q: 'Do you spray for weeds?',
    a: 'No. Weed and insect control products legally require a licensed exterminator in Ontario, and we stay on the maintenance side of that line. If you need spraying, we’ll point you to a licensed provider.',
  },
  {
    homePage: true,
    q: 'Who will be on my property?',
    a: 'The same one or two people, every time. Everyone carries a current police record check and is covered by our insurance, and you’ll have their names before the first visit.',
  },
  {
    homePage: true,
    q: 'My parents aren’t good with texts.',
    a: 'No problem. The photo report can come to you instead, by email, and we can phone your parents if they’d rather hear it from a person. We’re flexible about how people like to hear from us.',
  },
  {
    q: 'How do keys work?',
    a: 'Give us a key, or put a lockbox by the door and tell us the code. Either is fine. If there’s an alarm, we’d like a code of our own so it’s clear when we come and go. Tell us once about gates, a sticky lock or a door we should use, and we make a note of it.',
  },
  {
    q: 'When exactly do you come?',
    a: 'For Property Watch, every week or every two weeks, on the schedule you pick when we set things up. For lawn care, the spring cleanup is in April, and then we cut as the lawn needs it: weekly when it’s growing hard, less in a dry spell. Cottage owners can have a cut or two before they come up for the summer.',
  },
  {
    q: 'What does a lawn quote involve?',
    a: 'We look first: the satellite photo, then a drive-by, and a walk around if the lawn is tricky. Then we give you one price per cut and one price for the spring cleanup, before you agree to anything. Lawns up here vary a lot, from a flat city lot to a hill down to the water, which is why there’s no price list. The quote is free.',
  },
  {
    q: 'Can you clear the snow?',
    a: 'As an add-on to Property Watch, yes: a blown path to the door and the propane tank, and the end of the driveway cleared, so the propane truck and our next visit can get in. It’s quoted per property. We aren’t offering full snow clearing in town this winter.',
  },
  {
    q: 'How does the referral credit work?',
    a: '$50 off your bill for each neighbour you refer who signs. Just ask them to mention your name when they call.',
  },
  {
    q: 'Is HST extra?',
    a: 'Not at the moment. We’re a small local business and aren’t registered for HST yet, so there’s no HST line on your invoice. If that changes, we’ll tell you in writing before it shows up on a bill.',
  },
  {
    q: 'How do I cancel?',
    a: 'Call or text us. We stop at the end of the month you’re in and you pay for the work already done, nothing more. No retention calls, no hoops, no exit fee. We’d rather part on good terms and have you tell a neighbour we were fair.',
  },
  {
    q: 'Do I need to sign in anywhere?',
    a: 'No. The photo report comes to your email after every visit, with a short text to say it’s there. There’s nothing to download and no password to remember.',
  },
  {
    q: 'What area do you cover?',
    a: 'Homes and cottages in Sault Ste. Marie, on St. Joseph Island, and along Highway 17 in between: Echo Bay, Laird and Desbarats. That goes for Property Watch and for lawn care. If you’re a little outside those lines, call us anyway. If you’re near the route, we can usually make it work.',
  },
  {
    q: 'Can I see your insurance certificate?',
    a: 'Yes, and you should ask. We carry full liability coverage and we’ll email or hand you the certificate before your first visit. Anyone who won’t show you one shouldn’t be in your house.',
  },
  {
    q: 'Do I have to be home?',
    a: 'No. Most of the people we look after are hundreds of kilometres away, which is the point. We work around gates, dogs and parked cars. Tell us once and we make a note of it, and the photo report is how you know we came.',
  },
  {
    q: 'Can my daughter pay while the work happens at my house?',
    a: 'That’s one of the most common arrangements we have. The bill goes to whoever is paying, the checks happen at the house, and the photo report goes to both of you.',
  },
];

export const HOME_FAQS = FAQS.filter((f) => f.homePage);

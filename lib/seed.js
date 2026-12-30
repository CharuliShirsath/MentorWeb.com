'use strict';
// Sample content used the first time the site starts. After that, edit in the admin panel, not here.
const x = (...a) => a.map((text) => ({ text }));
const links = (rows) => rows.map(([label, link, column]) => (column ? { label, link, column } : { label, link }));

module.exports = {
  site: {
    name: 'Your Mentorship', tagline: 'Your tagline here', logo: '',
    description: 'One-to-one mentorship for students, from people who recently sat the same exam.',
    dark: '#14304a', accent: '#1f8580', ctaLabel: 'Apply for mentorship', ctaLink: '/join', announcement: '',
    footerText: 'A mentorship initiative for students preparing for competitive exams.', copyright: '© 2026 Your Mentorship',
  },
  menu: {
    header: links([['Mentorship', '/mentorship'], ['Mentors', '/mentors'], ['Stories', '/stories'], ['Resources', '/resources'], ['Contact', '/contact']]),
    footer: links([
      ['Mentorship', '/mentorship', 'Explore'], ['Mentors', '/mentors', 'Explore'], ['Stories', '/stories', 'Explore'], ['Resources', '/resources', 'Explore'],
      ['Apply', '/join', 'Get involved'], ['Become a mentor', '/become-a-mentor', 'Get involved'], ['About us', '/about', 'Get involved'],
      ['For parents', '/for-parents', 'Before you start'], ['FAQs', '/faqs', 'Before you start'], ['Contact', '/contact', 'Before you start'],
    ]),
  },
  motion: { animate: true, autoplay: true },
  contact: {
    heading: 'Contact us', intro: 'Students, parents and future mentors can all reach us here.', email: 'hello@example.com',
    phone: '', whatsapp: '', address: '', instagram: '', youtube: '', facebook: '', linkedin: '',
  },
  hero: {
    eyebrow: 'Mentorship for exam aspirants', title: 'Talk to someone who sat your exam last year.',
    text: 'We pair each student with one mentor who has recently been through the same preparation.',
    points: x('One mentor, one student', 'Recent exam experience', 'A plan for every week'), note: '',
    secondLabel: 'See how it works', secondLink: '/mentorship', image: '',
    stats: [{ value: '00', label: 'Students mentored' }, { value: '00', label: 'Volunteer mentors' }, { value: '00', label: 'Cities reached' }],
  },
  worries: {
    show: true, heading: 'Have you caught yourself saying this?', intro: 'Most first calls begin with one of these. Each of them can be worked on.',
    items: x('I put in the hours, but my test scores stay where they are.', 'I have five study plans and I follow none of them.', 'One bad week turns into a bad month.', 'Nobody at home knows what this exam is like.'),
  },
  benefits: {
    show: true, heading: 'What a mentor changes', items: [
      { title: 'Your week gets a shape', text: 'You plan the next seven days together, around school, coaching and the chapters you keep avoiding.' },
      { title: 'Mistakes surface early', text: 'Your mentor reads your test papers with you and shows you where the marks are going.' },
      { title: 'Someone notices', text: 'When you go quiet after a poor result, one person will call and ask how you are.' }],
  },
  founder: {
    show: true, photo: '', name: 'Founder name', role: 'Founder', heading: 'Why we started this',
    body: 'Write two or three sentences about yourself here: where you come from, what your own preparation was like, and why you began mentoring.',
    promisesHeading: 'What you can hold us to',
    promises: x('We are clear about cost before you apply', 'We do not sell or share your details', 'We never promise a rank'),
  },
  results: { show: true, heading: 'Student results', items: [] },
  steps: {
    show: true, heading: 'How it works', intro: 'From your application to your weekly calls.', items: [
      { title: 'Apply', time: 'About 3 minutes', text: 'Tell us your class, your exam and what is going wrong.' },
      { title: 'Get matched', time: 'Within a few days', text: 'We call you, then choose a mentor who has faced a similar situation.' },
      { title: 'Meet your mentor', time: 'First call, 45 minutes', text: 'You talk through where you are and leave with a plan for the month.' },
      { title: 'Check in every week', time: 'As long as you need', text: 'You review the week, fix what slipped and plan the next one.' }],
  },
  finalCta: { show: true, heading: 'Tell us where you are stuck.', text: 'We will find you a mentor who has been stuck in the same place.', note: '' },
  mentors: {
    show: true, heading: 'Meet the mentors', intro: 'Every mentor speaks with our team before working with a student.', homeCount: '8',
    items: [1, 2, 3, 4].map((n) => ({ photo: '', name: `Mentor name ${n}`, role: 'Mentor', college: 'College name, City', quote: 'Add a short line of advice from this mentor.' })),
  },
  advisors: {
    show: true, heading: 'Our advisors', intro: 'Experienced people who keep us honest and on track.',
    items: [1, 2, 3].map((n) => ({ photo: '', name: `Advisor name ${n}`, role: 'Advisor', org: 'Organisation, City', credentials: 'First credential\nSecond credential' })),
  },
  programs: {
    show: true, pageHeading: 'How mentorship works', pageIntro: 'We do not teach the syllabus. We help you use your time well, learn from your tests and keep going.',
    heading: 'Choose what fits your year', items: [
      { image: '', title: 'Class 11', text: 'Build steady habits before the pressure starts.', format: 'One call every two weeks', time: 'About 1 hour a week' },
      { image: '', title: 'Class 12', text: 'Balance boards, revision and entrance preparation.', format: 'One call every week', time: 'About 2 hours a week' },
      { image: '', title: 'Repeaters', text: 'Work out what went wrong and rebuild from there.', format: 'One call every week', time: 'About 2 hours a week' }],
  },
  stories: {
    show: true, heading: 'Student stories', intro: 'In their own words, including the hard parts.', homeCount: '3', items: [
      { photo: '', name: 'Student name 1', detail: 'Course, College', quote: 'Add a real quote from this student here, with their permission.', title: 'Sample story: replace this title', slug: 'sample-story',
        body: 'This is a sample story. Replace it with a real one from the admin panel.\n\n## Where it started\n\nDescribe the student\'s situation before mentorship.\n\n## What changed\n\n- The first thing they fixed\n- The second thing they fixed' },
      { photo: '', name: 'Student name 2', detail: 'Course, College', quote: 'Add a real quote from this student here, with their permission.', title: '', body: '', slug: '' },
      { photo: '', name: 'Student name 3', detail: 'Course, College', quote: 'Add a real quote from this student here, with their permission.', title: '', body: '', slug: '' }],
  },
  resources: {
    heading: 'Study resources', intro: 'Plans and guides you can use today. No sign-up needed.', items: [
      { title: 'A weekly plan you can keep', type: 'Template', text: 'Plan around the hours you really have.', file: '', slug: 'weekly-plan',
        body: '## Start with fixed hours\n\nWrite down school, coaching, travel, meals and sleep. What is left is your real study time.\n\n## Fill it in this order\n\n- One slot each day for your weakest subject\n- One slot for revising yesterday\'s work\n- One full test each week, and time to go through it\n\n## Leave a gap\n\nKeep half a day empty. Something will slip, and this is where it goes.' },
      { title: 'How to go through a test paper', type: 'Guide', text: 'Find out where your marks are going.', file: '', slug: 'test-paper-review',
        body: 'Sort every wrong answer into one of three groups.\n\n- **Did not know it.** Go back to the chapter.\n- **Knew it, got it wrong.** Practise ten similar questions.\n- **Ran out of time.** Change the order you attempt the paper in.\n\nThe largest group tells you what to work on this week.' }],
  },
  faqs: {
    show: true, heading: 'Questions and answers', intro: 'If yours is not here, write to us.', homeCount: '5', items: [
      { q: 'What does it cost?', a: 'Write your answer here. Be clear about any fees, or say that there are none.' },
      { q: 'Who are the mentors?', a: 'People who sat the same exam recently. You can see each of them on the Mentors page.' },
      { q: 'How much time will it take?', a: 'One to two hours a week, including the call with your mentor.' },
      { q: 'Can I change my mentor?', a: 'Yes. Tell us and we will match you with someone else.' },
      { q: 'Does this replace coaching?', a: 'No. Mentors help with planning, revision and test practice. They do not teach the syllabus.' }],
  },
  pages: { items: [
    { title: 'About us', slug: 'about', intro: 'Who we are and why we do this.', image: '', extra: 'Advisors',
      body: '## How it began\n\nTell your story here.\n\n## What we believe\n\n- Honest advice comes before good news\n- The student makes the decisions\n- A few students guided well is better than many guided badly' },
    { title: 'For parents', slug: 'for-parents', intro: 'What your child will be doing, and with whom.', image: '', extra: 'FAQs',
      body: '## What we do\n\n- Match your child with one mentor\n- Help them plan each week\n- Go through their test papers with them\n\n## Safety\n\nDescribe how you check mentors and how parents can reach you.' },
    { title: 'Become a mentor', slug: 'become-a-mentor', intro: 'A few hours of your month can change how a student spends their year.', image: '', extra: 'Nothing',
      body: '## What we ask\n\n- One student at a time\n- One call of 30 to 45 minutes each week or fortnight\n- A short conversation with our team before you begin\n\n## How to apply\n\n[Write to us](/contact) with your name, college, year and the subjects you can guide.' }],
  },
  join: {
    heading: 'Apply for mentorship', intro: 'It takes about three minutes. There are no wrong answers.',
    stages: x('Class 11 student', 'Class 12 student', 'Repeater', 'Parent applying for a child'),
    topics: x('Physics', 'Chemistry', 'Biology', 'Maths', 'Planning and consistency'),
    consent: 'You may contact me about this application. If I am under 18, my parent or guardian knows I am applying.',
    submitLabel: 'Send application', thanks: 'We have your application. Someone from our team will contact you on the number you gave.',
    nextHeading: 'What happens next',
    next: [{ title: 'We read it', text: 'A person reads every application.' }, { title: 'We call you', text: 'A short call to understand your situation.' }, { title: 'You meet your mentor', text: 'You make a plan together on the first call.' }],
  },
};

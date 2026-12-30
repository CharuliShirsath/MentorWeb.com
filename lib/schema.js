'use strict';
// Describes everything that can be edited. The admin panel builds its forms from this file,
// and the server uses it to check whatever is saved.
const t = (key, label, help) => ({ key, label, type: 'text', help });
const long = (key, label, help) => ({ key, label, type: 'long', help });
const link = (key, label, help) => ({ key, label, type: 'link', help: help || 'A page on this site such as /join, or a full https:// address' });
const image = (key, label, help) => ({ key, label, type: 'image', help });
const file = (key, label, help) => ({ key, label, type: 'file', help });
const show = (label) => ({ key: 'show', label: label || 'Show this section on the home page', type: 'bool' });
const list = (key, label, item, fields, help) => ({ key, label, type: 'list', item, fields, help });
const select = (key, label, options, help) => ({ key, label, type: 'select', options, help });
const FORMAT = 'Leave an empty line between paragraphs. Start a line with "## " for a heading or "- " for a bullet. **bold** and [link text](https://...) also work.';

module.exports = [
  { key: 'site', group: 'General', title: 'Brand and colours', path: '/', fields: [
    t('name', 'Website name'),
    t('tagline', 'Tagline', 'Small line shown under the name in the footer'),
    image('logo', 'Logo', 'Square PNG works best. Without one, the first letter of the name is used.'),
    long('description', 'Description for Google and link previews'),
    { key: 'dark', label: 'Dark colour (header, hero, footer)', type: 'color' },
    { key: 'accent', label: 'Accent colour (buttons, highlights)', type: 'color' },
    t('ctaLabel', 'Main button text'),
    link('ctaLink', 'Main button link'),
    t('announcement', 'Announcement bar', 'Shown at the very top of every page. Leave empty to hide it.'),
    long('footerText', 'Footer text'),
    t('copyright', 'Copyright line'),
  ] },
  { key: 'menu', group: 'General', title: 'Menus', path: '/', fields: [
    list('header', 'Top menu', 'Link', [t('label', 'Text'), link('link', 'Link')], 'Four or five links fit best.'),
    list('footer', 'Footer links', 'Link', [t('label', 'Text'), link('link', 'Link'),
      select('column', 'Column', ['Explore', 'Get involved', 'Before you start'])]),
  ] },
  { key: 'motion', group: 'General', title: 'Animations', path: '/', fields: [
    { key: 'animate', label: 'Show animations', type: 'bool' },
    { key: 'autoplay', label: 'Slide mentor and story cards automatically', type: 'bool' },
  ] },
  { key: 'contact', group: 'General', title: 'Contact details', path: '/contact', fields: [
    t('heading', 'Contact page heading'),
    long('intro', 'Contact page introduction'),
    t('email', 'Email'),
    t('phone', 'Phone'),
    t('whatsapp', 'WhatsApp number', 'With country code, digits only, for example 919876543210'),
    long('address', 'Address'),
    link('instagram', 'Instagram link', 'Full https:// address'),
    link('youtube', 'YouTube link', 'Full https:// address'),
    link('facebook', 'Facebook link', 'Full https:// address'),
    link('linkedin', 'LinkedIn link', 'Full https:// address'),
  ] },

  { key: 'hero', group: 'Home page', title: 'Top banner and numbers', path: '/', fields: [
    t('eyebrow', 'Small line above the heading'),
    t('title', 'Main heading'),
    long('text', 'Introduction'),
    list('points', 'Key points', 'Point', [t('text', 'Text')]),
    t('note', 'Small note'),
    t('secondLabel', 'Second button text'),
    link('secondLink', 'Second button link'),
    image('image', 'Banner photo', 'Wide photo, about 1600 × 800, or an animated GIF. Without one, an animated drawing is shown.'),
    list('stats', 'Numbers', 'Number', [t('value', 'Number'), t('label', 'What it counts')], 'Use only figures you can back up.'),
  ] },
  { key: 'worries', group: 'Home page', title: 'Common worries', path: '/', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'),
    list('items', 'Worries', 'Worry', [long('text', 'Text')]),
  ] },
  { key: 'benefits', group: 'Home page', title: 'Benefits', path: '/', fields: [
    show(), t('heading', 'Heading'),
    list('items', 'Benefits', 'Benefit', [t('title', 'Title'), long('text', 'Text')]),
  ] },
  { key: 'founder', group: 'Home page', title: 'Founder and promises', path: '/', fields: [
    show(),
    image('photo', 'Photo', 'Portrait photo, about 800 × 1000'),
    t('name', 'Name'), t('role', 'Role'), t('heading', 'Heading'), long('body', 'Text', FORMAT),
    t('promisesHeading', 'Promises heading'),
    list('promises', 'Promises', 'Promise', [t('text', 'Text')]),
  ] },
  { key: 'results', group: 'Home page', title: 'Results photos', path: '/', fields: [
    show(), t('heading', 'Heading'),
    list('items', 'Photos', 'Photo', [image('image', 'Photo'), t('caption', 'Caption')], 'The section stays hidden until you add a photo. Get each student\'s permission first.'),
  ] },
  { key: 'steps', group: 'Home page', title: 'How it works', path: '/mentorship', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'),
    list('items', 'Steps', 'Step', [t('title', 'Title'), t('time', 'Time needed'), long('text', 'Text')]),
  ] },
  { key: 'finalCta', group: 'Home page', title: 'Closing banner', path: '/', fields: [
    show('Show this banner at the bottom of pages'), t('heading', 'Heading'), long('text', 'Text'), t('note', 'Small note'),
  ] },

  { key: 'mentors', group: 'Your data', title: 'Mentors', path: '/mentors', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'), t('homeCount', 'How many to show on the home page'),
    list('items', 'Mentors', 'Mentor', [image('photo', 'Photo', 'Square works best'), t('name', 'Name'), t('role', 'Role'), t('college', 'College or workplace'), long('quote', 'Quote')]),
  ] },
  { key: 'advisors', group: 'Your data', title: 'Advisors', path: '/about', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'),
    list('items', 'Advisors', 'Advisor', [image('photo', 'Photo'), t('name', 'Name'), t('role', 'Role'), t('org', 'Organisation'), long('credentials', 'Credentials', 'One per line')]),
  ] },
  { key: 'programs', group: 'Your data', title: 'Programs', path: '/mentorship', fields: [
    show(), t('pageHeading', 'Mentorship page heading'), long('pageIntro', 'Mentorship page introduction'),
    t('heading', 'Programs heading'),
    list('items', 'Programs', 'Program', [image('image', 'Photo'), t('title', 'Title'), long('text', 'Who it is for'), t('format', 'Format'), t('time', 'Time commitment')]),
  ] },
  { key: 'stories', group: 'Your data', title: 'Student stories', path: '/stories', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'), t('homeCount', 'How many to show on the home page'),
    list('items', 'Stories', 'Story', [image('photo', 'Photo'), t('name', 'Name'), t('detail', 'Detail', 'For example: 2nd year MBBS'), long('quote', 'Short quote'),
      t('title', 'Full story title'), long('body', 'Full story', FORMAT + ' Leave empty to show only the quote.'), t('slug', 'Web address', 'Filled in for you if left empty')]),
  ] },
  { key: 'resources', group: 'Your data', title: 'Resources', path: '/resources', fields: [
    t('heading', 'Heading'), long('intro', 'Introduction'),
    list('items', 'Resources', 'Resource', [t('title', 'Title'), t('type', 'Type', 'For example: Guide, Template'), long('text', 'Short description'),
      long('body', 'Article', FORMAT), file('file', 'PDF to download'), t('slug', 'Web address', 'Filled in for you if left empty')]),
  ] },
  { key: 'faqs', group: 'Your data', title: 'FAQs', path: '/faqs', fields: [
    show(), t('heading', 'Heading'), long('intro', 'Introduction'), t('homeCount', 'How many to show on the home page'),
    list('items', 'Questions', 'Question', [t('q', 'Question'), long('a', 'Answer')]),
  ] },
  { key: 'pages', group: 'Your data', title: 'Other pages', path: '/about', fields: [
    list('items', 'Pages', 'Page', [t('title', 'Heading'), t('slug', 'Web address', 'For example "about" gives /about. Filled in for you if left empty.'), long('intro', 'Introduction'), image('image', 'Photo'),
      long('body', 'Text', FORMAT), select('extra', 'Also show below the text', ['Nothing', 'Advisors', 'FAQs'])], 'To make a new page easy to find, add its address under Menus.'),
  ] },
  { key: 'join', group: 'Your data', title: 'Application form', path: '/join', fields: [
    t('heading', 'Heading'), long('intro', 'Introduction'),
    list('stages', 'Choices for "I am a"', 'Choice', [t('text', 'Text')]),
    list('topics', 'Choices for "Where do you need help?"', 'Choice', [t('text', 'Text')]),
    t('consent', 'Consent checkbox text'), t('submitLabel', 'Submit button text'), long('thanks', 'Message after submitting'),
    t('nextHeading', 'What happens next heading'),
    list('next', 'What happens next', 'Step', [t('title', 'Title'), long('text', 'Text')]),
  ] },
];

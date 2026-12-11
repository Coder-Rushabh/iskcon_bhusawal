import React from 'react';
import { Link } from 'react-router-dom';

// Keep this date in step with POLICY_VERSION in infra/src/index.mjs.
const LAST_UPDATED = 'December 11, 2026';

const CONTACT = {
  name: 'Sri Sri Radha Murlidhar Temple - ISKCON Bhusawal',
  address: 'Near Roop Darshan Photo Studio, Ram Mandir Ward, Bhusawal - 425201, Maharashtra, India',
  phones: '+91 90112 19587, +91 77670 43798',
  email: 'infoiskcon.bhusawal@gmail.com',
};

// Every outside service that receives personal data from this website.
const PROVIDERS = [
  ['Amazon Web Services (Mumbai, India)', 'Stores yatra accounts and bookings; sends SMS confirmations when SMS is used.'],
  ['Meta (WhatsApp Business)', 'Sends your yatra payment confirmation on WhatsApp, to the mobile number you registered.'],
  ['Razorpay', 'Processes online donations. Razorpay collects your payment details directly; we never see your card, UPI PIN or bank login.'],
  ['Google (Forms)', 'Receives registrations for some events, such as Parivartan, when you submit the form on that page.'],
  ['Google (Fonts, YouTube)', 'Fonts load on every page; video pages show YouTube thumbnails and players. Google receives your IP address and browser details when these load.'],
  ['Website hosting provider', 'Serves the website and keeps standard server logs (IP address, browser, pages requested) for security.'],
];

function Section({ title, children }) {
  return (
    <div className="mb-9">
      <h2 className="text-3xl text-[#c2410c] font-semibold mb-5 pb-3 border-b-2 border-[#ffe8d6]">{title}</h2>
      {children}
    </div>
  );
}

const H3 = ({ children }) => <h3 className="text-xl text-[#9a3412] font-semibold mt-5 mb-3">{children}</h3>;
const P = ({ children }) => <p className="mb-4">{children}</p>;
const List = ({ children }) => <ul className="list-disc ml-8 mb-4">{children}</ul>;
const Li = ({ label, children }) => (
  <li className="mb-2">
    {label && <span className="font-semibold">{label}: </span>}
    {children}
  </li>
);

const PrivacyPolicy = () => {
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#fff5f0] to-[#ffe8d6] font-sans text-gray-800 leading-relaxed">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-gradient-to-r from-[#c2410c] to-[#b45309] text-white py-10 text-center rounded-2xl shadow-lg shadow-orange-300/30 mb-10">
          <div className="text-4xl mb-4" aria-hidden="true">🕉️</div>
          <h1 className="text-4xl font-bold mb-2">Privacy Policy</h1>
          <p className="text-lg">{CONTACT.name}</p>
          <p className="text-sm mt-2">Last updated: {LAST_UPDATED}</p>
        </div>

        <div className="bg-white p-8 md:p-10 rounded-2xl shadow-xl mb-8">
          <Section title="Who We Are">
            <P>
              This website is run by {CONTACT.name} ("ISKCON Bhusawal", "we", "us"). This policy explains what personal
              information the website collects, why, who it is shared with, how long it is kept, and the rights you have
              under India's Digital Personal Data Protection Act, 2023. We are responsible for your information as the
              "Data Fiduciary" under that Act.
            </P>
            <div className="bg-gradient-to-r from-[#fff5f0] to-[#ffe8d6] p-5 border-l-4 border-[#c2410c] rounded-lg my-5">
              <p className="font-semibold">
                In short: we collect only what we need to run temple programs, yatras and donations. We do not sell your
                information, show advertising, use analytics or tracking cookies, or use your information to train AI
                models.
              </p>
            </div>
          </Section>

          <Section title="What We Collect">
            <H3>When you simply browse the website</H3>
            <List>
              <Li label="No analytics or tracking">
                We do not use analytics, advertising pixels or tracking cookies, and the website sets no cookies of its own.
              </Li>
              <Li label="Storage in your browser">
                If you log in for a yatra, your login is kept in your browser's local storage so you stay logged in. Your
                language choice is kept the same way. This stays on your device and is removed when you log out or clear
                your browser data.
              </Li>
              <Li label="Content from other services">
                Pages load fonts from Google, the Razorpay payment script, and, on video pages, content from YouTube. These
                services receive your IP address and browser details when the page loads (see "Who We Share It With").
              </Li>
            </List>

            <H3>When you register for a yatra</H3>
            <List>
              <Li label="Your account">
                Name, mobile number, city and a password. The password is stored only as a one-way scrambled code (hash);
                nobody, including us, can read it.
              </Li>
              <Li label="Your booking">
                For each person travelling: name, age and gender. Also your payment mode (UPI or cash), your UPI
                transaction reference number if you pay by UPI, the counsellor you choose, and any note you add.
              </Li>
              <Li label="Why we need it">
                Age sets the fare (infant, child or adult); gender is used to arrange accommodation; your mobile number is
                your login and is where we send your payment confirmation; the transaction reference lets your counsellor
                match your payment.
              </Li>
              <Li label="Consent record">The date you accepted this policy and our Terms, and which version you accepted.</Li>
            </List>

            <H3>When you donate online</H3>
            <P>
              Online donations are processed by Razorpay. Razorpay collects your contact and payment details in its own
              checkout window under{' '}
              <a href="https://razorpay.com/privacy/" target="_blank" rel="noopener noreferrer" className="text-[#c2410c] underline">
                Razorpay's privacy policy
              </a>
              . We receive the amount, the payment reference and the contact details you gave Razorpay, so that we can
              issue receipts and keep the financial records the law requires.
            </P>

            <H3>When you fill in an event form or contact us</H3>
            <P>
              Some event pages send the details you enter (for example name, date of birth, mobile number and education)
              to a Google Form run by the temple. If you contact us by WhatsApp, phone or email, we receive whatever you
              send us.
            </P>
          </Section>

          <Section title="How We Use It">
            <List>
              <Li>To manage yatra registrations, fares, accommodation and payment confirmation.</Li>
              <Li>To process donations and issue receipts.</Li>
              <Li>To organise the programs and events you register for, and to reply when you contact us.</Li>
              <Li>To keep the website and your account secure (for example, locking an account after repeated wrong passwords).</Li>
            </List>
            <P>
              We send you messages only about something you registered for or asked us about, such as your yatra payment
              confirmation. We do not send marketing messages from this website. If we ever want to, we will ask for your
              separate consent first, and every such message will tell you how to stop them.
            </P>
          </Section>

          <Section title="Who We Share It With">
            <H3>Temple counsellors</H3>
            <P>
              Yatra bookings can be seen by the temple's yatra counsellors, who must log in to see them. They use this
              information only to organise the yatra and verify payments.
            </P>
            <H3>Service providers</H3>
            <P>These services process personal information for us, only for the purposes described above:</P>
            <div className="overflow-x-auto mb-4">
              <table className="w-full text-left text-sm border border-[#ffe8d6]">
                <thead className="bg-[#fff5f0]">
                  <tr>
                    <th scope="col" className="p-3 font-semibold">Provider</th>
                    <th scope="col" className="p-3 font-semibold">What it does</th>
                  </tr>
                </thead>
                <tbody>
                  {PROVIDERS.map(([name, use]) => (
                    <tr key={name} className="border-t border-[#ffe8d6] align-top">
                      <td className="p-3 font-medium whitespace-nowrap">{name}</td>
                      <td className="p-3">{use}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <H3>When the law requires it</H3>
            <P>We may disclose information when required by law, a court order or a government authority.</P>
            <P>We never sell or rent your personal information.</P>
          </Section>

          <Section title="Where It Is Stored and How It Is Protected">
            <List>
              <Li>Yatra accounts and bookings are stored with Amazon Web Services in Mumbai, India, encrypted at rest.</Li>
              <Li>All traffic to the website and the registration service is encrypted (HTTPS).</Li>
              <Li>Passwords are stored only as one-way hashes, and accounts lock for 15 minutes after 5 wrong passwords.</Li>
              <Li>Only logged-in counsellors can see bookings.</Li>
            </List>
            <P>No system is perfectly secure. If a breach affects your information, we will inform you and the authorities as the law requires.</P>
          </Section>

          <Section title="How Long We Keep It">
            <List>
              <Li label="Yatra account and bookings">
                Kept so that you can register for future yatras without signing up again, until you ask us to delete them.
              </Li>
              <Li label="Payment and donation records">
                Kept for as long as Indian tax and accounting law requires, even if you ask us to delete your account.
              </Li>
              <Li label="Server logs">Deleted automatically after 30 days.</Li>
              <Li label="Backups">
                Our database keeps rolling backups for up to 35 days, so deleted information disappears from backups within
                35 days.
              </Li>
            </List>
          </Section>

          <Section title="Your Rights">
            <P>Under the Digital Personal Data Protection Act, 2023, you can:</P>
            <List>
              <Li label="Access">Ask for a summary of the personal information we hold about you and who we have shared it with.</Li>
              <Li label="Correct">Ask us to correct or complete anything inaccurate.</Li>
              <Li label="Delete">Ask us to delete your account, bookings and other information (except records the law requires us to keep).</Li>
              <Li label="Withdraw consent">Withdraw your consent at any time. This does not affect anything done before you withdrew.</Li>
              <Li label="Nominate">Nominate someone to exercise these rights for you if you die or become unable to.</Li>
              <Li label="Complain">Raise a grievance with us, and if you are not satisfied, complain to the Data Protection Board of India.</Li>
            </List>
            <P>
              To do any of these, email <a href={`mailto:${CONTACT.email}`} className="text-[#c2410c] underline">{CONTACT.email}</a>{' '}
              or call us, with the mobile number you registered. We may need to confirm it is you before acting. We will
              respond within the time the law allows.
            </P>
          </Section>

          <Section title="Children">
            <P>
              Under Indian law, anyone under 18 is a child. A child should not create an account themselves. When a parent or
              guardian registers children for a yatra, the parent or guardian provides the child's name, age and gender and
              consents on the child's behalf. We use children's information only to organise the yatra or program, and never
              to track or target them. If you believe a child has given us information without a parent's consent, contact
              us and we will delete it.
            </P>
          </Section>

          <Section title="Changes to This Policy">
            <P>
              If we change this policy, we will update this page and the "Last updated" date above. If a change affects how
              we use information you have already given us, we will ask for your consent again where the law requires.
            </P>
          </Section>

          <div className="bg-[#fff5f0] p-6 rounded-xl border border-[#ffe8d6]">
            <h2 className="text-xl text-[#9a3412] font-semibold mb-3">Contact and Grievances</h2>
            <p className="mb-2"><strong>{CONTACT.name}</strong></p>
            <p className="mb-2">{CONTACT.address}</p>
            <p className="mb-2"><strong>Phone:</strong> {CONTACT.phones}</p>
            <p className="mb-2">
              <strong>Email:</strong>{' '}
              <a href={`mailto:${CONTACT.email}`} className="text-[#c2410c] underline">{CONTACT.email}</a>
            </p>
            <p className="mt-4 text-sm">
              See also our <Link to="/terms-n-conditions" className="text-[#c2410c] underline">Terms and Conditions</Link>.
            </p>
          </div>
        </div>

        <div className="text-center text-[#9a3412] italic py-4">
          <p>Hare Krishna Hare Krishna Krishna Krishna Hare Hare<br />
          Hare Rama Hare Rama Rama Rama Hare Hare</p>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;

import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy policy" };

const CONTACT_EMAIL = "trlives1@gmail.com";
const LAST_UPDATED = "January 1, 2027";

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-6">
      <h2 className="mb-2 text-lg font-semibold text-[#38003c] dark:text-gray-100">
        {title}
      </h2>
      <div className="flex flex-col gap-2">{children}</div>
    </section>
  );
}

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-gray-100 p-4 md:p-8 dark:bg-gray-950/30">
      <article className="mx-auto max-w-2xl rounded-lg bg-white p-6 text-sm leading-relaxed text-gray-700 shadow-md md:p-8 dark:bg-gray-800 dark:text-gray-300">
        <h1 className="text-2xl font-bold text-[#38003c] dark:text-gray-100">
          Privacy policy
        </h1>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Last updated {LAST_UPDATED}
        </p>
        <p className="mt-4">
          EU Football Stats shows fixtures, results, tables and team statistics
          for European football. You can use it without an account. This page
          explains what is stored if you sign in.
        </p>

        <Section title="What we collect">
          <p>
            <strong>From Google, when you sign in:</strong> your name, email
            address, profile picture link and Google account ID. We never see
            your Google password, and we don&apos;t ask for access to anything
            else in your Google account.
          </p>
          <p>
            <strong>What you save here:</strong> your favorite teams and
            leagues and, if you play Pick &apos;em, your username, your picks
            and whether they were right.
          </p>
          <p>
            <strong>Technical records:</strong> your sign-in sessions and our
            server logs can include your IP address, browser type, the pages or
            data requested, and an account ID.
          </p>
        </Section>

        <Section title="What other people can see">
          <p>
            Your Pick &apos;em username and picks are public. Anyone can see
            them, even without an account, so choose a username you&apos;re
            happy to share. We don&apos;t show other people your name, email
            address, profile picture or favorites.
          </p>
        </Section>

        <Section title="How we use it">
          <p>
            To sign you in, show your favorites, run Pick &apos;em, keep the
            site working and secure, and fix problems. We don&apos;t sell your information, use
            it for advertising, or use it to train AI models.
          </p>
          <p>
            Our use of information received from Google follows the Google API
            Services User Data Policy, including its Limited Use requirements.
          </p>
        </Section>

        <Section title="Cookies">
          <p>
            Signing in sets cookies that keep you signed in on that device. They
            are removed when you sign out.
          </p>
        </Section>

        <Section title="Who processes it">
          <p>
            These companies run parts of the site for us: Google (sign-in),
            Supabase (accounts and database), Vercel (website hosting), Amazon
            Web Services (API hosting) and Grafana Labs (server logs and
            monitoring).
          </p>
        </Section>

        <Section title="How long we keep it">
          <p>
            Your account, favorites, username and picks are kept until you ask
            us to delete them. Server logs are kept for a limited time.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can remove favorites and change your username at any time. You
            can change or remove a pick until its match kicks off. To get a copy of your
            information, or to delete your account and everything saved with it,
            email{" "}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-[#38003c] underline underline-offset-2 dark:text-indigo-300"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="Changes">
          <p>
            If this policy changes, we&apos;ll update this page and the date at
            the top.
          </p>
        </Section>
      </article>
    </main>
  );
}

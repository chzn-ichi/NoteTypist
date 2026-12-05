# NoteTypist

**Type to Learn. Learn to Type.**

**Live site: https://notetypist.vercel.app/**

Practice touch-typing by retyping your own study notes. Upload a lesson, let AI turn it into short typeable paragraphs, and learn the material while you build your typing speed.

> A hobby project, built for fun and learning. Works best on a computer with a keyboard.

## What it does

- **Typing practice.** Live speed and accuracy, the keys you miss most, and two error modes: fix every mistake to continue, or keep going and correct later.
- **Notes from your own material.** Paste text or upload a PDF, Word (.docx) or text file. Files are read in your browser, so the original never leaves your computer.
- **Made to fit your time.** Choose minutes per part and a detail level (Brief, Standard, Thorough). Parts are sized to your own typing speed, measured from your recent sessions.
- **Built for exams.** AI first plans the parts and lists the key terms, definitions and numbers in each. Then it writes plain paragraphs (no bullets or special symbols, so everything is typeable) and checks that the key items are covered.
- **Review before saving.** Preview, edit and rewrite any part.
- **Progress tracking.** Saved note sets with a segmented progress bar, typing history and stats.
- **Public library.** Share a set (off by default), search other students' notes, copy them to your own account, or report them. Copies cannot be shared again.
- **Accounts.** Email and password (with emailed reset codes), or Google sign-in.
- **Design.** Soft neobrutalism with a calm typing screen, in light and dark themes.

## Tech stack

- [Next.js](https://nextjs.org) 16 (App Router, Cache Components), React 19, TypeScript
- [Tailwind CSS](https://tailwindcss.com) v4
- [Supabase](https://supabase.com): Postgres, Auth, and Row Level Security
- [Gemini API](https://ai.google.dev) through `@google/genai`, behind one wrapper so providers can be swapped
- [pdf.js](https://mozilla.github.io/pdf.js/) and [mammoth](https://github.com/mwilliamson/mammoth.js) for reading files in the browser
- [Zod](https://zod.dev) for checking AI output
- GitHub Actions for a daily Supabase keep-alive

Everything runs on free tiers.

## Getting started

### Requirements

- Node.js (LTS) and Git
- A free [Supabase](https://supabase.com) project
- A free Gemini API key from [Google AI Studio](https://aistudio.google.com)
- Optional: a Google OAuth client, for Google sign-in

### Setup

1. Clone the repository and install the dependencies:

   ```bash
   git clone https://github.com/YOUR-USERNAME/notetypist.git
   cd notetypist
   npm install
   ```

2. Create a file named `.env.local` in the project root:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=your-project-url
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
   GEMINI_API_KEY=your-gemini-key
   GEMINI_MODEL=gemini-3.1-flash-lite
   GEMINI_FALLBACK_MODEL=gemini-3.5-flash-lite
   ```

   | Variable | What it is |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key (safe for the browser) |
   | `GEMINI_API_KEY` | Server-only. Never prefix it with `NEXT_PUBLIC_` |
   | `GEMINI_MODEL` | Main model. Google retires models often, so check AI Studio |
   | `GEMINI_FALLBACK_MODEL` | Optional backup model, used if the main one is busy |

3. Set up the database. Run the SQL in `supabase/schema.sql` in the Supabase **SQL Editor**. It creates the tables, the Row Level Security rules, the copy function and the report system.

4. Configure Supabase Auth:
   - Turn on the **Email** provider. For local testing you can turn off "Confirm email".
   - Optional: enable **Google** (see the [Supabase guide](https://supabase.com/docs/guides/auth/social-login/auth-google)).
   - Under **URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/**` as a redirect URL.

5. Start the app:

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000). Use `localhost`, not the network address, so login redirects match.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Run the production build |
| `npm run lint` | Check the code |

`dev` and `build` first copy the PDF.js worker file into `public/`. That copy is generated and not committed.

## Project structure

```
app/              pages and API routes (library, notes, history, login, rules, api/...)
components/       UI pieces
hooks/            the typing engine and other reusable logic
lib/
  ai/             the Gemini wrapper and prompts
  notes/          settings and types
  supabase/       browser and server clients
  text/           cleaning, chunking, file reading, typeable-text rules
scripts/          build helpers
.github/          the keep-alive workflow
```

## How the notes are made

1. The text is cleaned (page numbers, bullet symbols) and cut into numbered chunks.
2. AI outlines the parts and lists the key items for each. The answer is validated, and the part ranges are rebuilt in code, so a bad answer can never leave gaps.
3. Each part is written from its own slice of the source.
4. The result is made keyboard-safe (curly quotes, dashes, accents and symbols are replaced or removed).
5. Coverage of the key items is estimated, with one repair attempt if it is low.

## Security and privacy

- Row Level Security protects every table, and users can only change what they own.
- Secrets stay on the server. Only the publishable Supabase key reaches the browser.
- Uploaded documents are treated as data, never as instructions, to guard against prompt injection.
- Only generated notes can be shared. The original upload is never stored.
- On the Gemini free tier, content sent to the API may be used by Google to improve its products. Do not use private or sensitive material.
- See the [privacy policy](https://notetypist.vercel.app/privacy), the [terms of use](https://notetypist.vercel.app/terms) and the [community rules](https://notetypist.vercel.app/rules).

## Deployment

The site runs on [Vercel](https://vercel.com) (free Hobby plan) and deploys automatically on every push to `main`. In Vercel, set the same environment variables as in `.env.local`. After the first deploy, add the live address to Supabase (**Authentication > URL Configuration**: Site URL and Redirect URLs) and to the Google OAuth client's authorized origins. Password reset codes are sent through Brevo, set up as custom SMTP in Supabase.

## Known limitations

- Scanned PDFs and photos have no text to read yet. Tables and images are skipped.
- Documents are limited to 40,000 characters.
- There is no daily usage limit yet.
- English is the focus language.

## Roadmap

- Recall quizzes and spaced repetition
- OCR for scanned notes
- Collections in the public library

## License

Not chosen yet. Add a `LICENSE` file before accepting contributions.
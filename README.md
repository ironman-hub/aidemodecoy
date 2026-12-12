# GLUMA demo: Breezy and Nana, live AI teachers

A demo of GLUMA School. A child opens the link on a phone, tablet, laptop or smart TV and taps **Get started**. After entering the demo code, they choose Breezy or Nana, and the teacher teaches the Grade 3 lesson "Identity: Family Tree" out loud.

At any moment the child can tap **Prompt (voice or chat)** and ask a question, by speaking or by typing. The teacher answers out loud, then carries on teaching from where it stopped. Speed can be set to Slow, Normal or Fast.

- **Voices and voice input:** ElevenLabs
- **Answers:** Claude (Anthropic)
- **Hosting:** Vercel

API keys are stored in Vercel and never in this code.

## What's in this folder

| Path | What it does |
|---|---|
| `public/index.html` | The website: landing page, demo-code screen and classroom |
| `public/*.png, *.webp` | Logo and teacher images |
| `api/lesson.js` | Sends the lesson outline. It checks the demo code first |
| `api/tts.js` | Speaks each lesson line in the teacher's voice, with word timings for lip-sync. Each line is cached by Vercel after the first time it's spoken |
| `api/ask.js` | Sends the child's question to Claude, then speaks the answer |
| `api/stt.js` | Turns the child's spoken question into text |
| `api/_lib.js` | The lesson text, the voices and shared helpers |
| `vercel.json` | Lets each server function run for up to 60 seconds |
| `.env.example` | The list of settings you add in Vercel |

## Launch it (about 15 minutes)

### 1. Get your two API keys

1. **Claude:** go to console.anthropic.com. Create an account, add a little credit, then go to **API keys** and choose **Create key**. Copy the key.
2. **ElevenLabs:** go to elevenlabs.io and create an account. Open your profile and go to **API keys**, then create a key with access to Text to Speech and Speech to Text. Copy the key.

Keep both keys private. Don't paste them into chats, emails or GitHub.

### 2. Put the code on GitHub

1. Sign in to github.com. Choose **New repository**, name it `gluma-demo`, select **Private**, then choose **Create repository**.
2. On the next page, click **uploading an existing file**.
3. Unzip `gluma-demo.zip`. Drag **everything inside** the `gluma-demo` folder into the upload box: the `api` and `public` folders, `package.json`, `vercel.json`, `README.md`, `.env.example` and `.gitignore`.
4. Click **Commit changes**.

### 3. Deploy on Vercel

1. Sign in to vercel.com. Choose **Add New**, then **Project**, and import `gluma-demo` from GitHub.
2. Set **Framework Preset** to **Other**. Leave the build settings empty.
3. Open **Environment Variables** and add these three:
   - `ANTHROPIC_API_KEY`: your Claude key
   - `ELEVENLABS_API_KEY`: your ElevenLabs key
   - `DEMO_CODE`: any code you choose, for example `GLUMA2026`
4. Click **Deploy**. When it finishes, Vercel gives you a link like `https://gluma-demo.vercel.app`.

### 4. Try it

1. Open the link on your phone, tablet, laptop or TV.
2. Tap **Get started**, enter your demo code, then press **AI Teach me**.
3. Tap **Prompt** and ask "What is a cousin?". The teacher answers, then carries on with the lesson.

The first time each lesson line is spoken, it takes a second or two to create. After that it's cached and starts instantly for everyone.

## Change the voices

The defaults are two built-in ElevenLabs voices: **George** (male, for Breezy) and **Alice** (female, for Nana).

To use different voices, for example African-accented English:

1. In ElevenLabs, open the **Voice Library** and pick a voice.
2. Add it to your voices, then copy its **Voice ID**.
3. In Vercel, add `VOICE_BREEZY` and/or `VOICE_NANA` with that ID.
4. Go to **Deployments**, then choose **Redeploy**.

## Costs and safety

- **Lesson lines** are created once per teacher and then cached, so replaying the lesson costs almost nothing.
- **Each question** uses a little Claude credit and a little ElevenLabs credit, for both the answer voice and the speech-to-text.
- **Spending limits:** set a monthly limit in the Anthropic console, and watch your credits in ElevenLabs.
- **Cutting off access:** change `DEMO_CODE` in Vercel and redeploy. Anyone using the old code is locked out.

## Devices

- **Phones, tablets and laptops:** voice questions work in Chrome, Edge and Safari. The browser asks for microphone permission the first time.
- **Smart TVs:** TVs rarely have a microphone, so children type with the TV's on-screen keyboard or tap the ready-made question buttons.
- **iPhone and iPad:** tap **AI Teach me** once to start the sound. iOS needs that first tap before it plays audio.

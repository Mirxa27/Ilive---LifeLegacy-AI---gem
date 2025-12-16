<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# I-Live: LifeLegacy AI

An innovative app designed to help individuals document their life experiences, values, morals, and personal philosophies. This unique platform leverages advanced AI to create personalized avatars that reflect the user's essence, enabling their legacy to continue during their lifetime and even after their passing.

## Key Features

- **Life Documentation**: Record videos, write diaries, and share pivotal life events
- **AI Training Model**: Create a digital avatar that mirrors your personality and values
- **Customizable Avatars**: Design avatars that reflect your true self
- **Privacy Controls**: Control who can view your content
- **Interactive Legacy**: Loved ones can interact with your AI avatar
- **Memory Capsules**: Create time-locked messages for future generations

## Run Locally

**Prerequisites:** Node.js (v18 or later recommended)

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the example environment file:
   ```bash
   cp .env.example .env.local
   ```

3. Configure your environment variables in `.env.local`:
   - `GEMINI_API_KEY` - Your Google Gemini API key (required)
   - `VITE_SUPABASE_URL` - Your Supabase project URL (optional, for cloud storage)
   - `VITE_SUPABASE_ANON_KEY` - Your Supabase anonymous key (optional)
   - `VITE_ELEVENLABS_API_KEY` - Your ElevenLabs API key (optional, for voice synthesis)

4. Run the app:
   ```bash
   npm run dev
   ```

5. Open http://localhost:3000 in your browser

## Cloud Storage (Optional)

The app works with local storage by default. To enable cloud storage with Supabase:

1. Create a Supabase project at https://supabase.com
2. Add your Supabase credentials to `.env.local`
3. The app will automatically sync data to the cloud when configured

## Technologies

- React 19 with TypeScript
- Vite for development and building
- Google Gemini AI for intelligent features
- Supabase for optional cloud storage
- Tailwind CSS for styling
- Framer Motion for animations

## Security

- Strong privacy controls for user data
- Data encryption in transit
- Ethical AI guidelines for avatar usage

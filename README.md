
# Ilive - LifeLegacy AI

Ilive is a comprehensive digital legacy platform leveraging advanced AI (Gemini 2.5/3 & ElevenLabs) to preserve memories, create interactive avatars, and bring stories to life.

## 🚀 Features

*   **Digital Persona**: Train an AI model on your personality, history, and values.
*   **Voice Cloning**: Clone your voice using ElevenLabs for TTS playback.
*   **Live Interview**: Real-time voice conversations with your AI biographer (Gemini Live API).
*   **Veo Studio**: Generate cinematic videos of your memories using Google Veo.
*   **Memory Capsules**: Time-locked messages for loved ones.
*   **Visual Studio**: Restore or generate images of your past using Imagen 3.
*   **Journal Maps**: Pin your memories to real-world locations with Google Maps Grounding.

## 🛠️ Setup Instructions

### Prerequisites
*   Node.js 18+
*   Google Cloud Project with Gemini API enabled.
*   (Optional) ElevenLabs Account for voice cloning.

### Installation

1.  **Install Dependencies**
    ```bash
    npm install
    ```

2.  **Environment Configuration**
    Copy the example environment file and add your keys:
    ```bash
    cp .env.example .env
    ```
    *   `API_KEY`: Your Google Gemini API Key (Required).
    *   `ELEVENLABS_API_KEY`: Your ElevenLabs API Key (Optional, can be added in UI).

3.  **Run Development Server**
    ```bash
    npm start
    ```
    Access the app at `http://localhost:1234`.

## ✅ Verification (Happy Path)

1.  **Onboarding**:
    *   Launch app.
    *   Complete the 5-question personality quiz.
    *   Verify you land on the Dashboard with a custom Daily Quote.

2.  **Voice Cloning**:
    *   Go to **Voice Studio**.
    *   Click **Settings** (Gear Icon) -> Enter ElevenLabs Key.
    *   Click **Clone Voice**.
    *   Upload at least one `.mp3` sample.
    *   Click **Clone**.
    *   Verify the new voice appears in the "Cloned Voices" list.

3.  **Live Interview**:
    *   Go to **Live Interview**.
    *   Click **Begin Interview**.
    *   Speak into the microphone.
    *   Verify the AI responds with audio and the orb visualizer reacts.

4.  **Veo Video**:
    *   Go to **Motion Legacy**.
    *   Enter a prompt (e.g., "A futuristic city at sunset").
    *   Click **Generate**.
    *   **Note**: This requires a paid Google Cloud Project with Veo access. If not available, the app will prompt for key selection.

## 📦 Build for Production

```bash
npm run build
```
The output will be in the `dist` folder, ready for deployment to Vercel, Netlify, or any static host.

## 🔒 Security Note

*   All personal data (journal entries, family info) is stored in `localStorage` on the user's device.
*   API Keys entered in the UI are persisted locally and never sent to a backend server (client-side only).
*   Use the **Data Vault** in Profile to export/backup your data.

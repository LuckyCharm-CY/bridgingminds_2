# SpeakAI — System Architecture

## Overview

```
┌──────────────────────────────────────────────────────────────────┐
│                        NEXT.JS 14 APP                            │
│                    (App Router + React 18)                       │
├────────────────────┬─────────────────────────────────────────────┤
│   FRONTEND (RSC +  │          BACKEND (API Routes)               │
│   Client Pages)    │                                             │
│                    │  POST /api/speech       → Whisper STT       │
│  /                 │  POST /api/ai-response  → GPT-4o Simulation │
│  /simulation       │  POST /api/scores       → GPT-4o Scoring    │
│  /spin-challenge   │  POST /api/emotion      → Mock/TF.js        │
│  /debate-arena     │  POST /api/upload       → Supabase Storage  │
│  /video-practice   │  POST /api/debate/match → Matchmaking       │
│                    │  GET  /api/debate/lb    → Leaderboard       │
│                    │  GET  /api/sessions     → Session history   │
└────────────────────┴──────────────┬────────────────────────────--┘
                                    │
              ┌─────────────────────┼───────────────────────┐
              │                     │                       │
         ┌────▼─────┐        ┌──────▼──────┐       ┌───────▼──────┐
         │  OpenAI  │        │  Supabase   │       │  WebSockets  │
         │          │        │             │       │  (future)    │
         │ Whisper  │        │  PostgreSQL │       │              │
         │ GPT-4o   │        │  Auth       │       │  Debate      │
         │ mini     │        │  Storage    │       │  real-time   │
         └──────────┘        └─────────────┘       └──────────────┘
```

## AI Simulation Engine

```
User Input (text/voice)
        │
        ▼
  Whisper STT (if voice)
        │
        ▼
  Build conversation history
        │
        ▼
  Select system prompt:
  ┌──────────────────────────────────────────┐
  │  Scenario   │  Difficulty │  Persona     │
  │  ─────────────────────────────────────── │
  │  Interview  │  Easy       │  HR Coord    │
  │  Interview  │  Medium     │  Hiring Mgr  │
  │  Interview  │  Hard       │  VP (tough)  │
  │  Customer   │  Easy       │  Frustrated  │
  │  Customer   │  Hard       │  Furious     │
  │  ...etc                                  │
  └──────────────────────────────────────────┘
        │
        ▼
  GPT-4o-mini generates response
  (temperature scales with difficulty)
        │
        ▼
  Dynamic difficulty adjuster:
  - avgScore > 80 → bump difficulty
  - avgScore < 40 → lower difficulty
        │
        ▼
  Response + emotion tag → UI
```

## Scoring Pipeline

```
Transcript
    │
    ▼
GPT-4o-mini (with JSON response_format)
    │
    ▼
Structured SpeechScore {
  clarity:       0–100
  confidence:    0–100
  persuasion:    0–100
  emotionalTone: 0–100
  fillerWords:   0–100  (100 = zero fillers)
  overall:       weighted average
  feedback:      coaching text
  fillerWordsList: ["um", "like", ...]
  wordCount
  wordsPerMinute
}
```

## Emotion Detection (Current: Mock → Production: TF.js)

```
WebRTC Camera + Mic
        │
        ├── Video frames → face-api.js (TensorFlow.js)
        │       └── faceapi.detectSingleFace().withFaceExpressions()
        │                → { happy, sad, angry, fearful, surprised, neutral }
        │
        └── Audio stream → Web Audio API AnalyserNode
                └── getByteFrequencyData()
                        → pitch, energy, speech rate
                        
Every 2 seconds → POST /api/emotion → aggregated EmotionSnapshot → UI badge
```

## Folder Structure

```
src/
├── app/
│   ├── page.tsx                    Dashboard
│   ├── layout.tsx                  Root layout + Navbar
│   ├── simulation/page.tsx         AI Scenario simulation
│   ├── spin-challenge/page.tsx     Daily spin challenge
│   ├── debate-arena/page.tsx       Debate matchmaking + room
│   ├── video-practice/page.tsx     Video upload + script
│   └── api/
│       ├── speech/route.ts         Whisper STT
│       ├── ai-response/route.ts    Simulation AI response
│       ├── scores/route.ts         Speech scoring
│       ├── emotion/route.ts        Emotion detection
│       ├── upload/route.ts         Video upload
│       ├── sessions/route.ts       Session CRUD
│       └── debate/
│           ├── match/route.ts      Matchmaking
│           └── leaderboard/route.ts
├── components/
│   ├── ui/                         Reusable primitives
│   ├── layout/                     Navbar
│   ├── simulation/                 ScenarioSelector, LiveSpeaking, FeedbackPanel
│   ├── spin-challenge/             TopicSpin, ChallengeTimer
│   ├── debate/                     DebateLobby, DebateRoom, Leaderboard
│   ├── video/                      VideoUpload, ScriptPractice
│   └── emotion/                    EmotionDisplay
├── lib/
│   ├── ai/
│   │   ├── prompts.ts              All system prompts + scoring rubric
│   │   ├── simulation-engine.ts    AI conversation runner
│   │   └── scoring.ts              Speech scorer
│   ├── emotion/
│   │   ├── face-detection.ts       Mock + integration path
│   │   └── voice-analysis.ts       Mock + filler word detector
│   ├── debate/
│   │   └── matchmaking.ts          Queue + room management
│   └── supabase/
│       ├── client.ts               Browser client
│       └── server.ts               Server client
└── types/index.ts                  All TypeScript types
```

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.local.example .env.local
# Fill in: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, OPENAI_API_KEY

# 3. Set up database
# Run supabase/schema.sql in your Supabase project SQL editor

# 4. Run dev server
npm run dev
# → http://localhost:3000
```

## Scaling Roadmap

| Feature | MVP (Now) | V2 |
|---|---|---|
| Debate multiplayer | In-memory queue | Redis + Socket.io |
| Emotion detection | Mock functions | face-api.js + TF.js |
| Session storage | In-memory | Supabase |
| Auth | None | Supabase Auth |
| Voice (AI) | N/A | ElevenLabs TTS |
| Mobile | Responsive web | React Native |

# SketchPrompt

A frontend-only AI image-generation studio built with React and Vite. It includes a prompt editor, selectable styles and aspect ratios, generated-image preview and downloads, an inspiration gallery, and local generation history.

## Run locally

```sh
npm install
npm run dev
```

Build the static site with `npm run build`; the deployable files are written to `dist/`.

## Connect Pollinations (recommended)

SketchPrompt uses Pollinations Pay's browser OAuth authorization flow. It does not contain or request a permanent secret API key:

1. In SketchPrompt, open **Settings** and choose **Authorize with Pollinations**.
2. Sign in at Pollinations and review/approve the requested image-model access and spending budget. The app pre-fills a $1 budget, which you can review or change on the provider's consent screen.
3. After returning to SketchPrompt, generate images normally. The temporary, user-authorized access token is kept in this browser tab's `sessionStorage` and is never placed in the source code or `localStorage`.

This is **not a free API key**. Image generation requires Pollinations authorization and an available account balance/allowance. The app uses `tongyi-mai/z-image-turbo`, which the current Pollinations model catalog marks as not paid-only; the catalog currently lists a rate of `0.004` Pollen per image. Availability, model pricing, and free balance can change. Pollinations says a final charge can exceed its estimate. Check your balance and review the consent screen before generating.

### Deploying

The app builds as a static frontend; no SketchPrompt backend is required for the Pollinations OAuth flow. For a deployed site:

1. Create a Pollinations **App Key** (`pk_...`) and register your exact deployed callback URL (for example `https://your-site.example/`) in its redirect URI settings.
2. Set `VITE_POLLINATIONS_APP_KEY` to that **publishable App Key** in the deployment platform's build environment, then rebuild/redeploy.
3. In the deployed site, each user connects their own Pollinations account and approves their own access/budget.

For local development, Pollinations App Key is optional. A `pk_...` App Key is publishable; an `sk_...` secret/access key is not. Never put an `sk_...` key in source code, app settings, a `VITE_*` environment variable, or a public deployment. The user-authorized temporary key is exchanged using PKCE and stays in the current browser tab. Users can disconnect the app or revoke the authorization in their Pollinations account.

Copy `.env.example` to `.env.local` if you need to configure the optional publishable App Key. Restart Vite after changing environment variables.

## Alternative: compatible image endpoint

In **Settings**, you may configure an HTTPS endpoint that you control. It must accept a JSON `POST`:

```json
{
  "prompt": "A glass greenhouse among the clouds at sunrise",
  "style": "Cinematic",
  "aspectRatio": "16:9"
}
```

Return JSON with an image URL, for example:

```json
{ "url": "https://your-provider.example.com/generated/image.png" }
```

OpenAI-style `{ "data": [{ "url": "..." }] }` and `{ "data": [{ "b64_json": "..." }] }` responses are also accepted, as are `imageUrl`, `images`, and `image` response fields. The endpoint must allow browser CORS. Keep any provider secret on the endpoint's server; never send it to this app.

## Storage and privacy

Pollinations prompts are sent to Pollinations when you choose to generate. Generated Pollinations images are stored in this browser's IndexedDB; history metadata and a custom endpoint URL are stored in `localStorage`. Pollinations authorization is stored in this tab's `sessionStorage`, not the app's local history. No SketchPrompt application server or database is included. History is limited to the latest 40 creations.

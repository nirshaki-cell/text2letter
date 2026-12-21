# Sealed: letters in envelopes

Write a letter on Art Nouveau, Classical or Modern minimalist stationery, or upload a photo of a handwritten one. Seal it, and send a short link by WhatsApp or text. The person you send it to sees an envelope, taps it to break the seal and unfolds the letter.

## What's in here

- `public/index.html`: the whole app (design, envelopes, paper, writing styles and inks).
- `public/og-*.png`: the envelope pictures shown as link previews, one for each set.
- `src/worker.js`: a small service that saves letters and gives each one a short link like `…/l/k7f2q9x`. It also fills in the link preview with the sender's name and their envelope.
- `wrangler.jsonc` and `package.json`: settings that tell Cloudflare how to run it.

## Putting it online with Cloudflare (free)

You need a free Cloudflare account. These steps are done once.

1. Sign up at cloudflare.com and open the dashboard.
2. Go to **Workers & Pages**, select **Create application**, then **Import a repository** (next to "Get started").
3. Connect your GitHub account when asked, and choose the **text2letter** repository.
4. Leave the settings as they are and select **Save and Deploy**. Cloudflare reads `wrangler.jsonc`, creates the letter store and puts the site online.
5. When it finishes, it shows the site's address, something like `https://text2letter.<your-name>.workers.dev`. Open it on your phone and seal a test letter.

From then on, every change pushed to this repository goes live automatically.

If the deploy stops with a message about the letter store (`LETTERS`), create it yourself: in the dashboard go to **Storage & Databases › KV**, select **Create a namespace** and call it `letters`. Then open the Worker's **Settings › Bindings**, add a **KV namespace** binding named `LETTERS` pointing to it, and deploy again.

## How it works

- **Sealing saves the letter online** under a short, random code. Only people who have the link can open it.
- **The message is just the link.** WhatsApp shows the envelope picture with "A letter from Sam", then the short link underneath; WhatsApp always shows the link itself. iPhone Messages shows only the envelope card.
- **Deleting:** each letter you seal gets a private key, kept on your phone. In **My letters**, tap Delete (twice) to remove a letter. After that, its link says the letter can't be found.
- **Uploaded letters and photos** are saved with the letter, so the recipient sees them too.
- **Without the service** (for example, inside Claude, or on a plain file host), the app falls back to long links that carry the whole letter, as before.

## Good to know

- Cloudflare's free plan allows about 1,000 new letters a day and many more openings, which is plenty for trying this out.
- Letters stay saved until you delete them.
- Anyone who has a link can read that letter, so only send it to the person it's for.
- WhatsApp may remember an old preview for a little while; a fresh link usually fixes it.
- Writers can choose a writing style (six fonts) and an ink colour (eight inks). The words are set so the bottoms of the letters sit on the ruled lines.

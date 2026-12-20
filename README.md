# Sealed: letters in envelopes

This folder is the whole app. It's one web page (`index.html`) plus the picture that WhatsApp and Messages show as a link preview (`og-image.png`). You don't need a server, a database or an app store.

## How it works

- **Typed letters travel inside their link.** When you seal a letter, the words, the chosen stationery and the paper are packed into the end of the link (after the `#`). Nothing is stored online. Anyone who has the link can open the letter, so only send it to the person it's for.
- **Uploaded letters (photos or PDFs) stay on the device you sealed them on.** A picture is too big to fit in a link. Sharing uploaded letters with other people needs online storage, which is the next step once the site is live.
- **"My letters"** keeps a list of what you've sealed, in your own browser on that device only.

## Putting it on a website

Any service that hosts plain files will work. Two simple options:

1. **Netlify (no coding):** sign up for a free account, open Netlify Drop (app.netlify.com/drop) and drag this whole folder onto the page. You get a web address straight away, and you can connect your own domain later in the site settings.
2. **GitHub Pages:** create a repository, upload `index.html` and `og-image.png`, then turn on Pages in the repository settings.

Then do these two things:

- **Make the link preview work.** Open `index.html` in a text editor. Near the top, change `content="og-image.png"` to your site's full address, for example `content="https://www.example.com/og-image.png"`. WhatsApp only shows the envelope picture if the address is complete.
- **Tell the app its address (optional).** Open the site, go to My letters › Your website, and type the address in. New links will then start with it.

## Good to know

- WhatsApp shows the same envelope preview for every letter, because the letter itself sits after the `#`, which link previews ignore. A personalised preview ("A letter from Sam") needs a small server. It's a good later upgrade.
- Very long letters make very long links. A page of writing is fine, but a novel isn't.
- The design (fonts, envelopes, paper) is all inside `index.html`. Fonts load from Google Fonts.
- Writers can take or choose one photo to go with a letter. It is shrunk to about 30 KB so it fits inside the link, which makes links with photos long: fine on WhatsApp, but some text-message apps may cut them short.
- Writers can choose a writing style (six fonts) and an ink colour (eight inks). The words are set so the bottoms of the letters sit on the ruled lines.

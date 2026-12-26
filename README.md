# The Gossip Box

A digital version of the paper gossip box. During the day, everyone in the group drops anonymous slips into a shared box. When the group is together, the host opens the box and pulls the slips out one at a time. Each slip appears on everyone's phone at the same moment, so the group can react and guess who wrote it.

The app is built with **React Native + Expo** (iPhone and Android from one codebase). It uses its own small **Node.js server**, also written in TypeScript, in `server/`, so there's no Firebase or other outside service and no accounts.

## How it works

1. **Create a box.** You become the host and can invite friends with the *Invite* button at the top.
2. **Friends join** by scanning the QR code, tapping the invite link or typing the long code, and pick a nickname. No sign-up.
3. **Drop slips** all day (up to 280 characters). The box shows how many slips are inside, but nobody can read them yet.
4. **Open the box.** When everyone is together, the host taps *Open the box*.
5. **Pull slips one by one.** The server picks a random slip and it unfolds on every phone at once. People react (😂 😱 🔥 🙈 👀 💀) and guess who wrote it. Guesses are tallied live, but the real writer is never revealed.
6. **Close the box.** Unread slips go into the list and a fresh box starts for the next round.
7. **Slips** keeps everything read out so far. Swipe or use the arrows to go through them, newest first.

The host can tear up a nasty slip with *Tear up*, during the reveal or in *Slips*.

The bottom bar has *Boxes*, *Join*, *New box* and *You*. Inside a box it changes to *Box*, *Slips*, *People* and *Settings*. In **People** the host can remove someone or hand over the host role, and anyone can block someone. In **Settings** the host can rename the box, lock it so nobody new can join, make a new invite code, turn guessing off, clear the read slips, or delete the box for everyone. Everyone else can change their nickname in that box or leave it.

Screens don't scroll: each one is laid out to fit, down to 320 × 568, and long lists turn pages. Use `Screen`, `PagedGrid` and `FitPaperSlip` for new ones.

### Languages

The app speaks 45 languages: the phone's own if it's one of them, otherwise English, or the one picked under *You → Language*. Each language is one JSON file in `src/locales`, in the i18next format: `{{name}}` is filled in, and texts that depend on a number have one entry per plural form (`_one`, `_few`, `_other`…).

- **Change a text:** edit it in every file, then run `npm run check:locales`. It finds missing texts, wrong placeholders and plural forms, and server messages without a translation.
- **Add a language:** add its file, list it in `src/lib/i18n.ts` and in `app.json` under `supportedLocales`, and check its plural rules in `src/lib/plurals.ts`.
- The phone's own language settings and the iPhone's camera question only change with a new native build.
- The full privacy policy, the terms and the server's invite web page are only in English.

### Anonymity

- **Slips are end-to-end encrypted.** They are locked on the phone that writes them and unlocked on the phones in the box, so nobody running the server can read them, not in the traffic, the data file or the backups. The one exception is a slip that someone in the box **reports**: their phone sends its text, after saying so. See and handle reports with `npm run reports`. The server refuses slips that aren't encrypted.
- The key is made on the host's phone and travels only inside the invite. The server never gets it, so **if everyone loses the invite and the app's data, the slips can't be recovered**.
- Slips never store who wrote them, when they were dropped or in which order, not even in the server's data file.
- The server can still see box names, nicknames, who is in which box, reactions and guesses.
- A folded slip's text never leaves the server until the host pulls it. The host's phone can't read slips early either, because the server picks one at random.
- Phones only receive counts of reactions and guesses, plus their own choice.
- Each phone is identified by a random secret token saved on that phone, so there are no accounts, emails or phone numbers.

## Testing on your phones

You need **Node.js 22.18 or later** on your Mac (check with `node -v`; install from <https://nodejs.org> if needed). Each phone needs the **Expo Go** app from the App Store or Play Store.

**One time:**

```bash
cd ~/Documents/"Home Projects"/gossip-box
npm install
```

**Every time you test,** open two Terminal windows in that folder.

Terminal 1 starts the gossip server:

```bash
npm run server
```

Terminal 2 starts the app:

```bash
npx expo start
```

Then scan the QR code with each phone: the Camera app on iPhone, or Expo Go on Android.

- The phones and the Mac must be on the **same Wi-Fi**. The app finds the server on its own.
- If macOS asks whether to allow `node` to accept incoming connections, click **Allow**.
- Keep both Terminal windows open while you play. Slips are saved in `server/data.json`, so they survive a restart.
- To try it on the Mac itself, press `w` in Terminal 2 to open the app in a browser. Two browser windows act as two people.

### If a phone says "Looking for the server…"

- Check that Terminal 1 is still running and shows `The Gossip Box server is running`.
- Make sure the phone is on the same Wi-Fi as the Mac, not mobile data. Guest or university networks such as eduroam often block phones from reaching each other, so try a home network or your phone's hotspot.
- In a phone browser, open `http://<the address Terminal 1 printed>:3001`. It should say "The Gossip Box server is running."

### Friends who aren't on your Wi-Fi

You can give the server a public address with a free tunnel, for example [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/):

```bash
brew install cloudflared
cloudflared tunnel --url http://localhost:3001     # prints https://something.trycloudflare.com
```

Create a file called `.env` in the project folder containing the following line (use `wss://`, not `https://`):

```
EXPO_PUBLIC_SERVER_URL=wss://something.trycloudflare.com
```

Then run `npx expo start --tunnel` so friends can load the app from anywhere.

## Going live later

When you want it running all day without your Mac:

1. Put the server on AWS (needs the [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html), signed in with `aws login`):

   ```bash
   npm run deploy:server
   ```

   It prints the server's `wss://` address at the end. Run the same command again to put a new version of `server/` live; the data is kept and phones reconnect by themselves. Everything it creates is described in `infra/gossip-server.yaml`: one small EC2 instance, CloudFront for the secure address, and a private S3 bucket with an hourly backup of the data.

   Any other Node host works too, as long as it runs a single copy all the time and keeps its disk: run `npm install` inside `server/` and start it with `npm start`. Node 22.18 or later runs the TypeScript directly, so there is no build step. Set the `PORT` and `DATA_FILE` environment variables if the host needs them.
2. Set `EXPO_PUBLIC_SERVER_URL=wss://your-server-address` in `.env`.
3. Build installable apps with EAS:

```bash
npx eas-cli@latest build --profile preview --platform android   # .apk link anyone can install
npx eas-cli@latest build --platform ios                          # needs an Apple Developer account
```

### The web app

The web app is for iPhones and computers, and is hosted for free on GitHub Pages at <https://developer344.github.io/gossip-box/>. It talks to the same AWS server as the apps. Every push to `main` publishes it (`.github/workflows/web.yml`). This needs one setting, once: in the GitHub repository, **Settings → Pages → Source: GitHub Actions**.

- `npm run build:web` makes the same site in `dist/`.
- On an iPhone, open the site in Safari and choose **Share → Add to Home Screen**, before joining a box.
- Invite links open the web app, so publish it before you build the Android app.
- Moving to another address means changing `EXPO_PUBLIC_WEB_URL` in `scripts/build-web.mjs` and `eas.json`. Browsers keep boxes per address, so people have to join again with their invite.

Before your first build, change `com.yourname.gossipbox` in `app.json` to your own ID.

## Project layout

```
server/index.ts            starts the gossip server (data is saved to server/data.json)
server/config.ts           port, data file and limits
server/store.ts            the data in memory and saving it to disk
server/socket.ts           WebSocket connections: hello, flood limit, running requests
server/actions/            every request a phone can make: membership, slips, settings
server/views.ts            what each person is allowed to see of a box (the privacy rules)
server/boxes.ts            box lookups and who-may-do-what checks
server/invitePage.ts       the web page an invite link opens
server/privacy.md          the privacy policy, shown in the app and at /privacy once its [BLANKS] are filled in
server/terms.md            the terms of use, shown in the app and at /terms in the same way
server/legalPages.ts       turns them into web pages, and with legalText.ts into pieces for the app
server/admin.ts            handling reported slips, only from the machine itself
server/retention.ts        deletes boxes nobody has used for 12 months
server/types.ts            the shapes of boxes, slips, phones and messages
infra/                     the AWS setup and the script that deploys the server to it
src/app/_layout.tsx        app shell: fonts, connecting to the server, navigation
src/app/(tabs)/            the main tabs: your boxes, join (enter.tsx), new box, you
src/app/box/[id]/(tabs)/   the tabs of one box: the box itself, read slips, people, settings
src/app/box/[id]/invite.tsx    invite friends: QR code, link and long code
src/app/scan.tsx           scan a friend's QR code
src/app/about.tsx          what the app is and how a round goes
src/app/privacy.tsx        privacy summary, the policy, "Delete my data"
src/app/box/[id]/report.tsx    report a slip
src/components/TermsGate.tsx  the rules everyone agrees to before using the app
src/lib/safety.ts          who you blocked and what you reported, kept on the phone
src/app/join.tsx           where invite links open in the app
src/components/TabBar.tsx  the cardboard bottom bar
src/components/Screen.tsx  a page that fits the screen without scrolling
src/components/Pager.tsx   lists that turn pages
src/components/box/        the parts of a box: writing slips, the reveal, guessing, joining, leaving
src/components/            the cardboard box drawing, paper slips, buttons
src/locales/               every text in the app, one JSON file per language
src/lib/i18n.ts            which language is on, and looking up its texts
src/lib/plurals.ts         which plural form goes with a number, per language
src/lib/errors.ts          translates the server's messages, which are in English
src/components/LanguageRow.tsx  the language picker
src/components/LegalSheet.tsx  the privacy policy and terms, over the screen you're on
scripts/check-locales.mjs  checks that every language is complete
src/lib/fitText.ts         picks letters small enough for a slip to fit
src/lib/invite.ts          carries a scanned or tapped invite to the Join tab
src/lib/share.ts           the share menu, or the clipboard in browsers without one
src/lib/scanner.web.ts     the QR reader for browsers
public/                    the web page around the app, its icons and manifest
scripts/build-web.mjs      builds the web app
src/lib/crypto.ts          the encryption: keys, invites, locking and unlocking slips
src/lib/secrets.ts         keeps each box's key on the phone
src/lib/confirm.ts         "are you sure?" dialogs that also work in a web browser
src/lib/server.ts          the connection to the server (auto-reconnects)
src/lib/boxes.ts           the actions and live box data the screens use
src/lib/local.ts           what the phone remembers (nickname, your boxes)
```

## Ideas for later

- Push notification when the host opens the box
- A daily auto-open time as an alternative to the host
- A limit on slips per person per day
- Read slips aloud with text-to-speech (`expo-speech`)

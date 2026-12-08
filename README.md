# The Gossip Box

A digital version of the paper gossip box. During the day, everyone in the group drops anonymous slips into a shared box. When the group is together, the host opens the box and pulls the slips out one at a time. Each slip appears on everyone's phone at the same moment, so the group can react and guess who wrote it.

The app is built with **React Native + Expo** (iPhone and Android from one codebase). It uses its own small **Node.js server** in `server/`, so there's no Firebase or other outside service and no accounts.

## How it works

1. **Create a box.** You become the host and get a 6-character join code (tap the code at the top to share it).
2. **Friends join** with the code and a nickname. No sign-up.
3. **Drop slips** all day (up to 280 characters). The box shows how many slips are inside, but nobody can read them yet.
4. **Open the box.** When everyone is together, the host taps *Open the box*.
5. **Pull slips one by one.** The server picks a random slip and it unfolds on every phone at once. People react (😂 😱 🔥 🙈 👀 💀) and guess who wrote it. Guesses are tallied live, but the real writer is never revealed.
6. **Close the box.** Unread slips go into the list and a fresh box starts for the next round.
7. **Read slips** lists everything read out so far, grouped by round.

The host can tear up a nasty slip, either during the reveal or by long-pressing it in the list.

The gear button next to the join code opens **box settings**. The host can rename the box, lock it so nobody new can join, make a new join code, remove people, hand the host role to someone else, turn guessing off, clear the read slips, or delete the box for everyone. Everyone else can change their nickname in that box or leave it.

### Anonymity

- Slips never store who wrote them, not even in the server's data file.
- A folded slip's text never leaves the server until the host pulls it. The host's phone can't read slips early either, because the server picks one at random.
- Phones only receive counts of reactions and guesses, plus their own choice.
- Each phone is identified by a random secret token saved on that phone, so there are no accounts, emails or phone numbers.

## Testing on your phones

You need **Node.js 20 or later** on your Mac (check with `node -v`; install from <https://nodejs.org> if needed). Each phone needs the **Expo Go** app from the App Store or Play Store.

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

1. Put the `server/` folder on any Node host, such as Render, Railway, Fly.io or a small VPS, and start it with `node server/index.mjs`. Its only dependency is `ws`. Set the `PORT` and `DATA_FILE` environment variables if the host needs them.
2. Set `EXPO_PUBLIC_SERVER_URL=wss://your-server-address` in `.env`.
3. Build installable apps with EAS:

```bash
npx eas-cli@latest build --profile preview --platform android   # .apk link anyone can install
npx eas-cli@latest build --platform ios                          # needs an Apple Developer account
```

Before your first build, change `com.yourname.gossipbox` in `app.json` to your own ID.

## Project layout

```
server/index.mjs           starts the gossip server (data is saved to server/data.json)
server/config.mjs          port, data file and limits
server/store.mjs           the data in memory and saving it to disk
server/socket.mjs          WebSocket connections: hello, flood limit, running requests
server/actions/            every request a phone can make: membership, slips, settings
server/views.mjs           what each person is allowed to see of a box (the privacy rules)
server/boxes.mjs           box lookups and who-may-do-what checks
src/app/_layout.tsx        app shell: fonts, connecting to the server, navigation
src/app/index.tsx          home: nickname, your boxes, join by code, create a box
src/app/box/[id]/index.tsx a box: drop slips, the live reveal, and the list of read slips
src/app/box/[id]/settings.tsx  box settings (gear button): rename, lock, new code, people, guessing, delete or leave
src/components/            the cardboard box drawing, paper slips, buttons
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
